<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\CaseWorkflowItem;

/**
 * Backend-derived "who owns this case right now" summary — the Responsibility
 * Engine. Combines the per-case override on the current workflow item
 * (responsible_party) with the stage's default responsible_role from
 * StageDefinitionService. Single source of truth; frontend only renders it.
 */
class ResponsibilityService
{
    public function __construct(
        private StageDefinitionService $definitions,
        private CaseHealthService $health,
    ) {}

    /**
     * @return array{
     *   current_owner:?string,
     *   waiting_on:?string,
     *   current_stage:?string,
     *   next_stage:?string,
     *   decision_due:?string,
     *   decision_days_remaining:?int
     * }
     */
    public function summary(AdjudicationCase $case): array
    {
        $case->loadMissing('workflowItems');
        $items = $case->workflowItems->sortBy('sort_order')->values();

        $current = $this->currentItem($case);

        $next = null;
        if ($current) {
            $next = $items->first(fn ($i) => $i->sort_order > $current->sort_order
                && ! in_array($i->status, ['completed', 'not_applicable'], true));
        }

        $owner = $current ? $this->roleFor($current) : null;

        return [
            'current_owner' => $owner,
            'waiting_on' => $owner,
            'current_stage' => $current?->title,
            'next_stage' => $next?->title,
            'decision_due' => $case->decision_due_date?->toDateString(),
            'decision_days_remaining' => $this->health->daysUntil($case->decision_due_date?->toDateString()),
        ];
    }

    /**
     * Resolve who owns a given workflow item: the per-case override if set,
     * otherwise the stage's default responsible_role. Shared by the case
     * summary above and by NextActionService.
     */
    public function roleFor(CaseWorkflowItem $item): ?string
    {
        return $item->responsible_party
            ?: ($this->definitions->for($item->stage_key)['responsible_role'] ?? null);
    }

    /**
     * The workflow item currently driving a case: the in-progress item, or
     * failing that the earliest not-yet-completed/not-applicable item.
     * Shared by the summary above and by DashboardService, which needs the
     * same "what's the active stage" selection across many cases at once.
     */
    public function currentItem(AdjudicationCase $case): ?CaseWorkflowItem
    {
        $case->loadMissing('workflowItems');
        $items = $case->workflowItems->sortBy('sort_order')->values();

        return $items->firstWhere('status', 'in_progress')
            ?? $items->first(fn ($i) => ! in_array($i->status, ['completed', 'not_applicable'], true));
    }
}
