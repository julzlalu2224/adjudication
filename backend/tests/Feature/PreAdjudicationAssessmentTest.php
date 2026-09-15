<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\AdjudicationCase;
use App\Models\CaseDocument;
use App\Models\CaseParty;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PreAdjudicationAssessmentTest extends TestCase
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
            'case_reference' => 'ADJ-2026-9500',
            'client_company_id' => $this->clientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'assigned_admin_id' => $this->admin->id,
            'title' => 'Riverside Apartments dispute',
            'status' => 'open',
            'stage' => 'pre_adjudication',
        ]);
    }

    // --- 1. staff can create/update an assessment ---
    public function test_staff_can_create_and_update_an_assessment(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'contract_review_status' => 'reviewed',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.dispute_classification', 'commercial_construction');
        $response->assertJsonPath('data.contract_review_status', 'reviewed');
        $this->assertDatabaseHas('case_adjudication_assessments', [
            'case_id' => $this->case->id,
            'dispute_classification' => 'commercial_construction',
        ]);
    }

    // --- 2. client cannot edit assessment ---
    public function test_client_cannot_update_assessment(): void
    {
        $response = $this->actingAs($this->client)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'homeowner_residential',
        ]);

        $response->assertForbidden();
        $this->assertDatabaseMissing('case_adjudication_assessments', [
            'case_id' => $this->case->id,
            'dispute_classification' => 'homeowner_residential',
        ]);
    }

    // --- 3. client cannot confirm assessment ---
    public function test_client_cannot_confirm_assessment(): void
    {
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'contractual_adjudication_provision',
            'assessment_status' => 'ready_to_proceed',
        ]);

        $response = $this->actingAs($this->client)->postJson("/api/cases/{$this->case->id}/assessment/confirm");

        $response->assertForbidden();
    }

    // --- 4. cross-company/cross-case access is blocked ---
    public function test_client_from_another_company_cannot_view_assessment(): void
    {
        $response = $this->actingAs($this->otherClient)->getJson("/api/cases/{$this->case->id}/assessment");

        $response->assertForbidden();
    }

    // --- 5 & 6 & 7. classification saves correctly for each value ---
    public function test_homeowner_classification_saves_correctly(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'homeowner_residential',
            'is_dwelling' => true,
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.dispute_classification', 'homeowner_residential');
    }

    public function test_commercial_classification_saves_correctly(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'is_commercial_party' => true,
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.dispute_classification', 'commercial_construction');
    }

    public function test_unsure_classification_is_supported(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'unsure_requires_review',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.dispute_classification', 'unsure_requires_review');
    }

    // --- 8. clause-present / absent / unclear states work ---
    public function test_adjudication_clause_states_are_supported(): void
    {
        foreach (['present', 'absent', 'unclear', 'not_reviewed'] as $status) {
            $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
                'adjudication_clause_status' => $status,
            ]);
            $response->assertOk();
            $response->assertJsonPath('data.adjudication_clause_status', $status);
        }
    }

    // --- 9. separate-agreement states work ---
    public function test_separate_agreement_states_are_supported(): void
    {
        foreach (['yes', 'no', 'unknown'] as $status) {
            $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
                'separate_agreement_status' => $status,
            ]);
            $response->assertOk();
            $response->assertJsonPath('data.separate_agreement_status', $status);
        }
    }

    // --- 10. partial/incomplete assessment can be saved ---
    public function test_partial_assessment_can_be_saved_without_all_fields(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'unsure_requires_review',
            'classification_notes' => 'Awaiting confirmation the property is occupied by the employer.',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.assessment_status', 'not_started');
    }

    // --- 11 & 12. staff can confirm; reviewer/timestamp recorded ---
    public function test_staff_can_confirm_assessment_and_reviewer_timestamp_is_recorded(): void
    {
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'contractual_adjudication_provision',
            'assessment_status' => 'ready_to_proceed',
        ]);

        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");

        $response->assertOk();
        $response->assertJsonPath('data.is_confirmed', true);

        $this->assertDatabaseHas('case_adjudication_assessments', [
            'case_id' => $this->case->id,
            'reviewed_by_user_id' => $this->admin->id,
        ]);
        $assessment = $this->case->assessment()->first();
        $this->assertNotNull($assessment->reviewed_at);
    }

    public function test_confirm_requires_classification_and_basis_first(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['dispute_classification']);
    }

    // --- 13. Pre-Adjudication completion gate works ---
    public function test_pre_adjudication_stage_reports_blocked_until_assessment_confirmed(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'pre_adjudication', 'title' => 'Pre-Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->getJson("/api/admin/cases/{$this->case->id}");
        $response->assertOk();
        $state = $response->json('meta.workflow_state.'.$item->id);
        $this->assertFalse($state['can_complete']);
        $this->assertContains(
            'Checklist item incomplete: Pre-adjudication assessment confirmed by staff',
            $state['blocked_reasons'],
        );
    }

    // --- 14. missing required confirmation blocks normal completion ---
    public function test_completing_pre_adjudication_item_is_blocked_without_confirmed_assessment(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'pre_adjudication', 'title' => 'Pre-Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonPath('message', 'This stage cannot be completed yet.');
    }

    // --- 15. existing authorised force-complete path still works if intended ---
    public function test_force_complete_still_works_with_a_reason_when_assessment_unconfirmed(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'pre_adjudication', 'title' => 'Pre-Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
            'force' => true,
            'override_reason' => 'Client confirmed verbally; formal record to follow.',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.status', 'completed');
    }

    public function test_pre_adjudication_completes_once_assessment_is_confirmed(): void
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'pre_adjudication', 'title' => 'Pre-Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);

        // Satisfy the pre-existing manual stage checklist too — the
        // assessment is an ADDITIONAL gate, not a replacement for it.
        $this->actingAs($this->admin)->postJson("/api/case-workflow-items/{$item->id}/checklist", [
            'checklist' => ['contract_reviewed' => true, 'dispute_crystallised' => true],
        ]);

        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'contractual_adjudication_provision',
            'assessment_status' => 'ready_to_proceed',
        ]);
        $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.status', 'completed');
    }

    // --- 16. activity events are generated appropriately ---
    public function test_activity_events_are_logged_for_updates_and_confirmation(): void
    {
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'contractual_adjudication_provision',
            'assessment_status' => 'ready_to_proceed',
        ]);
        $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");

        $actions = ActivityLog::where('case_id', $this->case->id)->pluck('action')->all();

        $this->assertContains('assessment.updated', $actions);
        $this->assertContains('assessment.classification_changed', $actions);
        $this->assertContains('assessment.confirmed', $actions);
    }

    public function test_reopen_clears_confirmation_and_logs_activity(): void
    {
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'contractual_adjudication_provision',
            'assessment_status' => 'ready_to_proceed',
        ]);
        $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");

        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/reopen");

        $response->assertOk();
        $response->assertJsonPath('data.is_confirmed', false);
        $this->assertContains(
            'assessment.reopened',
            ActivityLog::where('case_id', $this->case->id)->pluck('action')->all(),
        );
    }

    public function test_editing_a_confirmed_assessment_requires_reopening_first(): void
    {
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'contractual_adjudication_provision',
            'assessment_status' => 'ready_to_proceed',
        ]);
        $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");

        $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'classification_notes' => 'Trying to edit after confirmation.',
        ]);

        $response->assertUnprocessable();
    }

    // --- 17 & 18. assessment cannot reference another tenant's document/party ---
    public function test_contract_document_must_belong_to_the_same_case(): void
    {
        $otherCase = AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-9501',
            'client_company_id' => $this->otherClientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Other case',
            'status' => 'open',
        ]);
        $foreignDocument = CaseDocument::create([
            'case_id' => $otherCase->id,
            'title' => 'Foreign contract',
            'category' => 'general',
            'document_type' => 'general',
            'visibility' => 'admin_only',
            'original_filename' => 'contract.pdf',
            'stored_filename' => 'x.pdf',
            'file_path' => 'cases/x/x.pdf',
            'upload_status' => 'uploaded',
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'contract_document_id' => $foreignDocument->id,
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['contract_document_id']);
    }

    public function test_separate_agreement_party_must_belong_to_the_same_case(): void
    {
        $otherCase = AdjudicationCase::create([
            'case_reference' => 'ADJ-2026-9502',
            'client_company_id' => $this->otherClientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Other case',
            'status' => 'open',
        ]);
        $foreignParty = CaseParty::create([
            'case_id' => $otherCase->id, 'role' => 'claimant', 'name' => 'Foreign Party',
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'separate_agreement_party_ids' => [$foreignParty->id],
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['separate_agreement_party_ids.0']);
    }

    public function test_valid_own_case_party_id_is_accepted(): void
    {
        $party = CaseParty::create([
            'case_id' => $this->case->id, 'role' => 'claimant', 'name' => 'Own Party',
        ]);

        $response = $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'separate_agreement_party_ids' => [$party->id],
        ]);

        $response->assertOk();
    }

    // Client-facing view: limited fields only, no internal reasoning.
    public function test_client_view_of_assessment_excludes_internal_fields(): void
    {
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'homeowner_residential',
            'clause_summary' => 'Sensitive internal legal reasoning.',
            'internal_notes' => 'Confidential strategy notes.',
        ]);

        $response = $this->actingAs($this->client)->getJson("/api/cases/{$this->case->id}/assessment");

        $response->assertOk();
        $response->assertJsonPath('data.dispute_classification', 'homeowner_residential');
        $response->assertJsonMissingPath('data.internal_notes');
        $response->assertJsonMissingPath('data.clause_summary');
    }

    // ==================================================================
    // Correction: confirmed must NOT automatically mean ready to progress.
    // Only assessment_status === ready_to_proceed (plus confirmation) clears
    // normal Pre-Adjudication completion.
    // ==================================================================

    private function makePreAdjudicationItem(): \App\Models\CaseWorkflowItem
    {
        $item = $this->case->workflowItems()->create([
            'stage_key' => 'pre_adjudication', 'title' => 'Pre-Adjudication', 'status' => 'in_progress', 'sort_order' => 0,
        ]);
        // Satisfy the pre-existing manual stage checklist so only the
        // assessment-derived rows are left to isolate in these tests.
        $this->actingAs($this->admin)->postJson("/api/case-workflow-items/{$item->id}/checklist", [
            'checklist' => ['contract_reviewed' => true, 'dispute_crystallised' => true],
        ]);

        return $item;
    }

    private function setAndConfirm(string $basis, string $status): void
    {
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => $basis,
            'assessment_status' => $status,
        ]);
        $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");
    }

    public function test_confirmed_ready_to_proceed_allows_normal_completion(): void
    {
        $item = $this->makePreAdjudicationItem();
        $this->setAndConfirm('contractual_adjudication_provision', 'ready_to_proceed');

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.status', 'completed');
    }

    public function test_confirmed_potential_issue_identified_blocks_normal_completion(): void
    {
        $item = $this->makePreAdjudicationItem();
        $this->setAndConfirm('further_review_required', 'potential_issue_identified');

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);

        $response->assertUnprocessable();
        $this->assertContains(
            'Checklist item incomplete: Assessment outcome is Ready to Proceed',
            $response->json('blocked_reasons'),
        );
    }

    public function test_confirmed_do_not_proceed_manual_decision_blocks_normal_completion(): void
    {
        $item = $this->makePreAdjudicationItem();
        $this->setAndConfirm('further_review_required', 'do_not_proceed_manual_decision');

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);

        $response->assertUnprocessable();
        $this->assertContains(
            'Checklist item incomplete: Assessment outcome is Ready to Proceed',
            $response->json('blocked_reasons'),
        );

        // The case itself is left untouched — no automatic cancel/close/delete.
        $this->assertSame('open', $this->case->fresh()->status);
    }

    public function test_further_information_required_cannot_be_confirmed_or_progress(): void
    {
        $item = $this->makePreAdjudicationItem();
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'further_review_required',
            'assessment_status' => 'further_information_required',
        ]);

        $confirmResponse = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");
        $confirmResponse->assertUnprocessable();
        $confirmResponse->assertJsonValidationErrors(['assessment_status']);

        $completeResponse = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);
        $completeResponse->assertUnprocessable();
    }

    public function test_in_review_cannot_be_confirmed_or_progress(): void
    {
        $item = $this->makePreAdjudicationItem();
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'further_review_required',
            'assessment_status' => 'in_review',
        ]);

        $confirmResponse = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");
        $confirmResponse->assertUnprocessable();
        $confirmResponse->assertJsonValidationErrors(['assessment_status']);

        $completeResponse = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
        ]);
        $completeResponse->assertUnprocessable();
    }

    public function test_not_started_cannot_be_confirmed(): void
    {
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'further_review_required',
            // assessment_status left at its default: not_started
        ]);

        $response = $this->actingAs($this->admin)->postJson("/api/cases/{$this->case->id}/assessment/confirm");

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['assessment_status']);
    }

    public function test_force_complete_still_works_even_when_assessment_confirmed_do_not_proceed(): void
    {
        $item = $this->makePreAdjudicationItem();
        $this->setAndConfirm('further_review_required', 'do_not_proceed_manual_decision');

        $response = $this->actingAs($this->admin)->putJson("/api/case-workflow-items/{$item->id}", [
            'status' => 'completed',
            'force' => true,
            'override_reason' => 'Client instructed to proceed despite staff caution; documented separately.',
        ]);

        $response->assertOk();
        $response->assertJsonPath('data.status', 'completed');
    }

    public function test_client_cannot_confirm_with_any_outcome_including_do_not_proceed(): void
    {
        $this->actingAs($this->admin)->putJson("/api/cases/{$this->case->id}/assessment", [
            'dispute_classification' => 'commercial_construction',
            'assessment_basis' => 'further_review_required',
            'assessment_status' => 'do_not_proceed_manual_decision',
        ]);

        $response = $this->actingAs($this->client)->postJson("/api/cases/{$this->case->id}/assessment/confirm", [
            'assessment_status' => 'ready_to_proceed',
        ]);

        $response->assertForbidden();
        $this->assertDatabaseHas('case_adjudication_assessments', [
            'case_id' => $this->case->id,
            'assessment_status' => 'do_not_proceed_manual_decision',
            'reviewed_by_user_id' => null,
        ]);
    }

    public function test_activity_log_records_confirmation_outcome_for_potential_issue_identified(): void
    {
        $this->setAndConfirm('further_review_required', 'potential_issue_identified');

        $descriptions = ActivityLog::where('case_id', $this->case->id)
            ->where('action', 'assessment.confirmed')
            ->pluck('description')
            ->all();

        $this->assertNotEmpty($descriptions);
        $this->assertStringContainsString('potential_issue_identified', $descriptions[0]);
    }
}
