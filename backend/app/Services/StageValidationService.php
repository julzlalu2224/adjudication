<?php

namespace App\Services;

use App\Models\CaseWorkflowItem;

/**
 * Computes, server-side, the operational state of a stage: its checklist state,
 * required-document state, whether it can be completed, and — if not — why.
 *
 * Checklist definitions come from StageDefinitionService (config). Per-case
 * checklist state is stored in case_workflow_items.metadata['checklist'] as:
 *   [ '<key>' => ['done' => bool, 'source' => 'manual'|'auto'] ]
 * The `source` field is the seam for future AI: an evaluator can set done +
 * source:'auto' without any UI change.
 */
class StageValidationService
{
    public function __construct(private StageDefinitionService $definitions) {}

    /**
     * Full operational state for a workflow item.
     *
     * @return array{
     *   summary:string,
     *   checklist:array<int,array{key:string,label:string,action:string,done:bool,source:string}>,
     *   required_documents:array<int,array{category:string,label:string,satisfied:bool}>,
     *   can_complete:bool,
     *   blocked_reasons:array<int,string>
     * }
     */
    public function state(CaseWorkflowItem $item): array
    {
        $def = $this->definitions->for($item->stage_key);
        $stored = (array) (($item->metadata['checklist'] ?? []));

        $item->loadMissing('case.documents');
        $docCategories = $item->case
            ? $item->case->documents->pluck('category')->all()
            : [];

        // Checklist merge (definition + stored per-case state).
        $checklist = [];
        foreach ($def['checklist'] as $c) {
            $s = $stored[$c['key']] ?? [];
            $checklist[] = [
                'key' => $c['key'],
                'label' => $c['label'],
                'action' => $c['action'] ?? $c['label'],
                'done' => (bool) ($s['done'] ?? false),
                'source' => (string) ($s['source'] ?? 'manual'),
            ];
        }

        // Required documents (satisfied if a document of that category exists on the case).
        $requiredDocs = [];
        foreach ($def['required_documents'] as $r) {
            $requiredDocs[] = [
                'category' => $r['category'],
                'label' => $r['label'],
                'satisfied' => in_array($r['category'], $docCategories, true),
            ];
        }

        // Pre-Adjudication only: merge in read-only ("auto"-sourced) checklist
        // rows derived from the case's intake & eligibility assessment. These
        // are never manually toggled via applyChecklist() — they simply
        // reflect whether the assessment has been recorded and confirmed, and
        // gate completion the same way any other checklist item does.
        if ($item->stage_key === 'pre_adjudication') {
            $item->loadMissing('case.assessment');
            $assessment = $item->case?->assessment;

            // 'assessment' is a distinct source from 'auto' (reserved for a
            // future AI evaluator, per the class docblock): these three rows
            // are deterministically read from the human-entered
            // CaseAdjudicationAssessment, not AI-derived, and must not be
            // presented as such in the UI.
            $checklist[] = [
                'key' => 'assessment_classification_recorded',
                'label' => 'Dispute classification recorded',
                'action' => 'Record Dispute Classification',
                'done' => (bool) $assessment?->dispute_classification,
                'source' => 'assessment',
            ];
            $checklist[] = [
                'key' => 'assessment_basis_recorded',
                'label' => 'Preliminary adjudication basis recorded',
                'action' => 'Record Assessment Basis',
                'done' => (bool) $assessment?->assessment_basis,
                'source' => 'assessment',
            ];
            $checklist[] = [
                'key' => 'assessment_confirmed',
                'label' => 'Pre-adjudication assessment confirmed by staff',
                'action' => 'Confirm Pre-Adjudication Assessment',
                'done' => (bool) $assessment?->isConfirmed(),
                'source' => 'assessment',
            ];
            // Deliberately separate from "confirmed" above: a confirmed
            // assessment may conclude POTENTIAL_ISSUE_IDENTIFIED or
            // DO_NOT_PROCEED_MANUAL_DECISION — completed staff review whose
            // outcome is specifically NOT to progress. Only READY_TO_PROCEED
            // satisfies this row, so normal completion still requires it even
            // once the assessment itself is confirmed.
            $checklist[] = [
                'key' => 'assessment_ready_to_proceed',
                'label' => 'Assessment outcome is Ready to Proceed',
                'action' => 'Mark Assessment Ready to Proceed',
                'done' => (bool) ($assessment?->isConfirmed() && $assessment->assessment_status === 'ready_to_proceed'),
                'source' => 'assessment',
            ];
        }

        // Blocked reasons.
        $blocked = [];
        foreach ($checklist as $c) {
            if (! $c['done']) {
                $blocked[] = 'Checklist item incomplete: '.$c['label'];
            }
        }
        foreach ($requiredDocs as $r) {
            if (! $r['satisfied']) {
                $blocked[] = 'Missing required document: '.$r['label'];
            }
        }

        return [
            'summary' => $def['summary'],
            'checklist' => $checklist,
            'required_documents' => $requiredDocs,
            'can_complete' => empty($blocked),
            'blocked_reasons' => $blocked,
        ];
    }

    public function canComplete(CaseWorkflowItem $item): bool
    {
        return $this->state($item)['can_complete'];
    }

    /**
     * @return array<int,string>
     */
    public function blockedReasons(CaseWorkflowItem $item): array
    {
        return $this->state($item)['blocked_reasons'];
    }

    /**
     * Apply a checklist state update (manual toggle). Merges into metadata,
     * preserving other metadata keys. Source defaults to 'manual'.
     *
     * @param  array<string,bool>  $updates  key => done
     */
    public function applyChecklist(CaseWorkflowItem $item, array $updates, string $source = 'manual'): void
    {
        $meta = (array) ($item->metadata ?? []);
        $checklist = (array) ($meta['checklist'] ?? []);
        $validKeys = array_column($this->definitions->for($item->stage_key)['checklist'], 'key');

        foreach ($updates as $key => $done) {
            if (! in_array($key, $validKeys, true)) {
                continue; // ignore unknown keys
            }
            $checklist[$key] = ['done' => (bool) $done, 'source' => $source];
        }

        $meta['checklist'] = $checklist;
        $item->update(['metadata' => $meta]);
    }
}
