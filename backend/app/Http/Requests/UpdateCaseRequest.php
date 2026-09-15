<?php

namespace App\Http\Requests;

class UpdateCaseRequest extends StoreCaseRequest
{
    public function rules(): array
    {
        $rules = parent::rules();
        $rules['client_company_id'] = ['sometimes', 'exists:companies,id'];
        $rules['title'] = ['sometimes', 'string', 'max:255'];
        $rules['stage'] = ['sometimes', 'string', 'max:120'];
        $rules['decision_date'] = ['nullable', 'date'];
        $rules['response_due_date'] = ['nullable', 'date'];
        $rules['reply_due_date'] = ['nullable', 'date'];
        $rules['nomination_date'] = ['nullable', 'date'];
        $rules['appointment_date'] = ['nullable', 'date'];

        return $rules;
    }
}
