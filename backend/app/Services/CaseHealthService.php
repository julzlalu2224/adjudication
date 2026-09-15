<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use Carbon\Carbon;

/**
 * Single source of truth for derived case intelligence — health, priority and
 * quick stats. This is deterministic (not AI): it reads existing case data.
 * The frontend simply renders what this returns.
 */
class CaseHealthService
{
    /**
     * Whole-day difference from today. Negative = in the past.
     */
    public function daysUntil(?string $date): ?int
    {
        if (! $date) {
            return null;
        }

        return Carbon::today()->diffInDays(Carbon::parse($date)->startOfDay(), false);
    }

    /**
     * @return array{level:string,label:string,reasons:array<int,string>}
     */
    public function health(AdjudicationCase $case): array
    {
        $case->loadMissing('workflowItems', 'parties', 'documents');

        $items = $case->workflowItems;
        $parties = $case->parties;
        $docs = $case->documents;

        $critical = [];
        $attention = [];

        // --- Critical ---
        $overdue = $items->where('status', 'overdue')->count();
        if ($overdue > 0) {
            $critical[] = $overdue.' overdue stage'.($overdue > 1 ? 's' : '');
        }

        $decisionDays = $this->daysUntil($case->decision_due_date?->toDateString());
        if ($decisionDays !== null && $decisionDays < 0
            && ! in_array($case->status, ['decided', 'closed', 'cancelled'], true)) {
            $critical[] = 'Decision date has passed';
        }

        if ($items->isEmpty()) {
            $critical[] = 'No workflow stages defined';
        }

        // --- Attention ---
        if ($decisionDays !== null && $decisionDays >= 0 && $decisionDays <= 7) {
            $attention[] = 'Decision due in '.$decisionDays.' day'.($decisionDays === 1 ? '' : 's');
        }

        $approaching = $items->first(function ($i) {
            $d = $this->daysUntil($i->deadline_date?->toDateString());

            return ! in_array($i->status, ['completed', 'not_applicable'], true)
                && $d !== null && $d >= 0 && $d <= 3;
        });
        if ($approaching) {
            $attention[] = '"'.$approaching->title.'" deadline approaching';
        }

        $hasClaimant = $parties->contains('role', 'claimant');
        $hasRespondent = $parties->contains('role', 'respondent');
        if (! $hasClaimant || ! $hasRespondent) {
            $attention[] = 'Missing a core party (Referring Party / Responding Party)';
        }

        if ($docs->isEmpty()) {
            $attention[] = 'No documents uploaded yet';
        }

        if ($case->stage === 'pre_adjudication') {
            $case->loadMissing('assessment');
            if (! $case->assessment?->isConfirmed()) {
                $attention[] = 'Pre-adjudication assessment awaiting staff confirmation';
            }
        }

        if (! empty($critical)) {
            return ['level' => 'critical', 'label' => 'Critical', 'reasons' => array_values(array_merge($critical, $attention))];
        }
        if (! empty($attention)) {
            return ['level' => 'attention', 'label' => 'Needs attention', 'reasons' => array_values($attention)];
        }

        return ['level' => 'healthy', 'label' => 'Healthy', 'reasons' => ['On track — no blocking issues']];
    }

    /**
     * Priority derived from health level.
     *
     * @return array{label:string,level:string}
     */
    public function priority(AdjudicationCase $case): array
    {
        return match ($this->health($case)['level']) {
            'critical' => ['label' => 'High', 'level' => 'critical'],
            'attention' => ['label' => 'Elevated', 'level' => 'attention'],
            default => ['label' => 'Standard', 'level' => 'healthy'],
        };
    }

    /**
     * @return array{documents:int,evidence:int,completed_stages:int,total_stages:int,progress_pct:int,open_tasks:int,days_remaining:?int}
     */
    public function stats(AdjudicationCase $case): array
    {
        $case->loadMissing('workflowItems', 'documents');

        $items = $case->workflowItems;
        $docs = $case->documents;

        $completed = $items->where('status', 'completed')->count();
        $relevant = $items->where('status', '!=', 'not_applicable')->count() ?: $items->count();
        $open = $items->whereNotIn('status', ['completed', 'not_applicable'])->count();

        return [
            'documents' => $docs->count(),
            'evidence' => $docs->where('category', 'evidence')->count(),
            'completed_stages' => $completed,
            'total_stages' => $items->count(),
            'progress_pct' => $relevant ? (int) round(($completed / $relevant) * 100) : 0,
            'open_tasks' => $open,
            'days_remaining' => $this->daysUntil($case->decision_due_date?->toDateString()),
        ];
    }
}
