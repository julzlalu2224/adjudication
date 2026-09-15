<?php

namespace Tests\Feature;

use App\Models\AdjudicationCase;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Batch 1 wires the EXISTING ClientController::update endpoint into a real
 * UI (no backend change there), and — per the targeted safety correction —
 * changes ClientController::destroy() to explicitly refuse rather than
 * soft-delete: a soft delete left cases/users referencing an invisible
 * company while the client's own login/portal scoping kept working off the
 * raw company_id column regardless (see the now-superseded test this file
 * used to carry, which proved exactly that inconsistency). Deletion is not
 * supported; there is no cascade, archive, or new schema here — just a safe,
 * explicit refusal.
 */
class ClientManagementTest extends TestCase
{
    use RefreshDatabase;

    private Company $provider;

    private Company $clientCompany;

    private User $admin;

    private User $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->provider = Company::create(['name' => 'Adjudication Services', 'slug' => 'adj-services', 'type' => 'service_provider']);
        $this->clientCompany = Company::create(['name' => 'Northgate Construction Ltd', 'slug' => 'northgate', 'type' => 'client']);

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

    // --- 18. update client/company ---
    public function test_admin_can_update_client_company_details(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/admin/clients/{$this->clientCompany->id}", [
            'name' => 'Northgate Construction (Renamed) Ltd',
            'contact_email' => 'new-office@northgate.example',
            'city' => 'Manchester',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.name', 'Northgate Construction (Renamed) Ltd');
        $response->assertJsonPath('data.contact_email', 'new-office@northgate.example');
        $response->assertJsonPath('data.city', 'Manchester');
    }

    // --- 19. unauthorized update blocked ---
    public function test_client_user_cannot_update_any_company(): void
    {
        $response = $this->actingAs($this->client)->putJson("/api/admin/clients/{$this->clientCompany->id}", [
            'name' => 'Hijacked Name',
        ]);

        $response->assertForbidden();
        $this->assertDatabaseMissing('companies', ['id' => $this->clientCompany->id, 'name' => 'Hijacked Name']);
    }

    // --- 20. invalid data rejected ---
    public function test_update_rejects_invalid_email(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/admin/clients/{$this->clientCompany->id}", [
            'contact_email' => 'not-an-email',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['contact_email']);
    }

    // --- 21. destroy is safely refused (client/company deletion not supported) ---
    public function test_destroy_is_safely_refused_and_leaves_everything_intact(): void
    {
        $case = AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-8800',
            'client_company_id' => $this->clientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Still-open case',
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->admin)->deleteJson("/api/admin/clients/{$this->clientCompany->id}");

        // Explicit business-rule rejection, not a soft delete.
        $response->assertUnprocessable();
        $response->assertJsonPath('message', 'Client deletion is not currently supported.');
        $response->assertJsonValidationErrors(['client']);

        // The company itself is untouched — present and not soft-deleted.
        $this->assertDatabaseHas('companies', ['id' => $this->clientCompany->id]);
        $this->clientCompany->refresh();
        $this->assertNull($this->clientCompany->deleted_at);

        // The client user's company relation remains valid and resolvable.
        $this->client->refresh();
        $this->assertEquals($this->clientCompany->id, $this->client->company_id);
        $this->assertNotNull($this->client->company);
        $this->assertEquals($this->clientCompany->id, $this->client->company->id);

        // The client can still reach the expected portal state normally.
        $login = $this->postJson('/api/auth/login', ['email' => 'client@test.local', 'password' => 'password']);
        $login->assertOk();

        // The case's clientCompany relation remains valid (not null).
        $case->refresh();
        $this->assertNotNull($case->clientCompany);
        $this->assertEquals($this->clientCompany->id, $case->clientCompany->id);
    }

    public function test_destroy_is_blocked_for_non_staff(): void
    {
        $response = $this->actingAs($this->client)->deleteJson("/api/admin/clients/{$this->clientCompany->id}");

        $response->assertForbidden();
        $this->assertDatabaseHas('companies', ['id' => $this->clientCompany->id]);
    }

    // --- 22. cross-company/tenant isolation ---
    public function test_admin_updating_one_company_does_not_affect_another(): void
    {
        $otherCompany = Company::create(['name' => 'Other Co', 'slug' => 'other-co', 'type' => 'client']);

        $this->actingAs($this->admin)->putJson("/api/admin/clients/{$this->clientCompany->id}", [
            'city' => 'Leeds',
        ])->assertOk();

        $this->assertDatabaseHas('companies', ['id' => $this->clientCompany->id, 'city' => 'Leeds']);
        $this->assertDatabaseMissing('companies', ['id' => $otherCompany->id, 'city' => 'Leeds']);
    }

    // --- pagination (Batch 5 / final-audit Blocker #2) ---
    public function test_client_list_is_paginated_and_page_two_is_reachable(): void
    {
        // clientCompany already exists (1) — create 24 more so there are 25
        // client companies in total: page 1 (20) + page 2 (5).
        for ($i = 1; $i <= 24; $i++) {
            Company::create(['name' => "Extra Client {$i}", 'slug' => "extra-client-{$i}", 'type' => 'client']);
        }

        $first = $this->actingAs($this->admin)->getJson('/api/admin/clients');
        $first->assertOk();
        $this->assertCount(20, $first->json('data'));
        $this->assertSame(1, $first->json('meta.current_page'));
        $this->assertSame(2, $first->json('meta.last_page'));
        $this->assertSame(25, $first->json('meta.total'));

        $second = $this->actingAs($this->admin)->getJson('/api/admin/clients?page=2');
        $second->assertOk();
        $this->assertCount(5, $second->json('data'));
        $this->assertSame(2, $second->json('meta.current_page'));

        // No overlap between the two pages.
        $firstIds = collect($first->json('data'))->pluck('id');
        $secondIds = collect($second->json('data'))->pluck('id');
        $this->assertEmpty($firstIds->intersect($secondIds));
    }

    public function test_client_search_finds_a_company_beyond_the_first_page(): void
    {
        for ($i = 1; $i <= 24; $i++) {
            Company::create(['name' => "Extra Client {$i}", 'slug' => "extra-client-{$i}", 'type' => 'client']);
        }
        // Alphabetically/creation-order last — would only be on page 2 of an
        // unfiltered list, proving search is applied server-side (over the
        // whole dataset) rather than as a client-side filter over page 1.
        Company::create(['name' => 'Zylo Construction Group', 'slug' => 'zylo-group', 'type' => 'client']);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/clients?search=Zylo');

        $response->assertOk();
        $this->assertSame(1, $response->json('meta.total'));
        $this->assertSame('Zylo Construction Group', $response->json('data.0.name'));
    }
}
