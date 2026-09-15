<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isStaff() ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')],
            'password' => ['required', 'string', 'min:8'],
            'job_title' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'is_active' => ['sometimes', 'boolean'],

            // Only the three roles the product actually uses today —
            // reserved roles (adjudicator, solicitor, expert_witness,
            // case_manager) have no permissions/UI and are not offered here.
            'role' => [
                'required',
                Rule::in(['super_admin', 'admin', 'client']),
                function ($attribute, $value, $fail) {
                    if ($value === 'super_admin' && ! $this->user()?->isSuperAdmin()) {
                        $fail('Only a Super Admin may create another Super Admin.');
                    }
                },
            ],

            // Required only for the client role — staff users are always
            // assigned to the (single) service-provider company automatically
            // by the controller, mirroring CaseController::store()'s existing
            // `Company::serviceProviders()->firstOrFail()` pattern, so it is
            // never accepted from the request for a staff role.
            'company_id' => [
                'required_if:role,client',
                'nullable',
                Rule::exists('companies', 'id')->where('type', 'client'),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'company_id.required_if' => 'A client user must be assigned to a client company.',
        ];
    }
}
