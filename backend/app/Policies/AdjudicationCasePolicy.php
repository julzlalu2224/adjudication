<?php

namespace App\Policies;

use App\Models\AdjudicationCase;
use App\Models\User;

class AdjudicationCasePolicy
{
    /**
     * Super admins bypass all checks.
     */
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool
    {
        return $user->isStaff() || $user->isClient();
    }

    public function view(User $user, AdjudicationCase $case): bool
    {
        if ($user->isStaff()) {
            return true;
        }

        // Clients may only view cases belonging to their own company.
        return $user->isClient() && $user->company_id === $case->client_company_id;
    }

    public function create(User $user): bool
    {
        return $user->isStaff();
    }

    public function update(User $user, AdjudicationCase $case): bool
    {
        return $user->isStaff();
    }

    public function delete(User $user, AdjudicationCase $case): bool
    {
        return $user->isStaff();
    }
}
