<?php

namespace Tests\Feature;

use App\Models\AdjudicationCase;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CaseManagementTest extends TestCase
{
    use RefreshDatabase;

    private Company $provider;

    private Company $clientCompany;

    private Company $otherClientCompany;

    private User $superAdmin;

    private User $admin;

    private User $client;

    private User $otherClient;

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

        $this->otherClient = User::create([
            'name' => 'Other Client', 'email' => 'other@test.local', 'password' => bcrypt('password'),
            'company_id' => $this->otherClientCompany->id,
        ]);
        $this->otherClient->assignRole('client');
    }

    private function makeCase(Company $clientCompany, array $overrides = []): AdjudicationCase
    {
        return AdjudicationCase::create(array_merge([
            'case_reference' => 'ADJ-2026-'.random_int(1000, 999999),
            'client_company_id' => $clientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Riverside Apartments dispute',
            'status' => 'open',
        ], $overrides));
    }

    // ---------------------------------------------------------------
    // Admin CRUD
    // ---------------------------------------------------------------

    public function test_admin_can_list_cases(): void
    {
        $this->makeCase($this->clientCompany);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/cases');

        $response->assertOk();
        $this->assertCount(1, $response->json('data'));
    }

    public function test_admin_can_create_a_case_and_default_workflow_is_seeded(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/cases', [
            'client_company_id' => $this->clientCompany->id,
            'title' => 'New Dispute',
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.title', 'New Dispute');
        $response->assertJsonPath('data.status', 'open');
        $this->assertNotEmpty($response->json('data.case_reference'));

        $case = AdjudicationCase::first();
        $this->assertSame(14, $case->workflowItems()->count());
        $this->assertSame($this->provider->id, $case->managed_by_company_id);
        $this->assertSame($this->admin->id, $case->created_by);
    }

    public function test_admin_can_view_a_single_case_with_meta(): void
    {
        $case = $this->makeCase($this->clientCompany);

        $response = $this->actingAs($this->admin)->getJson("/api/admin/cases/{$case->id}");

        $response->assertOk();
        $response->assertJsonPath('data.id', $case->id);
        $response->assertJsonStructure(['data', 'meta' => ['health', 'priority', 'stats', 'next_actions', 'workflow_state', 'responsibility']]);
    }

    public function test_admin_can_update_a_case(): void
    {
        $case = $this->makeCase($this->clientCompany);

        $response = $this->actingAs($this->admin)->putJson("/api/admin/cases/{$case->id}", [
            'title' => 'Updated Title',
            'status' => 'active',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.title', 'Updated Title');
        $response->assertJsonPath('data.status', 'active');
        $this->assertDatabaseHas('cases', ['id' => $case->id, 'title' => 'Updated Title']);
    }

    public function test_admin_can_delete_a_case(): void
    {
        $case = $this->makeCase($this->clientCompany);

        $response = $this->actingAs($this->admin)->deleteJson("/api/admin/cases/{$case->id}");

        $response->assertOk();
        $this->assertSoftDeleted('cases', ['id' => $case->id]);
    }

    public function test_super_admin_can_manage_cases_too(): void
    {
        $case = $this->makeCase($this->clientCompany);

        $this->actingAs($this->superAdmin)->getJson("/api/admin/cases/{$case->id}")->assertOk();
        $this->actingAs($this->superAdmin)->putJson("/api/admin/cases/{$case->id}", ['title' => 'SA edit'])->assertOk();
        $this->actingAs($this->superAdmin)->deleteJson("/api/admin/cases/{$case->id}")->assertOk();
    }

    // ---------------------------------------------------------------
    // Validation
    // ---------------------------------------------------------------

    public function test_create_case_requires_title_and_a_valid_client_company(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/cases', []);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['title', 'client_company_id']);
    }

    // ---------------------------------------------------------------
    // Admin/staff-only authorization boundary
    // ---------------------------------------------------------------

    public function test_client_is_blocked_from_all_admin_case_endpoints(): void
    {
        $case = $this->makeCase($this->clientCompany);

        $this->actingAs($this->client)->getJson('/api/admin/cases')->assertForbidden();
        $this->actingAs($this->client)->postJson('/api/admin/cases', [
            'client_company_id' => $this->clientCompany->id, 'title' => 'x',
        ])->assertForbidden();
        $this->actingAs($this->client)->getJson("/api/admin/cases/{$case->id}")->assertForbidden();
        $this->actingAs($this->client)->putJson("/api/admin/cases/{$case->id}", ['title' => 'x'])->assertForbidden();
        $this->actingAs($this->client)->deleteJson("/api/admin/cases/{$case->id}")->assertForbidden();
    }

    // ---------------------------------------------------------------
    // Client portal: read-only, own-company-only
    // ---------------------------------------------------------------

    public function test_client_can_list_only_their_own_companys_cases(): void
    {
        $this->makeCase($this->clientCompany, ['title' => 'Mine']);
        $this->makeCase($this->otherClientCompany, ['title' => 'Not mine']);

        $response = $this->actingAs($this->client)->getJson('/api/portal/cases');

        $response->assertOk();
        $titles = collect($response->json('data'))->pluck('title')->all();
        $this->assertContains('Mine', $titles);
        $this->assertNotContains('Not mine', $titles);
    }

    public function test_client_can_view_their_own_companys_case(): void
    {
        $case = $this->makeCase($this->clientCompany);

        $response = $this->actingAs($this->client)->getJson("/api/portal/cases/{$case->id}");

        $response->assertOk();
        $response->assertJsonPath('data.id', $case->id);
    }

    public function test_client_cannot_view_another_companys_case_via_portal(): void
    {
        $foreignCase = $this->makeCase($this->otherClientCompany);

        $response = $this->actingAs($this->client)->getJson("/api/portal/cases/{$foreignCase->id}");

        $response->assertForbidden();
    }

    public function test_client_cannot_reach_admin_only_case_write_actions_via_any_route(): void
    {
        $case = $this->makeCase($this->clientCompany);

        // No portal routes exist for create/update/delete — confirm the admin
        // routes remain the only write path, and are still blocked for clients.
        $this->actingAs($this->client)->postJson('/api/admin/cases', [
            'client_company_id' => $this->clientCompany->id, 'title' => 'Client-attempted case',
        ])->assertForbidden();
        $this->assertDatabaseMissing('cases', ['title' => 'Client-attempted case']);

        $this->actingAs($this->client)->putJson("/api/admin/cases/{$case->id}", ['title' => 'Hacked'])->assertForbidden();
        $this->assertDatabaseMissing('cases', ['id' => $case->id, 'title' => 'Hacked']);
    }

    public function test_staff_can_view_any_case_regardless_of_client_company(): void
    {
        $case = $this->makeCase($this->otherClientCompany);

        $this->actingAs($this->admin)->getJson("/api/admin/cases/{$case->id}")->assertOk();
    }

    public function test_super_admin_bypasses_case_policy_for_portal_view_too(): void
    {
        // Super admins are staff (isStaff()), so the AdjudicationCasePolicy
        // view() check passes via the isStaff() branch even before the
        // super-admin before() bypass is consulted.
        $case = $this->makeCase($this->otherClientCompany);

        $this->actingAs($this->superAdmin)->getJson("/api/portal/cases/{$case->id}")->assertOk();
    }
}
