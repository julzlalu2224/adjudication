<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCaseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isStaff() ?? false;
    }

    public function rules(): array
    {
        return [
            'client_company_id' => ['required', 'exists:companies,id'],
            'assigned_admin_id' => ['nullable', 'exists:users,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'dispute_type' => ['nullable', 'string', 'max:120'],
            'contract_reference' => ['nullable', 'string', 'max:120'],
            'contract_date' => ['nullable', 'date'],
            'claimant_name' => ['nullable', 'string', 'max:255'],
            'respondent_name' => ['nullable', 'string', 'max:255'],
            'adjudicator_name' => ['nullable', 'string', 'max:255'],
            'status' => ['sometimes', Rule::in([
                'draft', 'open', 'active', 'awaiting_client', 'awaiting_response',
                'decision_pending', 'decided', 'enforcement', 'closed', 'cancelled',
            ])],
            'notice_date' => ['nullable', 'date'],
            'referral_date' => ['nullable', 'date'],
            'decision_due_date' => ['nullable', 'date'],
            'amount_in_dispute' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'size:3'],
        ];
    }
}
