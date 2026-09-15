<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\AdjudicationCase;
use App\Models\CaseWorkflowItem;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Generic workflow-item coverage (creation, editing, checklist, completion
 * gating and force-complete). Pre-Adjudication's own assessment-driven
 * gating is covered separately in PreAdjudicationAssessmentTest — these
 * tests deliberately use other stage keys to exercise the generic path.
 */
class CaseWorkflowTest extends TestCase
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
            'case_reference' => 'ADJ-2026-6000',
            'client_company_id' => $this->clientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Riverside Apartments dispute',
            'status' => 'open',
            'stage' => 'notice_of_adjudication',
        ]);
    }

    // ---------------------------------------------------------------
    // Listing / creation
    // ---------------------------------------------------------------

    public function test_staff_can_list_workflow_items_for_a_case(): void
    {
        $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->getJson("/api/cases/{$this->case->id}/workflow");

        $response->assertOk();
        $this->assertCount(1, $response->json('data'));
    }

    public function test_staff_can_create_a_new_workflow_item(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/workflow", [
            'stage_key' => 'custom_review',
            'title' => 'Custom Review Stage',
            'status' => 'in_progress',
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.stage_key', 'custom_review');
        $response->assertJsonPath('data.title', 'Custom Review Stage');
        $this->assertContains('workflow.item_added', ActivityLog::pluck('action')->all());
    }

    public function test_creating_a_workflow_item_requires_stage_key_and_title(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/workflow", []);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['stage_key', 'title']);
    }

    public function test_new_workflow_item_defaults_to_next_sort_order(): void
    {
        $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice', 'status' => 'in_progress', 'sort_order' => 5,
        ]);

        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/workflow", [
            'stage_key' => 'custom_review',
            'title' => 'Custom Review Stage',
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.sort_order', 6);
    }

    public function test_only_staff_can_create_a_workflow_item(): void
    {
        $response = $this->actingAs($this->client)->postJson("/api/cases/{$this->case->id}/workflow", [
            'stage_key' => 'custom_review',
            'title' => 'Client Attempt',
        ]);

        $response->assertForbidden();
        $this->assertDatabaseMissing('case_workflow_items', ['title' => 'Client Attempt']);
    }

    public function test_client_from_another_company_cannot_even_list_workflow_items(): void
    {
        $response = $this->actingAs($this->otherClient)->getJson("/api/cases/{$this->case->id}/workflow");

        $response->assertForbidden();
    }

    public function test_client_of_the_case_can_view_but_not_create_workflow_items(): void
    {
        $this->actingAs($this->client)->getJson("/api/cases/{$this->case->id}/workflow")->assertOk();
        $this->actingAs($this->client)->postJson("/api/cases/{$this->case->id}/workflow", [
            'stage_key' => 'x', 'title' => 'x',
        ])->assertForbidden();
    }

    // ---------------------------------------------------------------
    // Ordinary field updates
    // ---------------------------------------------------------------

    public function test_staff_can_update_ordinary_fields_without_changing_status(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'notes' => 'Some progress notes.',
            'responsible_party' => 'Referring Party',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.notes', 'Some progress notes.');
        $response->assertJsonPath('data.status', 'in_progress');
        $this->assertContains('workflow.item_updated', ActivityLog::pluck('action')->all());
    }

    public function test_only_staff_can_update_a_workflow_item(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->client)->putJson("/api/case-workflow-items/{$item->id}", [
            'notes' => 'Client attempt.',
        ]);

        $response->assertForbidden();
    }

    public function test_client_from_another_company_cannot_update_a_workflow_item(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->otherClient)->putJson("/api/case-workflow-items/{$item->id}", [
            'notes' => 'Cross company attempt.',
        ]);

        $response->assertForbidden();
    }

    // ---------------------------------------------------------------
    // Checklist
    // ---------------------------------------------------------------

    public function test_staff_can_toggle_checklist_items(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->postJson("/api/case-workflow-items/{$item->id}/checklist", [
            'checklist' => ['notice_drafted' => true],
        ]);

        $response->assertOk();
        $checklist = collect($response->json('meta.state.checklist'))->keyBy('key');
        $this->assertTrue($checklist['notice_drafted']['done']);
        $this->assertSame('manual', $checklist['notice_drafted']['source']);
        $this->assertFalse($checklist['notice_served']['done']);
        $this->assertContains('workflow.checklist_updated', ActivityLog::pluck('action')->all());
    }

    public function test_unknown_checklist_keys_are_silently_ignored(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->postJson("/api/case-workflow-items/{$item->id}/checklist", [
            'checklist' => ['not_a_real_key' => true],
        ]);

        $response->assertOk();
        $this->assertArrayNotHasKey('not_a_real_key', $item->fresh()->metadata['checklist'] ?? []);
    }

    public function test_only_staff_can_update_the_checklist(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->client)->postJson("/api/case-workflow-items/{$item->id}/checklist", [
            'checklist' => ['notice_drafted' => true],
        ]);

        $response->assertForbidden();
    }

    // ---------------------------------------------------------------
    // Generic completion gating: checklist + required documents
    // ---------------------------------------------------------------

    public function test_a_stage_with_no_checklist_or_required_documents_completes_freely(): void
    {
        // 'custom_review' is not a defined stage key, so StageDefinitionService
        // returns empty checklist/required_documents — nothing blocks it.
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'custom_review', 'title' => 'Custom Review Stage', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.status', 'completed');
        $this->assertNotNull($item->fresh()->completed_at);
        $this->assertSame($this->admin->id, $item->fresh()->completed_by);
        $this->assertContains('case.stage_completed', ActivityLog::pluck('action')->all());
    }

    public function test_completion_is_blocked_while_checklist_items_are_incomplete(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonPath('message', 'This stage cannot be completed yet.');
        $this->assertContains(
            'Checklist item incomplete: Notice of Adjudication drafted',
            $response->json('blocked_reasons'),
        );
        $this->assertContains(
            'Missing required document: Notice of Adjudication',
            $response->json('blocked_reasons'),
        );
        $this->assertSame('in_progress', $item->fresh()->status);
    }

    public function test_completion_is_blocked_while_a_required_document_is_missing_even_if_checklist_is_done(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);
        $this->actingAs($this->admin)->postJson("/api/case-workflow-items/{$item->id}/checklist", [
            'checklist' => ['notice_drafted' => true, 'notice_served' => true],
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);

        $response->assertUnprocessable();
        $this->assertContains(
            'Missing required document: Notice of Adjudication',
            $response->json('blocked_reasons'),
        );
    }

    public function test_stage_completes_once_checklist_and_required_documents_are_satisfied(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);
        $this->actingAs($this->admin)->postJson("/api/case-workflow-items/{$item->id}/checklist", [
            'checklist' => ['notice_drafted' => true, 'notice_served' => true],
        ]);
        $this->case->documents()->create([
            'title' => 'Notice', 'category' => 'notice', 'document_type' => 'notice', 'visibility' => 'admin_only',
            'original_filename' => 'notice.pdf', 'stored_filename' => 'x.pdf', 'file_path' => 'cases/x/x.pdf',
            'upload_status' => 'uploaded',
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.status', 'completed');
    }

    // ---------------------------------------------------------------
    // Force-complete override
    // ---------------------------------------------------------------

    public function test_force_complete_requires_an_override_reason(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
            'force' => true,
        ]);

        $response->assertUnprocessable();
        $response->assertJsonPath('message', 'An override reason is required to force-complete this stage.');
        $this->assertSame('in_progress', $item->fresh()->status);
    }

    public function test_force_complete_with_a_reason_completes_the_stage_and_logs_the_override(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'notice_of_adjudication', 'title' => 'Notice of Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
            'force' => true,
            'override_reason' => 'Client confirmed verbally; formal record to follow.',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.status', 'completed');
        $this->assertContains('stage.override_completed', ActivityLog::pluck('action')->all());
    }

    // ---------------------------------------------------------------
    // Case stage advances on completion
    // ---------------------------------------------------------------

    public function test_completing_an_item_advances_the_case_to_the_next_incomplete_stage(): void
    {
        $first = $this->case->workflowItems()->create([
            'stage_key' => 'custom_review', 'title' => 'Custom Review Stage', 'status' => 'in_progress', 'sort_order' => 0,
        ]);
        $next = $this->case->workflowItems()->create([
            'stage_key' => 'custom_followup', 'title' => 'Custom Follow-up Stage', 'status' => 'not_started', 'sort_order' => 1,
        ]);

        $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$first->id}", [
            'status' => 'completed',
        ])->assertOk();

        $this->assertSame('in_progress', $next->fresh()->status);
        $this->assertSame('custom_followup', $this->case->fresh()->stage);
    }

    public function test_completing_the_final_item_closes_the_case(): void
    {
        $only = $this->case->workflowItems()->create([
            'stage_key' => 'custom_review', 'title' => 'Only Stage', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$only->id}", [
            'status' => 'completed',
        ])->assertOk();

        $this->case->refresh();
        $this->assertSame('closed', $this->case->stage);
        $this->assertSame('closed', $this->case->status);
    }

    public function test_not_applicable_items_are_skipped_when_advancing_the_case_stage(): void
    {
        $first = $this->case->workflowItems()->create([
            'stage_key' => 'custom_review', 'title' => 'Custom Review Stage', 'status' => 'in_progress', 'sort_order' => 0,
        ]);
        $skipped = $this->case->workflowItems()->create([
            'stage_key' => 'custom_skip', 'title' => 'Skipped Stage', 'status' => 'not_applicable', 'sort_order' => 1,
        ]);
        $final = $this->case->workflowItems()->create([
            'stage_key' => 'custom_final', 'title' => 'Final Stage', 'status' => 'not_started', 'sort_order' => 2,
        ]);

        $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$first->id}", [
            'status' => 'completed',
        ])->assertOk();

        $this->assertSame('not_applicable', $skipped->fresh()->status);
        $this->assertSame('in_progress', $final->fresh()->status);
        $this->assertSame('custom_final', $this->case->fresh()->stage);
    }
}
