<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Single aggregation layer for operational reporting. Reuses the same
 * derived-data services as the Dashboard (ResponsibilityService for "current
 * stage", CaseHealthService for priority) rather than recomputing anything —
 * a case's current stage/priority must mean the same thing everywhere in the
 * platform.
 *
 * Scoping mirrors the existing permission model: staff see everything,
 * clients are restricted to their own company. Every report method accepts
 * the same $filters shape (date_from, date_to, client_id, status, stage_key,
 * priority, decision_status, sort, direction) so there is one filtering
 * implementation, not one per report.
 *
 * Reports return plain arrays. Controllers decide how to render them (JSON
 * today, CSV for row-level reports) — no report method is HTTP-aware, so a
 * future PDF renderer only needs a new controller method, not a service change.
 */
class ReportingService
{
    private const TERMINAL_STATUSES = ['closed', 'cancelled'];

    public function __construct(
        private ResponsibilityService $responsibility,
        private CaseHealthService $health,
        private StageDefinitionService $stages,
    ) {}

    private function scopedCaseQuery(User $user, array $filters): Builder
    {
        $query = AdjudicationCase::query();

        if (! $user->isStaff()) {
            $query->where('client_company_id', $user->company_id);
        }

        if (! empty($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }
        if (! empty($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }
        if (! empty($filters['client_id'])) {
            $query->where('client_company_id', $filters['client_id']);
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['stage_key'])) {
            $query->whereHas('workflowItems', fn (Builder $q) => $q
                ->where('stage_key', $filters['stage_key'])
                ->whereNotIn('status', ['completed', 'not_applicable']));
        }

        return $query;
    }

    /**
     * The one heavy eager-loaded fetch reused by every report. Priority and
     * decision-status are derived, per-case values (not DB columns), so they
     * are applied as an in-memory filter after loading — same pattern
     * DashboardService uses to avoid N+1s while still supporting them.
     */
    private function loadedCases(User $user, array $filters): Collection
    {
        $cases = $this->scopedCaseQuery($user, $filters)
            ->with(['clientCompany:id,name', 'workflowItems', 'parties', 'documents'])
            ->get();

        if (! empty($filters['priority'])) {
            $cases = $cases->filter(fn (AdjudicationCase $c) => $this->health->priority($c)['level'] === $filters['priority'])->values();
        }

        if (! empty($filters['decision_status'])) {
            $target = $filters['decision_status'];
            $cases = $cases->filter(fn (AdjudicationCase $c) => $target === 'Pending' ? blank($c->outcome) : $c->outcome === $target)->values();
        }

        return $cases;
    }

    private function isTerminal(AdjudicationCase $case): bool
    {
        return in_array($case->status, self::TERMINAL_STATUSES, true);
    }

    private function currentStageTitle(AdjudicationCase $case): string
    {
        return $this->responsibility->currentItem($case)?->title ?? 'Unassigned';
    }

    private function applySort(Collection $rows, ?string $sort, string $direction = 'desc'): Collection
    {
        if (! $sort) {
            return $rows->values();
        }

        $sorted = $rows->sortBy($sort);

        return ($direction === 'desc' ? $sorted->reverse() : $sorted)->values();
    }

    /**
     * Open Cases — total, by status, by stage, by priority. "Open" means not
     * closed/cancelled; decided/enforcement cases still count as open.
     *
     * @return array{total:int, by_status:array<string,int>, by_stage:array<string,int>, by_priority:array<string,int>}
     */
    public function openCasesSummary(User $user, array $filters): array
    {
        $cases = $this->loadedCases($user, $filters)->reject(fn (AdjudicationCase $c) => $this->isTerminal($c));

        return [
            'total' => $cases->count(),
            'by_status' => $cases->groupBy('status')->map->count()->sortDesc()->all(),
            'by_stage' => $cases->groupBy(fn (AdjudicationCase $c) => $this->currentStageTitle($c))->map->count()->sortDesc()->all(),
            'by_priority' => $cases->groupBy(fn (AdjudicationCase $c) => $this->health->priority($c)['label'])->map->count()->sortDesc()->all(),
        ];
    }

    /**
     * @return array<int, array{client_id:?int, client:?string, open_cases:int, closed_cases:int, decision_due:int, overdue:int}>
     */
    public function casesByClient(User $user, array $filters): array
    {
        $cases = $this->loadedCases($user, $filters);
        $today = now()->toDateString();

        $rows = $cases->groupBy('client_company_id')->map(function (Collection $group) use ($today) {
            $first = $group->first();
            $open = $group->reject(fn (AdjudicationCase $c) => $this->isTerminal($c));
            $closed = $group->filter(fn (AdjudicationCase $c) => $this->isTerminal($c));

            return [
                'client_id' => $first->client_company_id,
                'client' => $first->clientCompany?->name,
                'open_cases' => $open->count(),
                'closed_cases' => $closed->count(),
                'decision_due' => $group->filter(fn (AdjudicationCase $c) => $c->decision_due_date && $c->decision_due_date->toDateString() >= $today)->count(),
                'overdue' => $open->filter(fn (AdjudicationCase $c) => $this->responsibility->currentItem($c)?->status === 'overdue')->count(),
            ];
        })->values();

        return $this->applySort($rows, $filters['sort'] ?? null, $filters['direction'] ?? 'desc')->all();
    }

    /**
     * Grouped by the case-entered Referring Party name (AdjudicationCase::claimant_name).
     * No Party master table exists — this reflects exact text as entered on
     * each case, not a deduplicated registry.
     *
     * @return array<int, array{name:string, active_cases:int, recently_closed:int}>
     */
    public function casesByReferringParty(User $user, array $filters): array
    {
        return $this->casesByPartyName($user, $filters, 'claimant_name', 'referring');
    }

    /**
     * Grouped by the case-entered Responding Party name (AdjudicationCase::respondent_name).
     * Same free-text caveat as casesByReferringParty().
     *
     * @return array<int, array{name:string, active_cases:int, waiting_responses:int}>
     */
    public function casesByRespondingParty(User $user, array $filters): array
    {
        return $this->casesByPartyName($user, $filters, 'respondent_name', 'responding');
    }

    private function casesByPartyName(User $user, array $filters, string $column, string $side): array
    {
        $cases = $this->loadedCases($user, $filters)->filter(fn (AdjudicationCase $c) => filled($c->{$column}));

        $rows = $cases->groupBy($column)->map(function (Collection $group, string $name) use ($side) {
            $active = $group->reject(fn (AdjudicationCase $c) => $this->isTerminal($c));

            $row = [
                'name' => $name,
                'active_cases' => $active->count(),
            ];

            if ($side === 'referring') {
                $row['recently_closed'] = $group->filter(fn (AdjudicationCase $c) => $this->isTerminal($c))->count();
            } else {
                $row['waiting_responses'] = $active->filter(function (AdjudicationCase $c) {
                    $item = $this->responsibility->currentItem($c);

                    return $item && $this->responsibility->roleFor($item) === 'Responding Party';
                })->count();
            }

            return $row;
        })->values();

        return $this->applySort($rows, $filters['sort'] ?? null, $filters['direction'] ?? 'desc')->all();
    }

    /**
     * Flat row list with a `bucket` field (due_today/due_this_week/due_this_month/later)
     * so the frontend can group for display while CSV export stays a single flat list.
     *
     * @return array<int, array<string, mixed>>
     */
    public function upcomingDecisions(User $user, array $filters): array
    {
        $today = now()->toDateString();
        $weekEnd = now()->addDays(7)->toDateString();
        $monthEnd = now()->addDays(30)->toDateString();

        $rows = $this->loadedCases($user, $filters)
            ->filter(fn (AdjudicationCase $c) => $c->decision_due_date && $c->decision_due_date->toDateString() >= $today)
            ->sortBy('decision_due_date')
            ->map(function (AdjudicationCase $c) use ($today, $weekEnd, $monthEnd) {
                $due = $c->decision_due_date->toDateString();
                $bucket = match (true) {
                    $due === $today => 'due_today',
                    $due <= $weekEnd => 'due_this_week',
                    $due <= $monthEnd => 'due_this_month',
                    default => 'later',
                };

                return [
                    'case_id' => $c->id,
                    'case_reference' => $c->case_reference,
                    'title' => $c->title,
                    'client_company' => $c->clientCompany?->name,
                    'decision_due_date' => $due,
                    'days_remaining' => $this->health->daysUntil($due),
                    'priority' => $this->health->priority($c),
                    'bucket' => $bucket,
                ];
            })
            ->values();

        return $this->applySort($rows, $filters['sort'] ?? null, $filters['direction'] ?? 'asc')->all();
    }

    /**
     * One row per overdue workflow item (not per case — a case could in
     * principle have more than one). Derived purely from CaseWorkflowItem
     * status, never from the (potentially stale) AdjudicationCase::stage column.
     *
     * @return array<int, array{case_id:int, case_reference:string, client_company:?string, current_stage:string, responsible_party:?string, days_overdue:?int}>
     */
    public function overdueWorkflow(User $user, array $filters): array
    {
        $rows = collect();

        foreach ($this->loadedCases($user, $filters) as $case) {
            foreach ($case->workflowItems as $item) {
                if ($item->status !== 'overdue') {
                    continue;
                }

                $days = $item->deadline_date ? $this->health->daysUntil($item->deadline_date->toDateString()) : null;

                $rows->push([
                    'case_id' => $case->id,
                    'case_reference' => $case->case_reference,
                    'client_company' => $case->clientCompany?->name,
                    'current_stage' => $item->title,
                    'responsible_party' => $this->responsibility->roleFor($item),
                    'days_overdue' => $days === null ? null : abs($days),
                ]);
            }
        }

        return $this->applySort($rows, $filters['sort'] ?? null, $filters['direction'] ?? 'desc')->all();
    }

    /**
     * How many open cases currently sit at each operational stage, in stage
     * order — surfaces bottlenecks. Current stage is always
     * ResponsibilityService::currentItem(), never AdjudicationCase::stage.
     *
     * @return array<int, array{stage_key:string, title:string, count:int}>
     */
    public function workflowDistribution(User $user, array $filters): array
    {
        $stageKeys = array_keys($this->stages->all());
        $counts = array_fill_keys($stageKeys, 0);

        $cases = $this->loadedCases($user, $filters)->reject(fn (AdjudicationCase $c) => $this->isTerminal($c));

        foreach ($cases as $case) {
            $item = $this->responsibility->currentItem($case);
            if ($item && array_key_exists($item->stage_key, $counts)) {
                $counts[$item->stage_key]++;
            }
        }

        return collect($stageKeys)->map(fn (string $key) => [
            'stage_key' => $key,
            'title' => ucwords(str_replace('_', ' ', $key)),
            'count' => $counts[$key],
        ])->all();
    }

    /**
     * Buckets by the exact stored `outcome` string; blank/null is "Pending".
     * No enum is enforced on `outcome` today, so this reflects real data —
     * inconsistent free-text values (e.g. differently-cased entries) will
     * appear as separate buckets. That's a data-quality issue to solve
     * separately (e.g. a validated whitelist), not something this report
     * should silently normalise.
     *
     * @return array<string, int>
     */
    public function decisionOutcomes(User $user, array $filters): array
    {
        return $this->loadedCases($user, $filters)
            ->groupBy(fn (AdjudicationCase $c) => blank($c->outcome) ? 'Pending' : $c->outcome)
            ->map->count()
            ->sortDesc()
            ->all();
    }
}
