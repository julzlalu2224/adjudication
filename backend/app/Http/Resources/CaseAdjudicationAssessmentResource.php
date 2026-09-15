<?php

namespace App\Http\Resources;

use App\Services\PreAdjudicationAssessmentService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Shapes the Pre-Adjudication assessment for API output.
 *
 * Staff (super_admin/admin) receive the full record, including internal
 * review notes and clause/agreement detail. Client users receive only a
 * minimal, client-appropriate status view — never internal legal reasoning,
 * clause text, or manual-review commentary (see product policy in
 * PHASE 12 of the pre-adjudication intake spec).
 */
class CaseAdjudicationAssessmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $isStaff = $user?->isStaff() ?? false;

        $blocked = app(PreAdjudicationAssessmentService::class)->blockedReasons($this->resource);

        $base = [
            'id' => $this->id,
            'case_id' => $this->case_id,
            'dispute_classification' => $this->dispute_classification,
            'assessment_status' => $this->assessment_status,
            'is_confirmed' => $this->isConfirmed(),
            'reviewed_at' => $this->reviewed_at,
            'updated_at' => $this->updated_at,
        ];

        if (! $isStaff) {
            // Client-facing view: status only, no reasoning, no documents, no notes.
            return $base;
        }

        return array_merge($base, [
            'is_dwelling' => $this->is_dwelling,
            'occupier_notes' => $this->occupier_notes,
            'is_commercial_party' => $this->is_commercial_party,
            'contract_type' => $this->contract_type,
            'classification_notes' => $this->classification_notes,

            'contract_review_status' => $this->contract_review_status,
            'contract_document_id' => $this->contract_document_id,
            'contract_form' => $this->contract_form,
            'contract_date' => $this->contract_date?->toDateString(),

            'adjudication_clause_status' => $this->adjudication_clause_status,
            'clause_reference' => $this->clause_reference,
            'clause_summary' => $this->clause_summary,
            'dispute_resolution_provisions_reviewed' => $this->dispute_resolution_provisions_reviewed,
            'named_adjudicator' => $this->named_adjudicator,
            'nominating_body' => $this->nominating_body,
            'adjudication_rules' => $this->adjudication_rules,
            'other_dispute_resolution_notes' => $this->other_dispute_resolution_notes,

            'separate_agreement_status' => $this->separate_agreement_status,
            'separate_agreement_document_id' => $this->separate_agreement_document_id,
            'separate_agreement_date' => $this->separate_agreement_date?->toDateString(),
            'separate_agreement_summary' => $this->separate_agreement_summary,
            'separate_agreement_party_ids' => $this->separate_agreement_party_ids,

            'assessment_basis' => $this->assessment_basis,
            'internal_notes' => $this->internal_notes,

            'reviewed_by' => new UserResource($this->whenLoaded('reviewedBy')),

            'blocked_reasons' => $blocked,
            'can_complete' => empty($blocked),

            'created_at' => $this->created_at,
        ]);
    }
}
