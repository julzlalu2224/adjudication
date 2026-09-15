<?php

namespace App\Http\Requests;

use App\Models\CaseAdjudicationAssessment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCaseAdjudicationAssessmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Staff-only editing is enforced in the controller via the case policy.
        return $this->user() !== null;
    }

    public function rules(): array
    {
        /** @var \App\Models\AdjudicationCase $case */
        $case = $this->route('case');

        return [
            // --- Classification (facts, not a legal conclusion) ---
            'dispute_classification' => ['sometimes', 'nullable', Rule::in(CaseAdjudicationAssessment::CLASSIFICATIONS)],
            'is_dwelling' => ['sometimes', 'nullable', 'boolean'],
            'occupier_notes' => ['sometimes', 'nullable', 'string', 'max:500'],
            'is_commercial_party' => ['sometimes', 'nullable', 'boolean'],
            'contract_type' => ['sometimes', 'nullable', 'string', 'max:120'],
            'classification_notes' => ['sometimes', 'nullable', 'string'],

            // --- Contract review ---
            'contract_review_status' => ['sometimes', Rule::in(CaseAdjudicationAssessment::CONTRACT_REVIEW_STATUSES)],
            'contract_document_id' => [
                'sometimes', 'nullable',
                Rule::exists('case_documents', 'id')->where('case_id', $case?->id),
            ],
            'contract_form' => ['sometimes', 'nullable', 'string', 'max:120'],
            'contract_date' => ['sometimes', 'nullable', 'date'],

            // --- Adjudication clause / dispute-resolution provisions ---
            'adjudication_clause_status' => ['sometimes', Rule::in(CaseAdjudicationAssessment::CLAUSE_STATUSES)],
            'clause_reference' => ['sometimes', 'nullable', 'string', 'max:120'],
            'clause_summary' => ['sometimes', 'nullable', 'string'],
            'dispute_resolution_provisions_reviewed' => ['sometimes', 'nullable', 'boolean'],
            'named_adjudicator' => ['sometimes', 'nullable', 'string', 'max:255'],
            'nominating_body' => ['sometimes', 'nullable', 'string', 'max:255'],
            'adjudication_rules' => ['sometimes', 'nullable', 'string', 'max:255'],
            'other_dispute_resolution_notes' => ['sometimes', 'nullable', 'string'],

            // --- Separate agreement to adjudicate ---
            'separate_agreement_status' => ['sometimes', Rule::in(CaseAdjudicationAssessment::SEPARATE_AGREEMENT_STATUSES)],
            'separate_agreement_document_id' => [
                'sometimes', 'nullable',
                Rule::exists('case_documents', 'id')->where('case_id', $case?->id),
            ],
            'separate_agreement_date' => ['sometimes', 'nullable', 'date'],
            'separate_agreement_summary' => ['sometimes', 'nullable', 'string'],
            'separate_agreement_party_ids' => ['sometimes', 'nullable', 'array'],
            'separate_agreement_party_ids.*' => [
                'integer',
                Rule::exists('case_parties', 'id')->where('case_id', $case?->id),
            ],

            // --- Preliminary basis & assessment outcome (staff judgement) ---
            'assessment_basis' => ['sometimes', 'nullable', Rule::in(CaseAdjudicationAssessment::ASSESSMENT_BASES)],
            'assessment_status' => ['sometimes', Rule::in(CaseAdjudicationAssessment::ASSESSMENT_STATUSES)],
            'internal_notes' => ['sometimes', 'nullable', 'string'],
        ];
    }
}
