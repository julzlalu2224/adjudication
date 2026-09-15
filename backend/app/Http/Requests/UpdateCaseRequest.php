<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class UpdateCaseRequest extends StoreCaseRequest
{
    public function rules(): array
    {
        $rules = parent::rules();
        $rules['client_company_id'] = ['sometimes', Rule::exists('companies', 'id')->where('type', 'client')];
        $rules['title'] = ['sometimes', 'string', 'max:255'];
        $rules['stage'] = ['sometimes', 'string', 'max:120'];
        $rules['decision_date'] = ['nullable', 'date'];
        $rules['response_due_date'] = ['nullable', 'date'];
        $rules['reply_due_date'] = ['nullable', 'date'];
        $rules['nomination_date'] = ['nullable', 'date'];
        $rules['appointment_date'] = ['nullable', 'date'];

        // Decision / outcome capture — real columns, editable ahead of or at Decision/Closed.
        $rules['outcome'] = ['nullable', 'string', 'max:60'];
        $rules['amount_awarded'] = ['nullable', 'numeric', 'min:0'];
        $rules['costs_awarded'] = ['nullable', 'numeric', 'min:0'];
        $rules['settlement_status'] = ['nullable', 'string', 'max:60'];
        $rules['case_summary'] = ['nullable', 'string'];

        return $rules;
    }
}
