<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ConfirmCaseAdjudicationAssessmentRequest;
use App\Http\Requests\UpdateCaseAdjudicationAssessmentRequest;
use App\Http\Resources\CaseAdjudicationAssessmentResource;
use App\Models\AdjudicationCase;
use App\Services\PreAdjudicationAssessmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Pre-Adjudication intake & eligibility assessment for a case (one row per
 * case — see CaseAdjudicationAssessment). Reuses the case's own
 * AdjudicationCasePolicy: `view` for reading, `update` (staff-only) for
 * every mutating action, so a client can never edit or confirm an
 * assessment, but may see the limited status view returned to them by
 * CaseAdjudicationAssessmentResource.
 */
class CaseAdjudicationAssessmentController extends Controller
{
    public function __construct(private PreAdjudicationAssessmentService $assessments) {}

    public function show(AdjudicationCase $case): JsonResponse
    {
        $this->authorize('view', $case);

        $assessment = $this->assessments->forCase($case)->load('reviewedBy.roles');

        return (new CaseAdjudicationAssessmentResource($assessment))->response();
    }

    public function update(UpdateCaseAdjudicationAssessmentRequest $request, AdjudicationCase $case): JsonResponse
    {
        $this->authorize('update', $case);

        $assessment = $this->assessments->forCase($case);
        $updated = $this->assessments->update($assessment, $request->validated(), $request->user());

        return (new CaseAdjudicationAssessmentResource($updated->load('reviewedBy.roles')))->response();
    }

    public function confirm(ConfirmCaseAdjudicationAssessmentRequest $request, AdjudicationCase $case): JsonResponse
    {
        $this->authorize('update', $case);

        $assessment = $this->assessments->forCase($case);
        $confirmed = $this->assessments->confirm(
            $assessment,
            $request->user(),
            $request->validated('assessment_status'),
        );

        return (new CaseAdjudicationAssessmentResource($confirmed->load('reviewedBy.roles')))->response();
    }

    public function reopen(Request $request, AdjudicationCase $case): JsonResponse
    {
        $this->authorize('update', $case);

        $assessment = $this->assessments->forCase($case);
        $reopened = $this->assessments->reopen($assessment, $request->user());

        return (new CaseAdjudicationAssessmentResource($reopened->load('reviewedBy.roles')))->response();
    }
}
