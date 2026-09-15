<?php

namespace App\Policies;

use App\Models\Company;
use App\Models\User;

class CompanyPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool
    {
        return $user->isStaff();
    }

    public function view(User $user, Company $company): bool
    {
        if ($user->isStaff()) {
            return true;
        }

        return $user->company_id === $company->id;
    }

    public function create(User $user): bool
    {
        return $user->isStaff();
    }

    public function update(User $user, Company $company): bool
    {
        return $user->isStaff();
    }

    public function delete(User $user, Company $company): bool
    {
        // Never allow deleting the service provider organisation.
        return $user->isStaff() && $company->type !== 'service_provider';
    }
}
