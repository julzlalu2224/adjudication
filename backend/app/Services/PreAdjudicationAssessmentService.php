<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\CaseAdjudicationAssessment;
use App\Models\User;
use Illuminate\Validation\ValidationException;

/**
 * Pre-Adjudication intake & eligibility ASSESSMENT.
 *
 * This service records facts and a staff-judged preliminary basis for
 * proceeding to adjudication, and the human confirmation of that assessment.
 * It never determines legal eligibility itself — see the class docblock on
 * CaseAdjudicationAssessment. `confirm()` is the only place `reviewed_by_user_id`
 * / `reviewed_at` are set, and it is only ever called with an authenticated,
 * authorised (staff) user — enforced by the calling controller's policy check,
 * not by this service.
 */
class PreAdjudicationAssessmentService
{
    public function __construct(private ActivityLogService $activity) {}

    /**
     * Fetch or lazily create the (always exactly one) assessment row for a case.
     */
    public function forCase(AdjudicationCase $case): CaseAdjudicationAssessment
    {
        return CaseAdjudicationAssessment::firstOrCreate(['case_id' => $case->id]);
    }

    /**
     * Update assessment fields. Refuses to edit a confirmed assessment in
     * place — staff must explicitly reopen() first, so that "confirmed" always
     * means "reflects what was actually reviewed", and every substantive edit
     * after confirmation is a deliberate, logged reopening.
     *
     * @param  array<string,mixed>  $data  Already-validated fields.
     */
    public function update(CaseAdjudicationAssessment $assessment, array $data, User $user): CaseAdjudicationAssessment
    {
        if ($assessment->isConfirmed()) {
            throw ValidationException::withMessages([
                'assessment' => ['This assessment is confirmed. Reopen it before making changes.'],
            ]);
        }

        $trackedKeys = array_keys($data);
        $old = $assessment->only($trackedKeys);

        $assessment->update($data);

        $this->activity->log(
            'assessment.updated',
            'Updated pre-adjudication assessment',
            $assessment->case_id,
            $old,
            $assessment->only($trackedKeys),
            $user,
        );

        $this->logNotableChanges($assessment, $old, $user);

        return $assessment->fresh();
    }

    /**
     * Emit a specific, human-readable activity entry for a few
     * business-meaningful field changes, in addition to the generic
     * `assessment.updated` diff (which already carries the raw before/after).
     */
    private function logNotableChanges(CaseAdjudicationAssessment $assessment, array $old, User $user): void
    {
        if (array_key_exists('dispute_classification', $old) && $old['dispute_classification'] !== $assessment->dispute_classification) {
            $this->activity->log(
                'assessment.classification_changed',
                'Dispute classification set to '.($assessment->dispute_classification ?? 'unspecified'),
                $assessment->case_id,
                user: $user,
            );
        }

        if (array_key_exists('contract_review_status', $old) && $old['contract_review_status'] !== $assessment->contract_review_status) {
            $this->activity->log(
                'assessment.contract_review_changed',
                'Contract review status set to '.$assessment->contract_review_status,
                $assessment->case_id,
                user: $user,
            );
        }

        if (array_key_exists('adjudication_clause_status', $old) && $old['adjudication_clause_status'] !== $assessment->adjudication_clause_status) {
            $this->activity->log(
                'assessment.clause_status_changed',
                'Adjudication clause status set to '.$assessment->adjudication_clause_status,
                $assessment->case_id,
                user: $user,
            );
        }

        if (array_key_exists('separate_agreement_status', $old) && $old['separate_agreement_status'] !== $assessment->separate_agreement_status) {
            $this->activity->log(
                'assessment.separate_agreement_changed',
                'Separate agreement to adjudicate status set to '.$assessment->separate_agreement_status,
                $assessment->case_id,
                user: $user,
            );
        }

        if (array_key_exists('assessment_status', $old) && $old['assessment_status'] !== $assessment->assessment_status) {
            $this->activity->log(
                'assessment.status_changed',
                'Assessment outcome set to '.$assessment->assessment_status,
                $assessment->case_id,
                user: $user,
            );
        }
    }

    /**
     * Assessment statuses that represent a DELIBERATE, reached outcome of
     * staff review — the only statuses that may be confirmed. `not_started`,
     * `in_review` and `further_information_required` describe review still
     * in progress: confirming while in one of those states would let staff
     * "confirm" an assessment that hasn't actually reached a conclusion.
     *
     * NOTE: confirming with POTENTIAL_ISSUE_IDENTIFIED or
     * DO_NOT_PROCEED_MANUAL_DECISION is valid and DOES represent completed
     * staff review — but "confirmed" is not the same thing as "approved to
     * proceed". Only READY_TO_PROCEED clears normal Pre-Adjudication
     * completion (see blockedReasons()); the other two remain blocked from
     * normal progression even once confirmed.
     */
    private const CONFIRMABLE_STATUSES = [
        'ready_to_proceed',
        'potential_issue_identified',
        'do_not_proceed_manual_decision',
    ];

