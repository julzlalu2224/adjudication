<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\CaseWorkflowItem;
use Illuminate\Support\Collection;

class DeadlineService
{
    public function __construct(private NotificationService $notifications) {}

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
     * Flag overdue workflow items and notify case recipients. Returns the
     * number flagged.
     *
     * Iterates individually rather than a single bulk update, so each
     * transition can emit a notification through NotificationService. The
     * query only selects items NOT already `overdue`, so an item already
     * flagged is excluded on the next run — safe to call repeatedly without
     * creating duplicate notifications for the same item.
     */
    public function markOverdue(): int
    {
        $items = CaseWorkflowItem::query()
            ->whereNotNull('deadline_date')
            ->whereIn('status', ['not_started', 'in_progress', 'waiting'])
            ->whereDate('deadline_date', '<', now()->toDateString())
            ->with('case')
            ->get();

        foreach ($items as $item) {
            $item->update(['status' => 'overdue']);

            if ($item->case) {
                $this->notifications->notifyCase(
                    $item->case,
                    'stage.overdue',
                    "Stage overdue: {$item->title}",
                    "The \"{$item->title}\" stage on {$item->case->case_reference} is now overdue.",
                );
            }
        }

        return $items->count();
    }
}
