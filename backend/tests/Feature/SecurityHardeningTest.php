<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

/**
 * Regression tests for the Phase 4C-i low-risk fixes: validation must reject
 * a case pointed at a non-client company, a case assigned to a non-staff
 * user, and a document upload of a disallowed file type.
 */
class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Company $provider;

    private Company $clientCompany;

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
    }

    public function test_case_cannot_be_attached_to_a_service_provider_company(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/cases', [
            'client_company_id' => $this->provider->id, // wrong type — not a client company
            'title' => 'Test Case',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['client_company_id']);
    }

    public function test_case_cannot_be_assigned_to_a_non_staff_user(): void
    {
        $client = User::create([
            'name' => 'Client User', 'email' => 'client@test.local', 'password' => bcrypt('password'),
            'company_id' => $this->clientCompany->id,
        ]);
        $client->assignRole('client');

        $response = $this->actingAs($this->admin)->postJson('/api/admin/cases', [
            'client_company_id' => $this->clientCompany->id,
            'assigned_admin_id' => $client->id,
            'title' => 'Test Case',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['assigned_admin_id']);
    }

    public function test_document_upload_rejects_disallowed_file_type(): void
    {
        $case = \App\Models\AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-9999',
            'client_company_id' => $this->clientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Test Case',
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$case->id}/documents", [
            'file' => UploadedFile::fake()->create('malicious.exe', 10, 'application/octet-stream'),
            'title' => 'Bad file',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['file']);
    }
}