    /**
     * Record the required HUMAN confirmation. This is the ONLY authoritative
     * "an authorised person has reviewed this" record in the system — it does
     * not, by itself, imply the dispute IS eligible for adjudication, and it
     * does not, by itself, mean the case may progress: confirming with
     * DO_NOT_PROCEED_MANUAL_DECISION or POTENTIAL_ISSUE_IDENTIFIED is a
     * complete, valid staff review whose deliberate outcome is that normal
     * progression should NOT happen (see blockedReasons()).
     *
     * Requires the assessment to already carry a recorded classification and
     * basis (an explicit "not yet identified" / "further review required"
     * value satisfies this), and to be reaching one of the CONFIRMABLE_STATUSES
     * — confirmation is a sign-off on a concluded review, not a way to
     * fast-track one still in progress.
     */
    public function confirm(CaseAdjudicationAssessment $assessment, User $user, ?string $assessmentStatus = null): CaseAdjudicationAssessment
    {
        if (! $assessment->dispute_classification) {
            throw ValidationException::withMessages([
                'dispute_classification' => ['Record a dispute classification before confirming the assessment.'],
            ]);
        }

        if (! $assessment->assessment_basis) {
            throw ValidationException::withMessages([
                'assessment_basis' => ['Record an assessment basis (or "further review required") before confirming.'],
            ]);
        }

        $finalStatus = $assessmentStatus ?? $assessment->assessment_status;

        if (! in_array($finalStatus, self::CONFIRMABLE_STATUSES, true)) {
            throw ValidationException::withMessages([
                'assessment_status' => [
                    'The assessment must reach a concluded outcome — Ready to Proceed, '
                    .'Potential Issue Identified, or Do Not Proceed — before it can be confirmed.',
                ],
            ]);
        }

        $assessment->assessment_status = $finalStatus;
        $assessment->reviewed_by_user_id = $user->id;
        $assessment->reviewed_at = now();
        $assessment->save();

        $this->activity->log(
            'assessment.confirmed',
            "{$user->name} confirmed the pre-adjudication assessment ({$assessment->assessment_status})",
            $assessment->case_id,
            user: $user,
        );

        return $assessment->fresh();
    }

    /**
     * Reopen a confirmed assessment for further editing. Clears the human
     * confirmation — it must be re-confirmed before Pre-Adjudication can
     * complete again.
     */
    public function reopen(CaseAdjudicationAssessment $assessment, User $user): CaseAdjudicationAssessment
    {
        if (! $assessment->isConfirmed()) {
            throw ValidationException::withMessages([
                'assessment' => ['This assessment is not currently confirmed.'],
            ]);
        }

        $assessment->reviewed_by_user_id = null;
        $assessment->reviewed_at = null;
        $assessment->save();

        $this->activity->log(
            'assessment.reopened',
            "{$user->name} reopened the pre-adjudication assessment for further review",
            $assessment->case_id,
            user: $user,
        );

        return $assessment->fresh();
    }

    /**
     * Reasons the Pre-Adjudication stage cannot yet NORMALLY complete,
     * derived from the assessment. Deliberately minimal on facts — it does
     * NOT require a contract document or a particular clause finding, so a
     * case can progress while genuinely uncertain — but strict on outcome:
     * normal progression requires the assessment to be CONFIRMED *and*
     * confirmed with the READY_TO_PROCEED outcome specifically.
     *
     * "Confirmed" and "ready to proceed" are deliberately separate checks and
     * separate messages: a confirmed assessment whose outcome is
     * POTENTIAL_ISSUE_IDENTIFIED or DO_NOT_PROCEED_MANUAL_DECISION represents
     * completed staff review that has NOT approved the case to proceed, and
     * must remain blocked here. Force-complete (with a mandatory reason,
     * unchanged) remains the only way past this.
     *
     * @return array<int,string>
     */
    public function blockedReasons(?CaseAdjudicationAssessment $assessment): array
    {
        if (! $assessment) {
            return ['Pre-adjudication assessment has not been started.'];
        }

        $blocked = [];

        if (! $assessment->dispute_classification) {
            $blocked[] = 'Dispute classification not recorded.';
        }

        if (! $assessment->assessment_basis) {
            $blocked[] = 'Assessment basis not recorded.';
        }

        if (! $assessment->isConfirmed()) {
            $blocked[] = 'Pre-adjudication assessment not yet confirmed by an authorised staff member.';
        } elseif ($assessment->assessment_status !== 'ready_to_proceed') {
            $blocked[] = 'Pre-adjudication assessment is confirmed but not marked Ready to Proceed ('
                .'current outcome: '.$assessment->assessment_status.').';
        }

        return $blocked;
    }

    public function canCompletePreAdjudication(?CaseAdjudicationAssessment $assessment): bool
    {
        return empty($this->blockedReasons($assessment));
    }
}
