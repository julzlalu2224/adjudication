<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\CaseDocument;
use App\Models\CaseWorkflowItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Aggregates existing per-case services (CaseHealthService, ResponsibilityService,
 * StageValidationService) into cross-case operational summaries for the
 * dashboard. This is orchestration only — every real decision (is a stage
 * blocked? who owns it? is a document category client-uploadable?) still
 * comes from the service that already owns that decision.
 *
 * `activeCases()` does the one heavy eager-loaded fetch; every other method
 * here takes that already-loaded Collection rather than re-querying, so a
 * single dashboard request costs one case query plus a handful of small,
 * independent ones (recent uploads, activity, notifications).
 */
class DashboardService
{
    public function __construct(
        private ResponsibilityService $responsibility,
        private StageValidationService $validation,
        private CaseHealthService $health,
    ) {}

    /**
     * The single eager-loaded fetch reused across needsAttention/waitingOn/
     * myWork/actionRequired. Scoped to non-closed/cancelled cases — closed
     * matters don't belong on an operational dashboard.
     */
    public function activeCases(Builder $caseQuery): Collection
    {
        return $caseQuery->clone()
            ->whereNotIn('status', ['closed', 'cancelled'])
            ->with([
                'clientCompany:id,name',
                'assignedAdmin:id,name',
                'parties',
                'documents',
                'workflowItems' => fn ($q) => $q->whereNotIn('status', ['completed', 'not_applicable']),
            ])
            ->get();
    }

    /**
     * The current workflow item for a case, with the `case` inverse relation
     * attached so StageValidationService/ResponsibilityService never trigger
     * a lazy load (Eloquent doesn't auto-hydrate hasMany's inverse).
     */
    private function currentItemFor(AdjudicationCase $case): ?CaseWorkflowItem
    {
        $item = $this->responsibility->currentItem($case);
        $item?->setRelation('case', $case);

        return $item;
    }

    /**
     * @return array{
     *   overdue_stages: array<int, array<string, mixed>>,
     *   blocked_by_validation: array<int, array<string, mixed>>,
     *   decision_due_today: array<int, array<string, mixed>>,
     *   decision_due_this_week: array<int, array<string, mixed>>
     * }
     */
    public function needsAttention(Collection $activeCases, bool $includeValidationBlocks = true): array
    {
        $overdue = [];
        $blocked = [];
        $dueToday = [];
        $dueThisWeek = [];
        $today = now()->toDateString();
        $weekEnd = now()->addDays(7)->toDateString();

        foreach ($activeCases as $case) {
            foreach ($case->workflowItems as $item) {
                if ($item->status === 'overdue') {
                    $overdue[] = $this->caseSummary($case, $item);
                }
            }

            if ($includeValidationBlocks) {
                $current = $this->currentItemFor($case);
                if ($current && in_array($current->status, ['in_progress', 'overdue'], true)) {
                    $state = $this->validation->state($current);
                    if (! $state['can_complete']) {
                        $blocked[] = [
                            ...$this->caseSummary($case, $current),
                            'blocked_reasons' => $state['blocked_reasons'],
                        ];
                    }
                }
            }

            if ($case->decision_due_date) {
                $due = $case->decision_due_date->toDateString();
                if ($due === $today) {
                    $dueToday[] = $this->caseSummary($case);
                } elseif ($due > $today && $due <= $weekEnd) {
                    $dueThisWeek[] = $this->caseSummary($case);
                }
            }
        }

        return [
            'overdue_stages' => $overdue,
            'blocked_by_validation' => $blocked,
            'decision_due_today' => $dueToday,
            'decision_due_this_week' => $dueThisWeek,
        ];
    }

    /**
     * Group active cases by who currently owns the next action — straight
     * from ResponsibilityService/StageDefinitionService, never inferred.
     *
     * @return array<string, array<int, array<string, mixed>>>
     */
    public function waitingOn(Collection $activeCases): array
    {
        $buckets = [
            'Referring Party' => [],
            'Responding Party' => [],
            'Adjudicator' => [],
            'Adjudicator Nominating Body' => [],
            'Adjudication Services' => [],
        ];

        foreach ($activeCases as $case) {
            $current = $this->currentItemFor($case);
            if (! $current) {
                continue;
            }
            $role = $this->responsibility->roleFor($current);
            if ($role && array_key_exists($role, $buckets)) {
                $buckets[$role][] = $this->caseSummary($case, $current);
            }
        }

        return $buckets;
    }

