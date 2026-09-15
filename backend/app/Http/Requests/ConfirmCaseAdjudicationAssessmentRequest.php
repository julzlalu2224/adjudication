<?php

namespace App\Http\Requests;

use App\Models\CaseAdjudicationAssessment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ConfirmCaseAdjudicationAssessmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Staff-only confirmation is enforced in the controller via the case policy.
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            // Optional: set the final outcome as part of confirming, rather
            // than requiring a separate PUT first.
            'assessment_status' => ['sometimes', 'nullable', Rule::in(CaseAdjudicationAssessment::ASSESSMENT_STATUSES)],
        ];
    }
}
