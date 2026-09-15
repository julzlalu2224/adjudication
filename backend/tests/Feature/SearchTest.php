<?php

namespace Tests\Feature;

use App\Models\AdjudicationCase;
use App\Models\CaseParty;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SearchTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    /**
     * @return array{admin:User,client:User,case:AdjudicationCase}
     */
    private function makeFixture(): array
    {
        $provider = Company::create(['name' => 'Adjudication Services', 'slug' => 'adj-services', 'type' => 'service_provider']);
        $clientCompany = Company::create(['name' => 'Northgate Construction Ltd', 'slug' => 'northgate', 'type' => 'client']);

        $admin = User::create([
            'name' => 'Test Admin', 'email' => 'admin@test.local', 'password' => bcrypt('password'),
            'company_id' => $provider->id,
        ]);
        $admin->assignRole('admin');

        $client = User::create([
            'name' => 'Test Client', 'email' => 'client@test.local', 'password' => bcrypt('password'),
            'company_id' => $clientCompany->id,
        ]);
        $client->assignRole('client');

        $case = AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-9001',
            'client_company_id' => $clientCompany->id,
            'managed_by_company_id' => $provider->id,
            'assigned_admin_id' => $admin->id,
            'title' => 'Riverside Apartments dispute',
            'description' => 'A dispute concerning extension of time at Riverside Apartments.',
            'status' => 'active',
            'stage' => 'reply',
        ]);

        CaseParty::create([
            'case_id' => $case->id,
            'role' => 'claimant',
            'name' => 'John Smith',
            'organisation' => 'Northgate Construction Ltd',
            'email' => 'john.smith@northgate.example',
        ]);

        return compact('admin', 'client', 'case');
    }

    public function test_search_requires_minimum_two_characters(): void
    {
        $fixture = $this->makeFixture();

        $response = $this->actingAs($fixture['admin'])->getJson('/api/search?q=R');

        $response->assertOk();
        $response->assertJsonCount(0, 'cases');
        $response->assertJsonCount(0, 'documents');
        $response->assertJsonCount(0, 'parties');
        $response->assertJsonCount(0, 'companies');
    }

    public function test_search_returns_grouped_case_results_case_insensitively_and_partially(): void
    {
        $fixture = $this->makeFixture();

        $response = $this->actingAs($fixture['admin'])->getJson('/api/search?q=riverside');

        $response->assertOk();
        $response->assertJsonStructure(['query', 'cases', 'documents', 'parties', 'companies']);
        $response->assertJsonCount(1, 'cases');
        $response->assertJsonPath('cases.0.id', $fixture['case']->id);
    }

    public function test_search_matches_party_by_organisation_name_or_email(): void
    {
        $fixture = $this->makeFixture();

        $response = $this->actingAs($fixture['admin'])->getJson('/api/search?q=John Smith');

        $response->assertOk();
        $response->assertJsonCount(1, 'parties');
        $response->assertJsonPath('parties.0.case_id', $fixture['case']->id);
    }

    public function test_staff_search_includes_companies_group(): void
    {
        $fixture = $this->makeFixture();

        $response = $this->actingAs($fixture['admin'])->getJson('/api/search?q=Northgate');

        $response->assertOk();
        $response->assertJsonCount(1, 'companies');
    }

    public function test_client_search_never_returns_companies_group(): void
    {
        $fixture = $this->makeFixture();

        $response = $this->actingAs($fixture['client'])->getJson('/api/search?q=Northgate');

        $response->assertOk();
        $response->assertJsonCount(0, 'companies');
    }

    public function test_client_search_is_scoped_to_own_company_cases(): void
    {
        $fixture = $this->makeFixture();

        $otherCompany = Company::create(['name' => 'Other Ltd', 'slug' => 'other-ltd', 'type' => 'client']);
        $otherClient = User::create([
            'name' => 'Other Client', 'email' => 'other@test.local', 'password' => bcrypt('password'),
            'company_id' => $otherCompany->id,
        ]);
        $otherClient->assignRole('client');

        $response = $this->actingAs($otherClient)->getJson('/api/search?q=riverside');

        $response->assertOk();
        $response->assertJsonCount(0, 'cases');
        $response->assertJsonCount(0, 'parties');
    }

    public function test_guest_cannot_search(): void
    {
        $this->getJson('/api/search?q=riverside')->assertUnauthorized();
    }
}
