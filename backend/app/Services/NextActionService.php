<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\CaseWorkflowItem;

/**
 * Derives specific, useful next actions for a case — not generic "Complete:
 * {stage}" text. Actions are generated from:
 *   - unmet required documents on the active stage ("Upload {label}")
 *   - unmet checklist items on the active stage (their configured `action`)
 *   - responsibility ("Await {role}" when the ball is in someone else's court)
 *   - deadline state (decision approaching/overdue)
 * Deterministic for now; a future AI layer can replace the heuristic behind
 * the same contract (label/tone/stage_key).
 */
class NextActionService
{
    /**
     * Roles for which we don't say "Await {role}" when a stage is waiting.
     * Terminology only — Referring Party / Responding Party are legal roles,
     * not the client company (which may sit on either side of a case).
     */
    private const INTERNAL_ROLES = ['Referring Party', 'Adjudication Services'];

    public function __construct(
        private StageValidationService $validation,
        private ResponsibilityService $responsibility,
        private CaseHealthService $health,
    ) {}

    /**
     * @return array<int, array{label:string,tone:string,stage_key:?string}>
     */
    public function for(AdjudicationCase $case, int $limit = 6): array
    {
        $case->loadMissing('workflowItems');
        $items = $case->workflowItems->sortBy('sort_order')->values();
        $actions = [];

        foreach ($items->whereIn('status', ['overdue', 'in_progress']) as $item) {
            $tone = $item->status === 'overdue' ? 'critical' : 'active';
            $actions = array_merge($actions, $this->stageActions($item, $tone));
        }

        foreach ($items->where('status', 'waiting') as $item) {
            $actions[] = $this->waitingAction($item);
        }

        $nextUp = $items->firstWhere('status', 'not_started');
        if ($nextUp) {
            $actions[] = ['label' => "Prepare: {$nextUp->title}", 'tone' => 'upcoming', 'stage_key' => $nextUp->stage_key];
        }

        $deadlineAction = $this->deadlineAction($case, $items);
        if ($deadlineAction) {
            array_unshift($actions, $deadlineAction);
        }

        if (empty($actions)) {
            $actions[] = ['label' => 'All stages up to date', 'tone' => 'upcoming', 'stage_key' => null];
        }

        return array_slice($actions, 0, $limit);
    }

    /**
     * Specific actions for a stage that's actively our responsibility right
     * now (in_progress or overdue): one per unmet requirement.
     *
     * @return array<int, array{label:string,tone:string,stage_key:?string}>
     */
    private function stageActions(CaseWorkflowItem $item, string $tone): array
    {
        $state = $this->validation->state($item);
        $actions = [];

        foreach ($state['required_documents'] as $doc) {
            if (! $doc['satisfied']) {
                $actions[] = ['label' => "Upload {$doc['label']}", 'tone' => $tone, 'stage_key' => $item->stage_key];
            }
        }

        foreach ($state['checklist'] as $c) {
            if (! $c['done']) {
                $actions[] = ['label' => $c['action'], 'tone' => $tone, 'stage_key' => $item->stage_key];
            }
        }

        if (empty($actions)) {
            // Fully satisfied but not yet marked complete — a plain nudge.
            $verb = $tone === 'critical' ? 'Resolve overdue' : 'Complete';
            $actions[] = ['label' => "{$verb}: {$item->title}", 'tone' => $tone, 'stage_key' => $item->stage_key];
        }

        return $actions;
    }

    /**
     * A stage marked "waiting" is, by definition, blocked on someone. If that
     * someone is external (not our own side), say so plainly.
     *
     * @return array{label:string,tone:string,stage_key:?string}
     */
    private function waitingAction(CaseWorkflowItem $item): array
    {
        $role = $this->responsibility->roleFor($item);

        if ($role && ! in_array($role, self::INTERNAL_ROLES, true)) {
            return ['label' => "Await {$role}", 'tone' => 'upcoming', 'stage_key' => $item->stage_key];
        }

        return ['label' => "Awaiting: {$item->title}", 'tone' => 'upcoming', 'stage_key' => $item->stage_key];
    }

    /**
     * Deadline-driven action for the Decision stage, surfaced ahead of
     * everything else when it's urgent.
     *
     * @param  \Illuminate\Support\Collection<int, CaseWorkflowItem>  $items
     * @return array{label:string,tone:string,stage_key:?string}|null
     */
    private function deadlineAction(AdjudicationCase $case, $items): ?array
    {
        if (in_array($case->status, ['decided', 'closed', 'cancelled'], true)) {
            return null;
        }

        $days = $this->health->daysUntil($case->decision_due_date?->toDateString());
        if ($days === null) {
            return null;
        }

        $decisionStage = $items->firstWhere('stage_key', 'decision');
        $stageKey = $decisionStage?->stage_key ?? 'decision';

        if ($days < 0) {
            return ['label' => 'Escalate Overdue Decision', 'tone' => 'critical', 'stage_key' => $stageKey];
        }
        if ($days <= 7) {
            return ['label' => "Prepare for Decision (due in {$days} day".($days === 1 ? '' : 's').')', 'tone' => 'active', 'stage_key' => $stageKey];
        }

        return null;
    }
}
