<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCasePartyRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Case-level authorization (staff-only) is enforced in the controller
        // via the AdjudicationCase policy.
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'role' => ['required', Rule::in([
                'claimant', 'respondent', 'adjudicator', 'representative',
                'solicitor', 'expert_witness', 'other',
            ])],
            'name' => ['required', 'string', 'max:255'],
            'organisation' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'address' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
