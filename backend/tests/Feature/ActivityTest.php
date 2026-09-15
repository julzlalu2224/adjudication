<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\AdjudicationCase;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ActivityTest extends TestCase
{
    use RefreshDatabase;

    private Company $provider;

    private Company $clientCompany;

    private User $superAdmin;

    private User $admin;

    private User $client;

    private AdjudicationCase $case;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->provider = Company::create(['name' => 'Adjudication Services', 'slug' => 'adj-services', 'type' => 'service_provider']);
        $this->clientCompany = Company::create(['name' => 'Northgate Construction Ltd', 'slug' => 'northgate', 'type' => 'client']);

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

        $this->case = AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-9001',
            'client_company_id' => $this->clientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Test case',
            'status' => 'active',
            'stage' => 'referral',
        ]);
    }

    public function test_super_admin_can_access_the_activity_feed(): void
    {
        $this->actingAs($this->superAdmin)->getJson('/api/admin/activity')->assertOk();
    }

    public function test_admin_can_access_the_activity_feed(): void
    {
        $this->actingAs($this->admin)->getJson('/api/admin/activity')->assertOk();
    }

    public function test_client_is_blocked_from_the_activity_feed(): void
    {
        $this->actingAs($this->client)->getJson('/api/admin/activity')->assertForbidden();
    }

    public function test_results_are_ordered_newest_first(): void
    {
        // created_at isn't mass-assignable, so set it explicitly after
        // create() to get real, distinct, ordered timestamps.
        ActivityLog::create(['action' => 'case.created', 'description' => 'oldest', 'user_id' => $this->admin->id])
            ->forceFill(['created_at' => now()->subDays(2)])->save();
        ActivityLog::create(['action' => 'case.updated', 'description' => 'middle', 'user_id' => $this->admin->id])
            ->forceFill(['created_at' => now()->subDay()])->save();
        ActivityLog::create(['action' => 'case.updated', 'description' => 'newest', 'user_id' => $this->admin->id])
            ->forceFill(['created_at' => now()])->save();

        $response = $this->actingAs($this->admin)->getJson('/api/admin/activity');

        $descriptions = collect($response->json('data'))->pluck('description')->all();
        $this->assertSame(['newest', 'middle', 'oldest'], $descriptions);
    }

    public function test_results_are_paginated(): void
    {
        foreach (range(1, 25) as $i) {
            ActivityLog::create(['action' => 'case.updated', 'description' => "entry {$i}", 'user_id' => $this->admin->id]);
        }

        $response = $this->actingAs($this->admin)->getJson('/api/admin/activity');

        $response->assertOk();
        $this->assertCount(20, $response->json('data'));
        $this->assertSame(1, $response->json('meta.current_page'));
        $this->assertSame(2, $response->json('meta.last_page'));
        $this->assertSame(25, $response->json('meta.total'));

        $second = $this->actingAs($this->admin)->getJson('/api/admin/activity?page=2');
        $this->assertCount(5, $second->json('data'));
    }

    public function test_a_case_linked_event_includes_a_safe_case_reference(): void
    {
        ActivityLog::create([
            'action' => 'case.updated',
            'description' => 'Updated the case',
            'user_id' => $this->admin->id,
            'case_id' => $this->case->id,
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/activity');

        $response->assertJsonPath('data.0.case.id', $this->case->id);
        $response->assertJsonPath('data.0.case.case_reference', 'ADJ-2026-9001');
    }

    public function test_a_case_less_event_is_supported_and_has_a_null_case(): void
    {
        ActivityLog::create([
            'action' => 'password.changed',
            'description' => "{$this->admin->name} changed their password",
            'user_id' => $this->admin->id,
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/activity');

        $response->assertOk();
        $response->assertJsonPath('data.0.case_id', null);
        $response->assertJsonPath('data.0.case', null);
    }

    public function test_actor_is_included_where_available(): void
    {
        ActivityLog::create(['action' => 'user.login', 'description' => 'logged in', 'user_id' => $this->admin->id]);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/activity');

        $response->assertJsonPath('data.0.user.name', $this->admin->name);
    }

    public function test_old_values_are_never_exposed(): void
    {
        ActivityLog::create([
            'action' => 'user.updated', 'description' => 'updated', 'user_id' => $this->admin->id,
            'old_values' => ['email' => 'secret-old@test.local'],
            'new_values' => ['email' => 'secret-new@test.local'],
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/activity');
        $body = $response->getContent();

        $this->assertArrayNotHasKey('old_values', $response->json('data.0'));
        $this->assertArrayNotHasKey('new_values', $response->json('data.0'));
        $this->assertStringNotContainsString('secret-old@test.local', $body);
        $this->assertStringNotContainsString('secret-new@test.local', $body);
    }

    public function test_new_values_are_never_exposed(): void
    {
        // Covered by the assertion above; kept as its own named test to match
        // the required checklist item explicitly.
        ActivityLog::create([
            'action' => 'user.updated', 'description' => 'updated', 'user_id' => $this->admin->id,
            'new_values' => ['role' => 'admin'],
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/activity');

        $this->assertArrayNotHasKey('new_values', $response->json('data.0'));
    }

    public function test_no_sensitive_payload_is_exposed_for_a_password_event(): void
    {
        // The event NAME/description mentioning "password" is expected and
        // fine (e.g. "changed their password") — what must never appear is
        // an actual credential value or hash.
        ActivityLog::create([
            'action' => 'password.changed',
            'description' => "{$this->client->name} changed their password",
            'user_id' => $this->client->id,
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/activity');
        $body = $response->getContent();

        $this->assertStringNotContainsString('$2y$', $body);
        $this->assertStringNotContainsString('password123', $body);
    }
}
