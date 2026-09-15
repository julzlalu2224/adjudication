<?php

namespace Database\Seeders;

use App\Models\AdjudicationCase;
use App\Models\BrandingSetting;
use App\Models\Company;
use App\Models\User;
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

        // --- Sample case ---
        if (! AdjudicationCase::where('client_company_id', $client->id)->exists()) {
            $case = AdjudicationCase::create([
                'case_reference' => 'ADJ-2026-0001',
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
            ]);

            app(CaseWorkflowService::class)->seedDefaultWorkflow($case);

            // Reflect the case being mid-flight: complete the early stages.
            $case->workflowItems()
                ->whereIn('stage_key', ['pre_adjudication', 'notice_of_adjudication', 'nomination', 'adjudicator_appointment'])
                ->update(['status' => 'completed', 'completed_at' => now()->subDays(10), 'completed_by' => $admin->id]);

            $case->workflowItems()->where('stage_key', 'referral')->update(['status' => 'in_progress']);
            $case->workflowItems()->where('stage_key', 'response')
                ->update(['status' => 'waiting', 'deadline_date' => now()->addDays(5)->toDateString()]);

            $case->parties()->createMany([
                ['role' => 'claimant', 'name' => 'Northgate Construction Ltd', 'organisation' => 'Northgate Construction Ltd', 'email' => 'projects@northgate.example'],
                ['role' => 'respondent', 'name' => 'Riverside Developments LLP', 'organisation' => 'Riverside Developments LLP'],
                ['role' => 'adjudicator', 'name' => 'A. Smith FCIArb', 'organisation' => 'Smith Adjudication'],
            ]);

            $case->activities()->create([
                'user_id' => $admin->id,
                'company_id' => $provider->id,
                'action' => 'case.created',
                'description' => 'Created case ADJ-2026-0001',
            ]);
        }
    }
}
