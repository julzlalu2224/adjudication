<?php

namespace App\Http\Requests;

class UpdateCasePartyRequest extends StoreCasePartyRequest
{
    public function rules(): array
    {
        $rules = parent::rules();
        $rules['role'][0] = 'sometimes';
        $rules['name'] = ['sometimes', 'string', 'max:255'];

        return $rules;
    }
}
