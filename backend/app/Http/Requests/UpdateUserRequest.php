<?php

namespace App\Http\Requests;

use App\Models\Company;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Profile/role/company editing only. `is_active` is deliberately NOT handled
 * here — activation/deactivation goes through its own dedicated endpoints
 * (UserController::activate/deactivate) so the last-super-admin,
 * self-lockout and token-revocation checks in UserManagementService can't be
 * bypassed via a generic field update.
 */
class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        /** @var \App\Models\User $target */
        $target = $this->route('user');
        $effectiveRole = $this->input('role', $target?->getRoleNames()->first());

        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($target?->id)],
            'job_title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],

            'role' => [
                'sometimes',
                Rule::in(['super_admin', 'admin', 'client']),
                function ($attribute, $value, $fail) {
                    if ($value === 'super_admin' && ! $this->user()?->isSuperAdmin()) {
                        $fail('Only a Super Admin may assign the Super Admin role.');
                    }
                },
            ],

            // Only required when this request is itself converting the user
            // TO the client role (not merely because the target already
            // happens to be a client — editing an existing client's
            // name/email shouldn't force company_id to be resent). Whenever
            // company_id IS supplied, it must be consistent with the
            // EFFECTIVE role either way: a client company for a client
            // target/role, the service-provider company for a staff
            // target/role — this is the check the plain Rule::exists()
            // pattern used elsewhere (e.g. StoreCaseRequest) can't express,
            // since it only knows one direction.
            'company_id' => [
                Rule::requiredIf($this->input('role') === 'client'),
                'nullable',
                'integer',
                function ($attribute, $value, $fail) use ($effectiveRole) {
                    if ($value === null) {
                        return;
                    }

                    $company = Company::find($value);
                    if (! $company) {
                        $fail('The selected company is invalid.');

                        return;
                    }

                    if ($effectiveRole === 'client' && $company->type !== 'client') {
                        $fail('A client user must be assigned to a client company.');
                    } elseif ($effectiveRole !== 'client' && $company->type !== 'service_provider') {
                        $fail('Staff users must be assigned to the service-provider company.');
                    }
                },
            ],
        ];
    }
}
