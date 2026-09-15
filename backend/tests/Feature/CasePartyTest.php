<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\AdjudicationCase;
use App\Models\CaseParty;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CasePartyTest extends TestCase
{
    use RefreshDatabase;

    private Company $provider;

    private Company $clientCompany;

    private Company $otherClientCompany;

    private User $admin;

    private User $client;

    private User $otherClient;

    private AdjudicationCase $case;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->provider = Company::create(['name' => 'Adjudication Services', 'slug' => 'adj-services', 'type' => 'service_provider']);
        $this->clientCompany = Company::create(['name' => 'Northgate Construction Ltd', 'slug' => 'northgate', 'type' => 'client']);
        $this->otherClientCompany = Company::create(['name' => 'Other Co Ltd', 'slug' => 'other-co', 'type' => 'client']);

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

        $this->case = AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-8000',
            'client_company_id' => $this->clientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Riverside Apartments dispute',
            'status' => 'open',
        ]);
    }

    // --- staff can create ---
    public function test_staff_can_add_a_party_to_a_case(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/parties", [
            'role' => 'claimant',
            'name' => 'ACME Builders Ltd',
            'organisation' => 'ACME Builders Ltd',
            'email' => 'contact@acme.test',
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.role', 'claimant');
        $response->assertJsonPath('data.name', 'ACME Builders Ltd');
        $response->assertJsonPath('data.case_id', $this->case->id);
        $this->assertDatabaseHas('case_parties', ['case_id' => $this->case->id, 'name' => 'ACME Builders Ltd']);
        $this->assertContains('party.added', ActivityLog::pluck('action')->all());
    }

    public function test_creating_a_party_requires_role_and_name(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/parties", []);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['role', 'name']);
    }

    public function test_party_role_must_be_a_known_value(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/parties", [
            'role' => 'not_a_real_role',
            'name' => 'Someone',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['role']);
    }

    // --- staff can update ---
    public function test_staff_can_update_a_party(): void
    {
        $party = $this->case->parties()->create(['role' => 'respondent', 'name' => 'Old Name']);

        $response = $this->actingAs($this->admin)->putJson("/api/parties/{$party->id}", [
            'name' => 'New Name',
            'phone' => '0123456789',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.name', 'New Name');
        $response->assertJsonPath('data.phone', '0123456789');
        $this->assertContains('party.updated', ActivityLog::pluck('action')->all());
    }

    // --- staff can delete ---
    public function test_staff_can_delete_a_party(): void
    {
        $party = $this->case->parties()->create(['role' => 'respondent', 'name' => 'To Delete']);

        $response = $this->actingAs($this->admin)->deleteJson("/api/parties/{$party->id}");

        $response->assertOk();
        $this->assertSoftDeleted('case_parties', ['id' => $party->id]);
        $this->assertContains('party.removed', ActivityLog::pluck('action')->all());
    }

    // --- client (any company) cannot manage parties: policy reuses the
    // AdjudicationCase "update" ability, which is staff-only. ---
    public function test_client_cannot_add_update_or_delete_a_party_on_their_own_case(): void
    {
        $party = $this->case->parties()->create(['role' => 'respondent', 'name' => 'Existing']);

        $this->actingAs($this->client)->postJson("/api/cases/{$this->case->id}/parties", [
            'role' => 'claimant', 'name' => 'Client Attempt',
        ])->assertForbidden();

        $this->actingAs($this->client)->putJson("/api/parties/{$party->id}", ['name' => 'Hacked'])->assertForbidden();
        $this->actingAs($this->client)->deleteJson("/api/parties/{$party->id}")->assertForbidden();

        $this->assertDatabaseMissing('case_parties', ['name' => 'Client Attempt']);
        $this->assertDatabaseHas('case_parties', ['id' => $party->id, 'name' => 'Existing']);
    }

    // --- cross-company authorization: another company's client is blocked too ---
    public function test_client_from_another_company_cannot_manage_parties_on_a_case_that_is_not_theirs(): void
    {
        $party = $this->case->parties()->create(['role' => 'respondent', 'name' => 'Existing']);

        $this->actingAs($this->otherClient)->postJson("/api/cases/{$this->case->id}/parties", [
            'role' => 'claimant', 'name' => 'Cross Company Attempt',
        ])->assertForbidden();

        $this->actingAs($this->otherClient)->putJson("/api/parties/{$party->id}", ['name' => 'Hacked'])->assertForbidden();
        $this->actingAs($this->otherClient)->deleteJson("/api/parties/{$party->id}")->assertForbidden();
    }

    // --- staff can manage parties on ANY case (not scoped by company) ---
    public function test_staff_can_manage_parties_on_any_clients_case(): void
    {
        $otherCase = AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-8001',
            'client_company_id' => $this->otherClientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Other case',
            'status' => 'open',
        ]);

        $this->actingAs($this->admin)->postJson("/api/cases/{$otherCase->id}/parties", [
            'role' => 'claimant', 'name' => 'Staff Managed Party',
        ])->assertCreated();
    }

    public function test_case_party_resource_shape(): void
    {
        $party = $this->case->parties()->create([
            'role' => 'claimant', 'name' => 'Shaped Party', 'organisation' => 'Org', 'email' => 'a@b.test',
            'phone' => '000', 'address' => 'Somewhere', 'notes' => 'note',
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/parties/{$party->id}", ['name' => 'Shaped Party']);

        $response->assertJson([
            'data' => [
                'id' => $party->id,
                'case_id' => $this->case->id,
                'role' => 'claimant',
                'name' => 'Shaped Party',
                'organisation' => 'Org',
                'email' => 'a@b.test',
                'phone' => '000',
                'address' => 'Somewhere',
                'notes' => 'note',
            ],
        ]);
    }
}
