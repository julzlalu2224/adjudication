<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    private Company $provider;

    private Company $clientCompany;

    private Company $otherClientCompany;

    private User $superAdmin;

    private User $admin;

    private User $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->provider = Company::create(['name' => 'Adjudication Services', 'slug' => 'adj-services', 'type' => 'service_provider']);
        $this->clientCompany = Company::create(['name' => 'Northgate Construction Ltd', 'slug' => 'northgate', 'type' => 'client']);
        $this->otherClientCompany = Company::create(['name' => 'Other Co Ltd', 'slug' => 'other-co', 'type' => 'client']);

        $this->superAdmin = User::create([
            'name' => 'Super Admin', 'email' => 'superadmin@test.local', 'password' => bcrypt('password'),
            'company_id' => $this->provider->id,
        ]);
        $this->superAdmin->assignRole('super_admin');

        $this->admin = User::create([
            'name' => 'Test Admin', 'email' => 'admin@test.local', 'password' => bcrypt('password'),
            'company_id' => $this->provider->id,
        ]);
        $this->admin->assignRole('admin');

        $this->client = User::create([
            'name' => 'Test Client', 'email' => 'client@test.local', 'password' => bcrypt('password'),
            'company_id' => $this->clientCompany->id,
        ]);
        $this->client->assignRole('client');
    }

    // --- 1 & 2. authorization ---
    public function test_admin_can_list_users(): void
    {
        $response = $this->actingAs($this->admin)->getJson('/api/admin/users');
        $response->assertOk();
    }

    public function test_client_is_blocked_from_all_user_management_endpoints(): void
    {
        $this->actingAs($this->client)->getJson('/api/admin/users')->assertForbidden();
        $this->actingAs($this->client)->postJson('/api/admin/users', [])->assertForbidden();
        $this->actingAs($this->client)->putJson("/api/admin/users/{$this->admin->id}", [])->assertForbidden();
        $this->actingAs($this->client)->postJson("/api/admin/users/{$this->admin->id}/deactivate")->assertForbidden();
        $this->actingAs($this->client)->postJson("/api/admin/users/{$this->admin->id}/activate")->assertForbidden();
    }

    // --- 3. create user ---
    public function test_admin_can_create_a_client_user(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/users', [
            'name' => 'New Client User',
            'email' => 'newclient@test.local',
            'password' => 'password123',
            'role' => 'client',
            'company_id' => $this->clientCompany->id,
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.role', 'client');
        $response->assertJsonPath('data.company_id', $this->clientCompany->id);
        $this->assertDatabaseHas('users', ['email' => 'newclient@test.local']);
    }

    public function test_admin_can_create_an_admin_user_who_is_placed_on_the_service_provider_company(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/users', [
            'name' => 'New Staff User',
            'email' => 'newstaff@test.local',
            'password' => 'password123',
            'role' => 'admin',
            // Deliberately NOT sending company_id — staff are auto-assigned.
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.role', 'admin');
        $response->assertJsonPath('data.company_id', $this->provider->id);
    }

    // --- 4. email uniqueness ---
    public function test_create_rejects_duplicate_email(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/users', [
            'name' => 'Dup', 'email' => $this->client->email, 'password' => 'password123',
            'role' => 'client', 'company_id' => $this->clientCompany->id,
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['email']);
    }

    // --- 5. password hashed ---
    public function test_created_user_password_is_hashed(): void
    {
        $this->actingAs($this->admin)->postJson('/api/admin/users', [
            'name' => 'Hash Check', 'email' => 'hashcheck@test.local', 'password' => 'password123',
            'role' => 'client', 'company_id' => $this->clientCompany->id,
        ]);

        $user = User::where('email', 'hashcheck@test.local')->first();
        $this->assertNotEquals('password123', $user->password);
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('password123', $user->password));
    }

    // --- 6. valid role assignment ---
    public function test_only_super_admin_can_create_a_super_admin(): void
    {
        $adminAttempt = $this->actingAs($this->admin)->postJson('/api/admin/users', [
            'name' => 'New SA', 'email' => 'newsa1@test.local', 'password' => 'password123', 'role' => 'super_admin',
        ]);
        $adminAttempt->assertUnprocessable();
        $adminAttempt->assertJsonValidationErrors(['role']);

        $superAdminAttempt = $this->actingAs($this->superAdmin)->postJson('/api/admin/users', [
            'name' => 'New SA', 'email' => 'newsa2@test.local', 'password' => 'password123', 'role' => 'super_admin',
        ]);
        $superAdminAttempt->assertCreated();
    }

    // --- 7. invalid/reserved role rejected ---
    public function test_reserved_roles_are_rejected(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/users', [
            'name' => 'Reserved', 'email' => 'reserved@test.local', 'password' => 'password123', 'role' => 'adjudicator',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['role']);
    }

    // --- 8. client user requires correct company ---
    public function test_client_role_requires_a_client_company(): void
    {
        $missingCompany = $this->actingAs($this->admin)->postJson('/api/admin/users', [
            'name' => 'No Co', 'email' => 'noco@test.local', 'password' => 'password123', 'role' => 'client',
        ]);
        $missingCompany->assertUnprocessable();
        $missingCompany->assertJsonValidationErrors(['company_id']);

        $wrongTypeCompany = $this->actingAs($this->admin)->postJson('/api/admin/users', [
            'name' => 'Wrong Co', 'email' => 'wrongco@test.local', 'password' => 'password123',
            'role' => 'client', 'company_id' => $this->provider->id, // service_provider, not client
        ]);
        $wrongTypeCompany->assertUnprocessable();
        $wrongTypeCompany->assertJsonValidationErrors(['company_id']);
    }

    // --- 9. edit name/email ---
    public function test_admin_can_edit_name_and_email(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/admin/users/{$this->client->id}", [
            'name' => 'Renamed Client',
            'email' => 'renamed@test.local',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.name', 'Renamed Client');
        $response->assertJsonPath('data.email', 'renamed@test.local');
    }

    // --- 10. role update ---
    public function test_admin_can_promote_a_client_user_to_admin(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/admin/users/{$this->client->id}", [
            'role' => 'admin',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.role', 'admin');
        $response->assertJsonPath('data.company_id', $this->provider->id);

        $this->assertContains(
            'user.role_changed',
            ActivityLog::pluck('action')->all(),
        );
    }

    // --- 11. company update/scoping ---
    public function test_moving_a_client_user_to_another_client_company_is_allowed(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/admin/users/{$this->client->id}", [
            'company_id' => $this->otherClientCompany->id,
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.company_id', $this->otherClientCompany->id);
    }

    public function test_staff_company_id_cannot_be_set_to_a_client_company(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/admin/users/{$this->admin->id}", [
            'company_id' => $this->clientCompany->id,
        ]);

        // Rejected by validation (company_id must reference a client company
        // when supplied at all) — the service's own re-derivation is the
        // second line of defence if this were ever bypassed.
        $response->assertUnprocessable();
    }

    // --- 12. deactivate user ---
    public function test_admin_can_deactivate_another_staff_user(): void
    {
        $target = User::create(['name' => 'Deact', 'email' => 'deact@test.local', 'password' => bcrypt('x'), 'company_id' => $this->provider->id]);
        $target->assignRole('admin');

        $response = $this->actingAs($this->admin)->postJson("/api/admin/users/{$target->id}/deactivate");

        $response->assertOk();
        $response->assertJsonPath('data.is_active', false);
    }

    // --- 13. inactive user cannot log in ---
    public function test_deactivated_user_cannot_log_in(): void
    {
        $target = User::create(['name' => 'Deact2', 'email' => 'deact2@test.local', 'password' => bcrypt('password123'), 'company_id' => $this->provider->id]);
        $target->assignRole('admin');
        $this->actingAs($this->admin)->postJson("/api/admin/users/{$target->id}/deactivate")->assertOk();

        $response = $this->postJson('/api/auth/login', ['email' => 'deact2@test.local', 'password' => 'password123']);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['email']);
    }

    // --- 14. existing tokens revoked on deactivation ---
    public function test_deactivation_revokes_existing_tokens(): void
    {
        $target = User::create(['name' => 'Deact3', 'email' => 'deact3@test.local', 'password' => bcrypt('password123'), 'company_id' => $this->provider->id]);
        $target->assignRole('admin');
        $token = $target->createToken('web')->plainTextToken;

        $this->assertDatabaseCount('personal_access_tokens', 1);

        $this->actingAs($this->admin)->postJson("/api/admin/users/{$target->id}/deactivate")->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);

        // actingAs() binds the admin to the auth guard for the rest of this
        // test regardless of what Authorization header a later request
        // sends — forget it first so the next call is authenticated purely
        // by the (now-deleted) bearer token, as a real unauthenticated
        // client's request would be.
        $this->app['auth']->forgetGuards();

        // The now-revoked token can no longer authenticate.
        $response = $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/auth/me');
        $response->assertUnauthorized();
    }

    // --- 15. reactivate user ---
    public function test_admin_can_reactivate_a_deactivated_user(): void
    {
        $target = User::create(['name' => 'Deact4', 'email' => 'deact4@test.local', 'password' => bcrypt('x'), 'company_id' => $this->provider->id, 'is_active' => false]);
        $target->assignRole('admin');

        $response = $this->actingAs($this->admin)->postJson("/api/admin/users/{$target->id}/activate");

        $response->assertOk();
        $response->assertJsonPath('data.is_active', true);
    }

    // --- 16. last Super Admin protection ---
    //
    // NOTE ON TEST STRATEGY: UserPolicy only lets a super_admin act on a
    // super_admin target at all (before() bypass), and any such acting super
    // admin necessarily counts toward the "how many are active" tally
    // himself — so a genuinely distinct-actor HTTP call can never actually
    // observe the target as "the last one" without the actor also being
    // part of that count (making the action safe, not blocked). The only
    // HTTP-reachable trigger of this business rule in practice is
    // self-action by the sole remaining super admin, which the separate
    // self-lockout check already intercepts first. To prove the
    // last-active-Super-Admin business rule itself, in isolation from
    // self-lockout and from policy authorization, we call
    // UserManagementService directly — this is the same rule that protects
    // the (unreachable via a different HTTP actor) production scenario.
    public function test_service_blocks_deactivating_the_last_active_super_admin(): void
    {
        $service = app(\App\Services\UserManagementService::class);

        $this->expectException(\Illuminate\Validation\ValidationException::class);

        // $this->superAdmin is the only active super admin; a distinct actor
        // (not $this->superAdmin) attempts the deactivation.
        $service->deactivate($this->superAdmin, $this->admin);
    }

    public function test_service_allows_deactivating_a_super_admin_when_another_remains_active(): void
    {
        $secondSuperAdmin = User::create(['name' => 'SA2', 'email' => 'sa2@test.local', 'password' => bcrypt('x'), 'company_id' => $this->provider->id]);
        $secondSuperAdmin->assignRole('super_admin');

        $service = app(\App\Services\UserManagementService::class);
        $result = $service->deactivate($this->superAdmin, $secondSuperAdmin);

        $this->assertFalse($result->is_active);
    }

    public function test_service_blocks_demoting_the_last_active_super_admin(): void
    {
        $service = app(\App\Services\UserManagementService::class);

        $this->expectException(\Illuminate\Validation\ValidationException::class);

        $service->update($this->superAdmin, ['role' => 'admin'], $this->admin);
    }

    // --- 17. self-lockout protection (fully HTTP-reachable in practice) ---
    public function test_user_cannot_deactivate_their_own_account(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/admin/users/{$this->admin->id}/deactivate");

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['user']);
    }

    public function test_super_admin_cannot_demote_their_own_role(): void
    {
        $response = $this->actingAs($this->superAdmin)->putJson("/api/admin/users/{$this->superAdmin->id}", [
            'role' => 'admin',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['role']);
    }

    // --- plain admin cannot touch a super_admin account at all (UserPolicy) ---
    public function test_plain_admin_cannot_edit_or_deactivate_a_super_admin(): void
    {
        $this->actingAs($this->admin)->putJson("/api/admin/users/{$this->superAdmin->id}", ['name' => 'x'])->assertForbidden();
        $this->actingAs($this->admin)->postJson("/api/admin/users/{$this->superAdmin->id}/deactivate")->assertForbidden();
    }

    // --- activity logging ---
    public function test_user_lifecycle_events_are_logged_without_leaking_the_password(): void
    {
        $this->actingAs($this->admin)->postJson('/api/admin/users', [
            'name' => 'Logged User', 'email' => 'logged@test.local', 'password' => 'super-secret-pw',
            'role' => 'client', 'company_id' => $this->clientCompany->id,
        ])->assertCreated();

        $created = ActivityLog::where('action', 'user.created')->first();
        $this->assertNotNull($created);
        $this->assertStringNotContainsString('super-secret-pw', (string) $created->description);
        $this->assertStringNotContainsString('super-secret-pw', json_encode($created->new_values));
    }

    // --- pagination (Batch 5 / final-audit Blocker #2) ---
    public function test_user_list_is_paginated_and_page_two_is_reachable(): void
    {
        // superAdmin, admin, client already exist (3) — create 22 more so
        // there are 25 users in total: page 1 (20) + page 2 (5).
        for ($i = 1; $i <= 22; $i++) {
            User::create([
                'name' => "Extra User {$i}", 'email' => "extra{$i}@test.local", 'password' => bcrypt('password'),
                'company_id' => $this->provider->id,
            ])->assignRole('admin');
        }

        $first = $this->actingAs($this->admin)->getJson('/api/admin/users');
        $first->assertOk();
        $this->assertCount(20, $first->json('data'));
        $this->assertSame(1, $first->json('meta.current_page'));
        $this->assertSame(2, $first->json('meta.last_page'));
        $this->assertSame(25, $first->json('meta.total'));

        $second = $this->actingAs($this->admin)->getJson('/api/admin/users?page=2');
        $second->assertOk();
        $this->assertCount(5, $second->json('data'));
        $this->assertSame(2, $second->json('meta.current_page'));

        $firstIds = collect($first->json('data'))->pluck('id');
        $secondIds = collect($second->json('data'))->pluck('id');
        $this->assertEmpty($firstIds->intersect($secondIds));
    }

    public function test_user_search_finds_a_user_beyond_the_first_page(): void
    {
        for ($i = 1; $i <= 22; $i++) {
            User::create([
                'name' => "Extra User {$i}", 'email' => "extra{$i}@test.local", 'password' => bcrypt('password'),
                'company_id' => $this->provider->id,
            ])->assignRole('admin');
        }
        // Would only be reachable on page 2 of an unfiltered list, proving
        // search runs server-side over the whole dataset, not just page 1.
        User::create([
            'name' => 'Zylo Searchable Person', 'email' => 'zylo-searchable@test.local', 'password' => bcrypt('password'),
            'company_id' => $this->provider->id,
        ])->assignRole('admin');

        $response = $this->actingAs($this->admin)->getJson('/api/admin/users?search=Zylo');

        $response->assertOk();
        $this->assertSame(1, $response->json('meta.total'));
        $this->assertSame('Zylo Searchable Person', $response->json('data.0.name'));
    }

    public function test_pagination_does_not_change_role_and_company_authorization(): void
    {
        for ($i = 1; $i <= 22; $i++) {
            User::create([
                'name' => "Extra User {$i}", 'email' => "extra{$i}@test.local", 'password' => bcrypt('password'),
                'company_id' => $this->provider->id,
            ])->assignRole('admin');
        }

        $this->actingAs($this->client)->getJson('/api/admin/users?page=2')->assertForbidden();
        $this->actingAs($this->admin)->getJson('/api/admin/users?page=2')->assertOk();
    }
}
