<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\AdjudicationCase;
use App\Models\CaseDocument;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CaseDocumentTest extends TestCase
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
        Storage::fake('local');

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
            'case_reference' => 'ADJ-2026-7000',
            'client_company_id' => $this->clientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Riverside Apartments dispute',
            'status' => 'open',
        ]);
    }

    private function makeDocument(array $overrides = []): CaseDocument
    {
        return $this->case->documents()->create(array_merge([
            'title' => 'A Document',
            'category' => 'general',
            'document_type' => 'general',
            'visibility' => 'admin_only',
            'original_filename' => 'doc.pdf',
            'stored_filename' => 'x.pdf',
            'file_path' => 'cases/x/x.pdf',
            'upload_status' => 'uploaded',
        ], $overrides));
    }

    // ---------------------------------------------------------------
    // Upload
    // ---------------------------------------------------------------

    public function test_staff_can_upload_a_document_as_admin_only_by_default(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/documents", [
            'file' => UploadedFile::fake()->create('contract.pdf', 100, 'application/pdf'),
            'title' => 'Contract',
            'category' => 'general',
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.title', 'Contract');
        $response->assertJsonPath('data.visibility', 'admin_only');
        $this->assertContains('document.uploaded', ActivityLog::pluck('action')->all());

        $document = CaseDocument::first();
        Storage::disk('local')->assertExists($document->getRawOriginal('file_path'));
    }

    public function test_staff_can_upload_a_document_with_explicit_client_visible_visibility(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/documents", [
            'file' => UploadedFile::fake()->create('notice.pdf', 10, 'application/pdf'),
            'title' => 'Notice',
            'category' => 'notice',
            'visibility' => 'client_visible',
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.visibility', 'client_visible');
    }

    public function test_client_upload_is_always_forced_to_shared_visibility_regardless_of_request(): void
    {
        $response = $this->actingAs($this->client)->postJson("/api/cases/{$this->case->id}/documents", [
            'file' => UploadedFile::fake()->create('evidence.pdf', 10, 'application/pdf'),
            'title' => 'My Evidence',
            'category' => 'evidence',
            'visibility' => 'admin_only', // attempt to smuggle in a hidden visibility
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.visibility', 'shared');
        $this->assertDatabaseHas('case_documents', ['title' => 'My Evidence', 'visibility' => 'shared']);
    }

    public function test_client_cannot_upload_into_a_disallowed_category(): void
    {
        $response = $this->actingAs($this->client)->postJson("/api/cases/{$this->case->id}/documents", [
            'file' => UploadedFile::fake()->create('secret.pdf', 10, 'application/pdf'),
            'title' => 'Sneaky',
            'category' => 'decision', // staff-only category
        ]);

        $response->assertForbidden();
        $this->assertDatabaseMissing('case_documents', ['title' => 'Sneaky']);
    }

    public function test_client_can_upload_into_an_allowed_category(): void
    {
        $response = $this->actingAs($this->client)->postJson("/api/cases/{$this->case->id}/documents", [
            'file' => UploadedFile::fake()->create('response.pdf', 10, 'application/pdf'),
            'title' => 'My Response',
            'category' => 'response',
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.visibility', 'shared');
    }

    public function test_client_cannot_upload_to_a_case_belonging_to_another_company(): void
    {
        $foreignCase = AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-7001',
            'client_company_id' => $this->otherClientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Other case',
            'status' => 'open',
        ]);

        $response = $this->actingAs($this->client)->postJson("/api/cases/{$foreignCase->id}/documents", [
            'file' => UploadedFile::fake()->create('x.pdf', 10, 'application/pdf'),
            'title' => 'Cross company upload',
            'category' => 'general',
        ]);

        $response->assertForbidden();
    }

    // ---------------------------------------------------------------
    // Listing / visibility rules
    // ---------------------------------------------------------------

    public function test_staff_see_all_documents_regardless_of_visibility(): void
    {
        $this->makeDocument(['title' => 'Admin Only', 'visibility' => 'admin_only']);
        $this->makeDocument(['title' => 'Client Visible', 'visibility' => 'client_visible']);
        $this->makeDocument(['title' => 'Shared', 'visibility' => 'shared']);

        $response = $this->actingAs($this->admin)->getJson("/api/cases/{$this->case->id}/documents");

        $response->assertOk();
        $this->assertCount(3, $response->json('data'));
    }

    public function test_client_only_sees_client_visible_and_shared_documents(): void
    {
        $this->makeDocument(['title' => 'Admin Only', 'visibility' => 'admin_only']);
        $this->makeDocument(['title' => 'Client Visible', 'visibility' => 'client_visible']);
        $this->makeDocument(['title' => 'Shared', 'visibility' => 'shared']);

        $response = $this->actingAs($this->client)->getJson("/api/cases/{$this->case->id}/documents");

        $response->assertOk();
        $titles = collect($response->json('data'))->pluck('title')->all();
        $this->assertContains('Client Visible', $titles);
        $this->assertContains('Shared', $titles);
        $this->assertNotContains('Admin Only', $titles);
    }

    public function test_client_from_another_company_cannot_list_documents_at_all(): void
    {
        $this->makeDocument(['title' => 'Shared', 'visibility' => 'shared']);

        $response = $this->actingAs($this->otherClient)->getJson("/api/cases/{$this->case->id}/documents");

        $response->assertForbidden();
    }

    // ---------------------------------------------------------------
    // Download
    // ---------------------------------------------------------------

    public function test_staff_can_download_any_document(): void
    {
        $file = UploadedFile::fake()->create('dl.pdf', 10, 'application/pdf');
        $path = $file->storeAs("cases/{$this->case->id}", 'dl.pdf', 'local');
        $document = $this->makeDocument(['title' => 'DL', 'visibility' => 'admin_only', 'file_path' => $path, 'original_filename' => 'dl.pdf']);

        $response = $this->actingAs($this->admin)->getJson("/api/documents/{$document->id}/download");

        $response->assertOk();
    }

    public function test_client_can_download_a_shared_document_on_their_own_case(): void
    {
        $file = UploadedFile::fake()->create('dl.pdf', 10, 'application/pdf');
        $path = $file->storeAs("cases/{$this->case->id}", 'dl.pdf', 'local');
        $document = $this->makeDocument(['title' => 'DL', 'visibility' => 'shared', 'file_path' => $path, 'original_filename' => 'dl.pdf']);

        $response = $this->actingAs($this->client)->getJson("/api/documents/{$document->id}/download");

        $response->assertOk();
    }

    public function test_client_cannot_download_an_admin_only_document_on_their_own_case(): void
    {
        $document = $this->makeDocument(['title' => 'Hidden', 'visibility' => 'admin_only']);

        $response = $this->actingAs($this->client)->getJson("/api/documents/{$document->id}/download");

        $response->assertForbidden();
    }

    public function test_client_cannot_download_a_shared_document_belonging_to_another_company(): void
    {
        $foreignCase = AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-7002',
            'client_company_id' => $this->otherClientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Other case',
            'status' => 'open',
        ]);
        $document = $foreignCase->documents()->create([
            'title' => 'Shared Elsewhere', 'category' => 'general', 'document_type' => 'general',
            'visibility' => 'shared', 'original_filename' => 'x.pdf', 'stored_filename' => 'x.pdf',
            'file_path' => 'cases/x/x.pdf', 'upload_status' => 'uploaded',
        ]);

        $response = $this->actingAs($this->client)->getJson("/api/documents/{$document->id}/download");

        $response->assertForbidden();
    }

    // ---------------------------------------------------------------
    // Delete
    // ---------------------------------------------------------------

    public function test_staff_can_delete_any_document(): void
    {
        $document = $this->makeDocument(['title' => 'To Delete']);

        $response = $this->actingAs($this->admin)->deleteJson("/api/documents/{$document->id}");

        $response->assertOk();
        $this->assertSoftDeleted('case_documents', ['id' => $document->id]);
        $this->assertContains('document.deleted', ActivityLog::pluck('action')->all());
    }

    public function test_client_can_delete_their_own_uploaded_document_if_its_stage_is_not_completed(): void
    {
        $document = $this->makeDocument([
            'title' => 'Mine', 'visibility' => 'shared', 'uploaded_by' => $this->client->id,
        ]);

        $response = $this->actingAs($this->client)->deleteJson("/api/documents/{$document->id}");

        $response->assertOk();
        $this->assertSoftDeleted('case_documents', ['id' => $document->id]);
    }

    public function test_client_cannot_delete_a_document_uploaded_by_someone_else(): void
    {
        $document = $this->makeDocument([
            'title' => 'Staff Uploaded', 'visibility' => 'shared', 'uploaded_by' => $this->admin->id,
        ]);

        $response = $this->actingAs($this->client)->deleteJson("/api/documents/{$document->id}");

        $response->assertForbidden();
        $this->assertDatabaseHas('case_documents', ['id' => $document->id, 'deleted_at' => null]);
    }

    public function test_client_cannot_delete_their_own_document_once_its_workflow_stage_is_completed(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'response', 'title' => 'Response', 'status' => 'completed', 'sort_order' => 0,
        ]);
        $document = $this->makeDocument([
            'title' => 'Mine', 'visibility' => 'shared', 'uploaded_by' => $this->client->id,
            'workflow_item_id' => $item->id,
        ]);

        $response = $this->actingAs($this->client)->deleteJson("/api/documents/{$document->id}");

        $response->assertForbidden();
    }

    public function test_client_from_another_company_cannot_delete_a_document_on_a_case_they_do_not_own(): void
    {
        $document = $this->makeDocument([
            'title' => 'Not Yours', 'visibility' => 'shared', 'uploaded_by' => $this->client->id,
        ]);

        $response = $this->actingAs($this->otherClient)->deleteJson("/api/documents/{$document->id}");

        $response->assertForbidden();
    }
}
