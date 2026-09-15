<?php

namespace App\Services;

use App\Models\Company;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * Staff user administration: create/update/activate/deactivate. Centralised
 * here (rather than left in the controller) because several rules are
 * cross-cutting and reused across more than one action — role/company
 * consistency, last-active-Super-Admin protection, self-lockout protection,
 * and token revocation on deactivation — exactly the kind of business logic
 * this codebase's CLAUDE.md convention reserves a Service for (see
 * PreAdjudicationAssessmentService for the same pattern).
 */
class UserManagementService
{
    public function __construct(private ActivityLogService $activity) {}

    /**
     * Create a staff or client user. Staff (admin/super_admin) are always
     * placed on the single service-provider company — mirroring
     * CaseController::store()'s existing `Company::serviceProviders()->firstOrFail()`
     * pattern — never on whatever `company_id` the request happened to send.
     * Client users are placed on the client company already validated by
     * StoreUserRequest.
     *
     * @param  array<string,mixed>  $data  Already-validated fields.
     */
    public function create(array $data, User $actor): User
    {
        $role = $data['role'];
        $companyId = $role === 'client'
            ? $data['company_id']
            : Company::serviceProviders()->firstOrFail()->id;

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'job_title' => $data['job_title'] ?? null,
            'phone' => $data['phone'] ?? null,
            'is_active' => $data['is_active'] ?? true,
            'company_id' => $companyId,
        ]);
        $user->assignRole($role);

        $this->activity->log(
            'user.created',
            "{$actor->name} created user {$user->name} ({$role})",
            user: $actor,
        );

        return $user->fresh(['company', 'roles']);
    }

    /**
     * Update profile/role/company fields (never `is_active` — see
     * UpdateUserRequest's docblock). Applies the same company-consistency
     * rule as create() when the role changes, and refuses a role change that
     * would demote the last active Super Admin or that the acting user is
     * applying to themself.
     *
     * @param  array<string,mixed>  $data  Already-validated fields.
     */
    public function update(User $target, array $data, User $actor): User
    {
        $newRole = $data['role'] ?? null;
        $currentRole = $target->getRoleNames()->first();

        if ($newRole !== null && $newRole !== $currentRole) {
            if ($currentRole === 'super_admin' && $target->id === $actor->id) {
                throw ValidationException::withMessages([
                    'role' => ['You cannot remove your own Super Admin access.'],
                ]);
            }

            if ($currentRole === 'super_admin') {
                $this->assertNotLastActiveSuperAdmin($target, 'Cannot change the role of the last active Super Admin.');
            }
        }

        $old = $target->only(array_keys($data));
        $target->fill(collect($data)->except(['role', 'company_id'])->all());

        // Company is always derived from the EFFECTIVE role, unconditionally
        // — never taken as-is from fill() above. Without this, a request that
        // sends `company_id` without changing `role` could otherwise leave a
        // staff user pointed at a client company (the request rule only
        // requires company_id to reference a client company when present; it
        // doesn't forbid it for a staff target), which would break the
        // staff/client invariant every other module relies on.
        $effectiveRole = $newRole ?? $currentRole;
        if ($effectiveRole === 'client') {
            // A client user keeps their existing company unless a new one
            // (already validated as type=client) was explicitly given.
            $target->company_id = $data['company_id'] ?? $target->company_id;
        } else {
            // Staff are always the service-provider company — same rule as
            // create(), and re-applied here even when the role isn't
            // changing, so company_id can never drift for a staff user.
            $target->company_id = Company::serviceProviders()->firstOrFail()->id;
        }

        $target->save();

        if ($newRole !== null && $newRole !== $currentRole) {
            $target->syncRoles([$newRole]);
            $this->activity->log(
                'user.role_changed',
                "{$actor->name} changed {$target->name}'s role from {$currentRole} to {$newRole}",
                user: $actor,
            );
        }

        $this->activity->log(
            'user.updated',
            "{$actor->name} updated user {$target->name}",
            null,
            $old,
            $target->only(array_keys($data)),
            $actor,
        );

        return $target->fresh(['company', 'roles']);
    }

    public function activate(User $target, User $actor): User
    {
        $target->update(['is_active' => true]);

        $this->activity->log('user.activated', "{$actor->name} activated user {$target->name}", user: $actor);

        return $target->fresh(['company', 'roles']);
    }

    /**
     * Deactivate a user: block login (existing is_active check in
     * AuthController::login) AND revoke every existing Sanctum token so an
     * already-issued bearer token stops working immediately — otherwise
     * "deactivated" would not actually mean deactivated for an active
     * session. Refuses to deactivate the acting user's own account, and
     * refuses to leave the platform with zero active Super Admins.
     */
    public function deactivate(User $target, User $actor): User
    {
        if ($target->id === $actor->id) {
            throw ValidationException::withMessages([
                'user' => ['You cannot deactivate your own account while signed in.'],
            ]);
        }

        if ($target->hasRole('super_admin')) {
            $this->assertNotLastActiveSuperAdmin($target, 'Cannot deactivate the last active Super Admin.');
        }

        $target->update(['is_active' => false]);
        $target->tokens()->delete();

        $this->activity->log('user.deactivated', "{$actor->name} deactivated user {$target->name}", user: $actor);

        return $target->fresh(['company', 'roles']);
    }

    /**
     * Guards any action that would leave zero active Super Admins on the
     * platform. $target is assumed to currently hold the super_admin role
     * and currently be active — callers check that before calling this.
     */
    private function assertNotLastActiveSuperAdmin(User $target, string $message): void
    {
        // Always re-read from the database rather than trusting the caller's
        // in-memory instance — a model built via create() without an explicit
        // is_active still holds PHP null for it (the column's DB-level
        // default is never reflected back onto the in-memory object), which
        // would otherwise make this safety guard silently no-op.
        if (! $target->refresh()->is_active) {
            // Already inactive — removing it changes nothing about how many
            // active Super Admins exist.
            return;
        }

        $activeSuperAdmins = User::role('super_admin')->where('is_active', true)->count();

        if ($activeSuperAdmins <= 1) {
            throw ValidationException::withMessages(['user' => [$message]]);
        }
    }
}
