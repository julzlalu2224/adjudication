<?php

namespace Database\Seeders;

use App\Models\AdjudicationCase;
use App\Models\BrandingSetting;
use App\Models\CaseAdjudicationAssessment;
use App\Models\Company;
use App\Models\Notification;
use App\Models\User;
use App\Services\CaseReferenceService;
use App\Services\CaseWorkflowService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        // --- Service provider (Adjudication Services) ---
        $provider = Company::firstOrCreate(
            ['slug' => 'adjudication-services'],
            [
                'name' => 'Adjudication Services',
                'type' => 'service_provider',
                'contact_email' => 'office@adjudicationservices.co.uk',
                'city' => 'London',
                'country' => 'United Kingdom',
            ],
        );

        BrandingSetting::firstOrCreate(['company_id' => $provider->id]);

        // --- Users ---
        $superAdmin = User::firstOrCreate(
            ['email' => 'superadmin@adjudication.local'],
            [
                'company_id' => $provider->id,
                'name' => 'Super Admin',
                'password' => Hash::make('Admin@2026!'),
                'job_title' => 'Platform Owner',
            ],
        );
        $superAdmin->syncRoles('super_admin');

        $admin = User::firstOrCreate(
            ['email' => 'admin@adjudication.local'],
            [
                'company_id' => $provider->id,
                'name' => 'Adjudication Admin',
                'password' => Hash::make('Admin@2026!'),
                'job_title' => 'Case Administrator',
            ],
        );
        $admin->syncRoles('admin');

        // --- Sample client company ---
        $client = Company::firstOrCreate(
            ['slug' => 'northgate-construction'],
            [
                'name' => 'Northgate Construction Ltd',
                'type' => 'client',
                'registration_number' => '08123456',
                'contact_email' => 'projects@northgate.example',
                'city' => 'Manchester',
                'country' => 'United Kingdom',
            ],
        );
        BrandingSetting::firstOrCreate(['company_id' => $client->id]);

        $clientUser = User::firstOrCreate(
            ['email' => 'client@adjudication.local'],
            [
                'company_id' => $client->id,
                'name' => 'Northgate Client',
                'password' => Hash::make('Client@2026!'),
                'job_title' => 'Commercial Manager',
            ],
        );
        $clientUser->syncRoles('client');

        // --- Primary demo case: mid-flight, Pre-Adjudication already passed ---
        // Looked up by its stable case_reference (not merely "any case for this
        // client") so this also finds and repairs an already-existing case from
        // a previous seeder run/version, rather than only ever taking effect on
        // a brand-new database.
        $primaryCase = AdjudicationCase::firstOrCreate(
            ['case_reference' => 'ADJ-2026-0001'],
            [
                'client_company_id' => $client->id,
                'managed_by_company_id' => $provider->id,
                'assigned_admin_id' => $admin->id,
                'created_by' => $admin->id,
                'title' => 'Final account dispute — Riverside Apartments',
                'description' => 'Dispute over valuation of final account and disputed variations on the Riverside Apartments project.',
                'dispute_type' => 'Final account / payment',
                'contract_reference' => 'JCT-D&B-2016',
                'claimant_name' => 'Northgate Construction Ltd',
                'respondent_name' => 'Riverside Developments LLP',
                'adjudicator_name' => 'A. Smith FCIArb',
                'status' => 'active',
                'stage' => 'referral',
                'notice_date' => now()->subDays(20)->toDateString(),
                'referral_date' => now()->subDays(13)->toDateString(),
                'decision_due_date' => now()->addDays(15)->toDateString(),
                'amount_in_dispute' => 245000,
                'currency' => 'GBP',
            ],
        );

        if ($primaryCase->wasRecentlyCreated) {
            app(CaseWorkflowService::class)->seedDefaultWorkflow($primaryCase);

            // Reflect the case being mid-flight: complete the early stages.
            $primaryCase->workflowItems()
                ->whereIn('stage_key', ['pre_adjudication', 'notice_of_adjudication', 'nomination', 'adjudicator_appointment'])
                ->update(['status' => 'completed', 'completed_at' => now()->subDays(10), 'completed_by' => $admin->id]);

            $primaryCase->workflowItems()->where('stage_key', 'referral')->update(['status' => 'in_progress']);
            $primaryCase->workflowItems()->where('stage_key', 'response')
                ->update(['status' => 'waiting', 'deadline_date' => now()->addDays(5)->toDateString()]);

            $primaryCase->parties()->createMany([
                ['role' => 'claimant', 'name' => 'Northgate Construction Ltd', 'organisation' => 'Northgate Construction Ltd', 'email' => 'projects@northgate.example'],
                ['role' => 'respondent', 'name' => 'Riverside Developments LLP', 'organisation' => 'Riverside Developments LLP'],
                ['role' => 'adjudicator', 'name' => 'A. Smith FCIArb', 'organisation' => 'Smith Adjudication'],
            ]);

            $primaryCase->activities()->create([
                'user_id' => $admin->id,
                'company_id' => $provider->id,
                'action' => 'case.created',
                'description' => 'Created case ADJ-2026-0001',
            ]);
        }

        // Assessment reconciliation runs regardless of whether the case above
        // was just created or already existed — this is what repairs an
        // already-seeded dev database (where Pre-Adjudication had been marked
        // completed with no assessment ever recorded) without needing a
        // destructive reseed. `case_id` is unique, so firstOrCreate can never
        // duplicate this row on repeated boots.
        CaseAdjudicationAssessment::firstOrCreate(
            ['case_id' => $primaryCase->id],
            [
                'dispute_classification' => 'commercial_construction',
                'is_commercial_party' => true,
                'contract_type' => 'JCT Design & Build 2016',
                'classification_notes' => 'Commercial construction contract between two limited companies; no dwelling or occupier involved.',
                'contract_review_status' => 'reviewed',
                'contract_form' => 'JCT Design & Build 2016',
                'contract_date' => now()->subYears(1)->subMonths(2)->toDateString(),
                'adjudication_clause_status' => 'present',
                'clause_reference' => 'Clause 9A',
                'clause_summary' => 'Standard JCT adjudication clause referring disputes to the Scheme for Construction Contracts.',
                'nominating_body' => 'RICS',
                'adjudication_rules' => 'The Scheme for Construction Contracts',
                'separate_agreement_status' => 'no',
                'assessment_basis' => 'contractual_adjudication_provision',
                'assessment_status' => 'ready_to_proceed',
                'internal_notes' => 'Contractual right to adjudicate confirmed under Clause 9A. No eligibility concerns identified.',
                'reviewed_by_user_id' => $admin->id,
                'reviewed_at' => now()->subDays(10),
            ],
        );

        // --- Second demo case: still in Pre-Adjudication review, unconfirmed ---
        // Looked up by (client, title) rather than a literal case_reference —
        // the reference itself is only generated the first time this case is
        // actually created, via the same CaseReferenceService the rest of the
        // product uses, so it can never collide with another case (demo or
        // otherwise) already present in this database.
        $secondCaseTitle = 'Extension of time dispute — Elm Street residential conversion';
        $secondCase = AdjudicationCase::firstOrCreate(
            ['client_company_id' => $client->id, 'title' => $secondCaseTitle],
            [
                'case_reference' => app(CaseReferenceService::class)->generate(),
                'managed_by_company_id' => $provider->id,
                'assigned_admin_id' => $admin->id,
                'created_by' => $admin->id,
                'description' => 'Dispute over an extension-of-time claim on a residential conversion — classification still under review before this can proceed.',
                'dispute_type' => 'Extension of time',
                'contract_reference' => 'Bespoke residential building contract',
                'claimant_name' => 'Northgate Construction Ltd',
                'respondent_name' => 'Mr & Mrs Adeyemi',
                'status' => 'active',
                // Deliberately left at the model's default 'pre_adjudication'
                // stage — this case demonstrates normal progression still
                // blocked pending a confirmed assessment.
                'amount_in_dispute' => 38500,
                'currency' => 'GBP',
            ],
        );

        if ($secondCase->wasRecentlyCreated) {
            app(CaseWorkflowService::class)->seedDefaultWorkflow($secondCase);

            $secondCase->parties()->createMany([
                ['role' => 'claimant', 'name' => 'Northgate Construction Ltd', 'organisation' => 'Northgate Construction Ltd', 'email' => 'projects@northgate.example'],
                ['role' => 'respondent', 'name' => 'Mr & Mrs Adeyemi', 'organisation' => null],
            ]);

            $secondCase->activities()->create([
                'user_id' => $admin->id,
                'company_id' => $provider->id,
                'action' => 'case.created',
                'description' => "Created case {$secondCase->case_reference}",
            ]);
        }

        CaseAdjudicationAssessment::firstOrCreate(
            ['case_id' => $secondCase->id],
            [
                'dispute_classification' => 'homeowner_residential',
                'is_dwelling' => true,
                'occupier_notes' => "Property is the respondents' private residence — homeowner exemption under s.106 HGCRA may apply.",
                'classification_notes' => 'Residential occupier contract. Requires confirmation of occupier status before this can be confirmed either way.',
                'contract_review_status' => 'reviewed',
                'adjudication_clause_status' => 'unclear',
                'assessment_basis' => 'further_review_required',
                'assessment_status' => 'in_review',
                'internal_notes' => 'Awaiting confirmation of occupier status before this assessment can be confirmed.',
            ],
        );

        // --- Sample notifications (foundation for the notification centre) ---
        $this->seedNotifications($admin, $primaryCase, [
            ['type' => 'stage.overdue', 'title' => 'Response stage approaching deadline', 'body' => "Case {$primaryCase->case_reference}: the Response is due in 5 days.", 'read_at' => null],
            ['type' => 'document.uploaded', 'title' => 'Client uploaded evidence', 'body' => "New evidence added to {$primaryCase->case_reference}.", 'read_at' => null],
            ['type' => 'case.created', 'title' => 'Case opened', 'body' => "You were assigned to {$primaryCase->case_reference}.", 'read_at' => now()->subDay()],
        ]);

        $this->seedNotifications($clientUser, $primaryCase, [
            ['type' => 'stage.completed', 'title' => 'Adjudicator appointed', 'body' => "A stage was completed on {$primaryCase->case_reference}.", 'read_at' => null],
            ['type' => 'deadline.approaching', 'title' => 'Action may be required', 'body' => "Please review the latest updates on {$primaryCase->case_reference}.", 'read_at' => now()->subDays(2)],
        ]);
    }

    /**
     * Idempotently seed notifications for a user + case (skips if already present).
     *
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function seedNotifications(User $user, AdjudicationCase $case, array $rows): void
    {
        if (Notification::where('user_id', $user->id)->exists()) {
            return;
        }

        foreach ($rows as $row) {
            Notification::create([
                'user_id' => $user->id,
                'case_id' => $case->id,
                'type' => $row['type'],
                'title' => $row['title'],
                'body' => $row['body'],
                'link' => null,
                'read_at' => $row['read_at'],
            ]);
        }
    }
}
