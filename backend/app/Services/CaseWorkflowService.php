<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\CaseWorkflowItem;

class CaseWorkflowService
{
    public function __construct(private NotificationService $notifications) {}

    /**
     * Canonical adjudication workflow stages. Kept here so the default workflow
     * can be edited or extended without touching migrations or controllers.
     *
     * @return array<int, array{key:string,title:string}>
     */
    public static function defaultStages(): array
    {
        return [
            ['key' => 'pre_adjudication', 'title' => 'Pre-Adjudication'],
            ['key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication'],
            ['key' => 'nomination', 'title' => 'Nomination'],
            ['key' => 'adjudicator_appointment', 'title' => 'Adjudicator Appointment'],
            ['key' => 'referral', 'title' => 'Referral'],
            ['key' => 'jurisdiction_challenge', 'title' => 'Jurisdiction Challenge'],
            ['key' => 'response', 'title' => 'Response'],
            ['key' => 'reply', 'title' => 'Reply'],
            ['key' => 'rejoinder', 'title' => 'Rejoinder'],
            ['key' => 'surrejoinder', 'title' => 'Surrejoinder'],
            ['key' => 'decision', 'title' => 'Decision'],
            ['key' => 'payment_demand', 'title' => 'Payment Demand'],
            ['key' => 'enforcement', 'title' => 'Enforcement'],
            ['key' => 'closed', 'title' => 'Closed'],
        ];
    }

    /**
     * Seed the default workflow items for a freshly created case.
     */
    public function seedDefaultWorkflow(AdjudicationCase $case): void
    {
        foreach (self::defaultStages() as $index => $stage) {
            $case->workflowItems()->create([
                'stage_key' => $stage['key'],
                'title' => $stage['title'],
                'status' => $index === 0 ? 'in_progress' : 'not_started',
                'sort_order' => $index,
            ]);
        }
    }

    /**
     * Mark a workflow item completed and advance the case's current stage to the
     * next not-yet-completed item.
     */
    public function completeItem(CaseWorkflowItem $item, ?int $userId = null): void
    {
        $item->update([
            'status' => 'completed',
            'completed_at' => now(),
            'completed_by' => $userId,
        ]);

        $case = $item->case;
        $next = $case->workflowItems()
            ->where('status', '!=', 'completed')
            ->where('status', '!=', 'not_applicable')
            ->orderBy('sort_order')
            ->first();

        if ($next) {
            if ($next->status === 'not_started') {
                $next->update(['status' => 'in_progress']);
            }
            $case->update(['stage' => $next->stage_key]);
        } else {
            $case->update(['stage' => 'closed', 'status' => 'closed']);
        }

        // Emit a notification to the case recipients (reuses the 3a foundation).
        $this->notifications->notifyCase(
            $case,
            'stage.completed',
            "Stage completed: {$item->title}",
            "The \"{$item->title}\" stage was completed on {$case->case_reference}.",
            $userId,
        );
    }
}
