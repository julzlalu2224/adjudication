<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    /**
     * Super admins bypass all checks (consistent with every other policy in
     * this codebase).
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
        return $user->isStaff();
    }

    public function view(User $user, User $target): bool
    {
        return $user->isStaff();
    }

    public function create(User $user): bool
    {
        return $user->isStaff();
    }

    /**
     * Staff may manage users, but a plain admin may not edit, deactivate or
     * reactivate a super_admin's account — that privilege tier is only ever
     * managed by another super_admin (who already bypasses this via
     * before()). This is the one place this codebase draws a distinction
     * between admin and super_admin; everywhere else they are equal.
     */
    public function update(User $user, User $target): bool
    {
        if (! $user->isStaff()) {
            return false;
        }

        return ! $target->isSuperAdmin();
    }

    public function activate(User $user, User $target): bool
    {
        return $this->update($user, $target);
    }

    public function deactivate(User $user, User $target): bool
    {
        return $this->update($user, $target);
    }
}