    /**
     * Work assigned to a specific staff member.
     *
     * @return array{owned:array,awaiting_review:array,recently_assigned:array,approaching_deadline:array}
     */
    public function myWork(Collection $activeCases, int $userId): array
    {
        $owned = $activeCases->filter(fn ($c) => $c->assigned_admin_id === $userId)->values();

        $awaitingReview = $owned->filter(function ($case) {
            $current = $this->currentItemFor($case);

            return $current && in_array($current->status, ['in_progress', 'overdue'], true);
        })->map(fn ($c) => $this->caseSummary($c, $this->currentItemFor($c)))->values()->all();

        $recentlyAssigned = $owned->sortByDesc('updated_at')
            ->take(5)
            ->map(fn ($c) => $this->caseSummary($c))
            ->values()
            ->all();

        $weekEnd = now()->addDays(7)->toDateString();
        $approachingDeadline = $owned->filter(function ($case) use ($weekEnd) {
            $today = now()->toDateString();
            if ($case->decision_due_date && $case->decision_due_date->toDateString() <= $weekEnd) {
                return true;
            }

            return $case->workflowItems->contains(
                fn ($i) => $i->deadline_date && $i->deadline_date->toDateString() >= $today && $i->deadline_date->toDateString() <= $weekEnd
            );
        })->map(fn ($c) => $this->caseSummary($c))->values()->all();

        return [
            'owned' => $owned->map(fn ($c) => $this->caseSummary($c))->values()->all(),
            'awaiting_review' => $awaitingReview,
            'recently_assigned' => $recentlyAssigned,
            'approaching_deadline' => $approachingDeadline,
        ];
    }

    /**
     * Client-portal only: outstanding work the authenticated client company
     * must complete. Derived from unmet required documents on the current
     * stage whose category the client is actually allowed to upload —
     * never inferred from the Referring/Responding Party role, since the
     * client company may sit on either side of a case.
     *
     * @return array<int, array<string, mixed>>
     */
    public function actionRequired(Collection $activeCases): array
    {
        $actions = [];

        foreach ($activeCases as $case) {
            $current = $this->currentItemFor($case);
            if (! $current || $current->status === 'completed') {
                continue;
            }

            $state = $this->validation->state($current);
            foreach ($state['required_documents'] as $doc) {
                if (! $doc['satisfied'] && in_array($doc['category'], StageDefinitionService::CLIENT_UPLOAD_CATEGORIES, true)) {
                    $actions[] = [
                        ...$this->caseSummary($case, $current),
                        'action' => "Upload {$doc['label']}",
                        'category' => $doc['category'],
                    ];
                }
            }
        }

        return $actions;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function upcomingDecisions(Collection $activeCases, int $limit = 8): array
    {
        return $activeCases
            ->filter(fn ($c) => $c->decision_due_date && $c->decision_due_date->toDateString() >= now()->toDateString())
            ->sortBy('decision_due_date')
            ->take($limit)
            ->map(fn ($c) => [
                ...$this->caseSummary($c),
                'decision_due_date' => $c->decision_due_date->toDateString(),
                'days_remaining' => $this->health->daysUntil($c->decision_due_date->toDateString()),
                'priority' => $this->health->priority($c),
            ])
            ->values()
            ->all();
    }

    /**
     * Recently uploaded documents from client users — a separate, cheap,
     * eager-loaded query (not derived from activeCases, since it's ordered
     * by upload time across all cases, not by case).
     */
    public function recentClientUploads(Builder $caseQuery, int $limit = 8): Collection
    {
        $caseIds = $caseQuery->clone()->pluck('id');

        return CaseDocument::whereIn('case_id', $caseIds)
            ->whereHas('uploader.roles', fn ($q) => $q->where('name', 'client'))
            ->with(['uploader', 'case:id,case_reference,title', 'workflowItem:id,title'])
            ->latest()
            ->limit($limit)
            ->get();
    }

    /**
     * @return array<string, mixed>
     */
    private function caseSummary(AdjudicationCase $case, ?CaseWorkflowItem $item = null): array
    {
        return [
            'case_id' => $case->id,
            'case_reference' => $case->case_reference,
            'title' => $case->title,
            'status' => $case->status,
            'client_company' => $case->clientCompany?->name,
            'stage_title' => $item?->title,
            'stage_key' => $item?->stage_key,
            'deadline_date' => $item?->deadline_date?->toDateString(),
        ];
    }
}
