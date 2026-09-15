<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\CaseWorkflowItem;
use Illuminate\Support\Collection;

class DeadlineService
{
    /**
     * Upcoming workflow deadlines across the given case query, soonest first.
     *
     * @param  \Illuminate\Database\Eloquent\Builder|null  $caseQuery
     */
    public function upcoming($caseQuery = null, int $limit = 10): Collection
    {
        $caseIds = ($caseQuery ?? AdjudicationCase::query())->pluck('id');

        return CaseWorkflowItem::query()
            ->whereIn('case_id', $caseIds)
            ->whereNotNull('deadline_date')
            ->whereNotIn('status', ['completed', 'not_applicable'])
            ->whereDate('deadline_date', '>=', now()->toDateString())
            ->with('case:id,case_reference,title')
            ->orderBy('deadline_date')
            ->limit($limit)
            ->get();
    }

    /**
     * Flag overdue workflow items. Returns the number updated.
     */
    public function markOverdue(): int
    {
        return CaseWorkflowItem::query()
            ->whereNotNull('deadline_date')
            ->whereIn('status', ['not_started', 'in_progress', 'waiting'])
            ->whereDate('deadline_date', '<', now()->toDateString())
            ->update(['status' => 'overdue']);
    }
}
