<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Pre-Adjudication intake & eligibility ASSESSMENT for a case (one row per
 * case). Captures facts and a staff-recorded preliminary basis; it is never
 * an automated legal eligibility determination.
 *
 * `reviewed_by_user_id` + `reviewed_at` represent the required HUMAN
 * confirmation (see PreAdjudicationAssessmentService::confirm()) — until
 * both are set, `isConfirmed()` is false and the Pre-Adjudication workflow
 * stage cannot complete without a staff force-override (see
 * StageValidationService).
 */
class CaseAdjudicationAssessment extends Model
{
    use HasFactory;

    /**
     * Dispute-classification values. Facts, not a legal conclusion.
     */
    public const CLASSIFICATIONS = [
        'commercial_construction',
        'homeowner_residential',
        'unsure_requires_review',
    ];

    public const CONTRACT_REVIEW_STATUSES = ['not_reviewed', 'reviewed', 'not_available'];

    public const CLAUSE_STATUSES = ['not_reviewed', 'present', 'absent', 'unclear'];

    public const SEPARATE_AGREEMENT_STATUSES = ['unknown', 'yes', 'no'];

    /**
     * Preliminary basis identified by staff — an assessment field, not a
     * software-determined legal outcome.
     */
    public const ASSESSMENT_BASES = [
        'contractual_adjudication_provision',
        'potential_statutory_basis',
        'separate_agreement_to_adjudicate',
        'multiple_bases_identified',
        'basis_not_yet_identified',
        'further_review_required',
    ];

    /**
     * Human-confirmed assessment status. READY_TO_PROCEED and
     * DO_NOT_PROCEED_MANUAL_DECISION are both explicit staff decisions —
     * neither is ever set automatically by the system.
     */
    public const ASSESSMENT_STATUSES = [
        'not_started',
        'in_review',
        'further_information_required',
        'potential_issue_identified',
        'ready_to_proceed',
        'do_not_proceed_manual_decision',
    ];

    protected $fillable = [
        'case_id',
        'dispute_classification', 'is_dwelling', 'occupier_notes', 'is_commercial_party',
        'contract_type', 'classification_notes',
        'contract_review_status', 'contract_document_id', 'contract_form', 'contract_date',
        'adjudication_clause_status', 'clause_reference', 'clause_summary',
        'dispute_resolution_provisions_reviewed', 'named_adjudicator', 'nominating_body',
        'adjudication_rules', 'other_dispute_resolution_notes',
        'separate_agreement_status', 'separate_agreement_document_id', 'separate_agreement_date',
        'separate_agreement_summary', 'separate_agreement_party_ids',
        'assessment_basis', 'assessment_status', 'internal_notes',
        'reviewed_by_user_id', 'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'is_dwelling' => 'boolean',
            'is_commercial_party' => 'boolean',
            'dispute_resolution_provisions_reviewed' => 'boolean',
            'contract_date' => 'date',
            'separate_agreement_date' => 'date',
            'separate_agreement_party_ids' => 'array',
            'reviewed_at' => 'datetime',
        ];
    }

    public function case(): BelongsTo
    {
        return $this->belongsTo(AdjudicationCase::class, 'case_id');
    }

    public function contractDocument(): BelongsTo
    {
        return $this->belongsTo(CaseDocument::class, 'contract_document_id');
    }

    public function separateAgreementDocument(): BelongsTo
    {
        return $this->belongsTo(CaseDocument::class, 'separate_agreement_document_id');
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by_user_id');
    }

    /**
     * True once an authorised staff member has confirmed the current
     * assessment. This — never any field's value alone — is what "eligibility
     * confirmed" means in this system.
     */
    public function isConfirmed(): bool
    {
        return $this->reviewed_by_user_id !== null && $this->reviewed_at !== null;
    }
}
