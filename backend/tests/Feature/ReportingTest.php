<?php

namespace Tests\Feature;

use App\Models\AdjudicationCase;
use App\Models\CaseWorkflowItem;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportingTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private User $admin;

    private User $client;

    private Company $clientCompany;

    private Company $provider;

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

    private function makeCase(array $attrs = [], ?array $itemAttrs = []): AdjudicationCase
    {
        $case = AdjudicationCase::create(array_merge([
            'case_reference' => 'ADJ-2026-'.str_pad((string) ++self::$seq, 4, '0', STR_PAD_LEFT),
            'client_company_id' => $this->clientCompany->id,
            'managed_by_company_id' => $this->provider->id,
            'title' => 'Test Case',
            'claimant_name' => 'Northgate Construction Ltd',
            'respondent_name' => 'Riverside Developments LLP',
            'status' => 'active',
        ], $attrs));

        if ($itemAttrs !== null) {
            CaseWorkflowItem::create(array_merge([
                'case_id' => $case->id,
                'stage_key' => 'reply',
                'title' => 'Reply',
                'status' => 'in_progress',
                'sort_order' => 0,
            ], $itemAttrs));
        }

        return $case;
    }

    public function test_client_cannot_access_reporting_routes(): void
    {
        $this->actingAs($this->client)->getJson('/api/admin/reports/open-cases')->assertForbidden();
    }

    public function test_guest_cannot_access_reporting_routes(): void
    {
        $this->getJson('/api/admin/reports/open-cases')->assertUnauthorized();
    }

    public function test_open_cases_summary_excludes_terminal_statuses(): void
    {
        $this->makeCase(['status' => 'active'], null);
        $this->makeCase(['status' => 'closed'], null);
        $this->makeCase(['status' => 'decided'], null); // still open

        $response = $this->actingAs($this->admin)->getJson('/api/admin/reports/open-cases');

        $response->assertOk();
        $response->assertJsonPath('total', 2);
        $response->assertJsonPath('by_status.active', 1);
        $response->assertJsonPath('by_status.decided', 1);
    }

    public function test_cases_by_client_reports_open_closed_decision_due_and_overdue(): void
    {
        $this->makeCase(['status' => 'active', 'decision_due_date' => now()->addDays(2)->toDateString()], null);
        $this->makeCase(['status' => 'closed'], null);
        $this->makeCase(['status' => 'active'], ['status' => 'overdue']);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/reports/cases-by-client');

        $response->assertOk();
        $response->assertJsonPath('0.client', 'Northgate Construction Ltd');
        $response->assertJsonPath('0.open_cases', 2);
        $response->assertJsonPath('0.closed_cases', 1);
        $response->assertJsonPath('0.decision_due', 1);
        $response->assertJsonPath('0.overdue', 1);
    }

    public function test_cases_by_referring_party_groups_by_claimant_name(): void
    {
        $this->makeCase(['claimant_name' => 'Northgate Construction Ltd', 'status' => 'active'], null);
        $this->makeCase(['claimant_name' => 'Northgate Construction Ltd', 'status' => 'closed'], null);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/reports/cases-by-referring-party');

        $response->assertOk();
        $response->assertJsonPath('0.name', 'Northgate Construction Ltd');
        $response->assertJsonPath('0.active_cases', 1);
        $response->assertJsonPath('0.recently_closed', 1);
    }

    public function test_cases_by_responding_party_counts_waiting_responses(): void
    {
        // Default 'reply' stage's responsible role is Referring Party, so
        // override responsible_party to make this case wait on Responding Party.
        $this->makeCase(['respondent_name' => 'Riverside Developments LLP', 'status' => 'active'], [
            'responsible_party' => 'Responding Party',
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/reports/cases-by-responding-party');

        $response->assertOk();
        $response->assertJsonPath('0.name', 'Riverside Developments LLP');
        $response->assertJsonPath('0.waiting_responses', 1);
    }

    public function test_upcoming_decisions_buckets_by_due_date(): void
    {
        $this->makeCase(['decision_due_date' => now()->toDateString()], null);
        $this->makeCase(['decision_due_date' => now()->addDays(3)->toDateString()], null);
        $this->makeCase(['decision_due_date' => now()->addDays(20)->toDateString()], null);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/reports/upcoming-decisions');

        $response->assertOk();
        $buckets = array_column($response->json(), 'bucket');
        $this->assertContains('due_today', $buckets);
        $this->assertContains('due_this_week', $buckets);
        $this->assertContains('due_this_month', $buckets);
    }

    public function test_overdue_workflow_reports_responsible_party_and_days_overdue(): void
    {
        $this->makeCase(['status' => 'active'], [
            'status' => 'overdue',
            'responsible_party' => 'Responding Party',
            'deadline_date' => now()->subDays(3)->toDateString(),
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/reports/overdue-workflow');

        $response->assertOk();
        $response->assertJsonPath('0.responsible_party', 'Responding Party');
        $response->assertJsonPath('0.days_overdue', 3);
    }

    public function test_workflow_distribution_uses_current_workflow_item_not_stage_column(): void
    {
        // Stale/mismatched `stage` column value — distribution must ignore it
        // and use the actual in-progress CaseWorkflowItem instead.
        $this->makeCase(['status' => 'active', 'stage' => 'closed'], [
            'stage_key' => 'reply', 'status' => 'in_progress',
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/reports/workflow-distribution');

        $response->assertOk();
        $reply = collect($response->json())->firstWhere('stage_key', 'reply');
        $this->assertSame(1, $reply['count']);
    }

    public function test_decision_outcomes_buckets_null_outcome_as_pending(): void
    {
        $this->makeCase(['outcome' => null], null);
        $this->makeCase(['outcome' => 'Awarded'], null);

        $response = $this->actingAs($this->admin)->getJson('/api/admin/reports/decision-outcomes');

        $response->assertOk();
        $response->assertJsonPath('Pending', 1);
        $response->assertJsonPath('Awarded', 1);
    }

    public function test_date_range_filter_narrows_cases_by_created_at(): void
    {
        $this->makeCase(['status' => 'active'], null);

        $future = now()->addDays(5)->toDateString();
        $response = $this->actingAs($this->admin)->getJson("/api/admin/reports/open-cases?date_from={$future}");

        $response->assertOk();
        $response->assertJsonPath('total', 0);
    }

    public function test_client_scoped_to_own_company_if_reporting_were_ever_opened_to_clients(): void
    {
        // ReportingService is company-scope-aware even though these routes
        // are staff-only in this phase; verifying the scoping logic directly
        // via a second client company confirms it works when reused later.
        $other = Company::create(['name' => 'Other Ltd', 'slug' => 'other-ltd', 'type' => 'client']);
        $otherUser = User::create([
            'name' => 'Other Client', 'email' => 'other@test.local', 'password' => bcrypt('password'),
            'company_id' => $other->id,
        ]);
        $otherUser->assignRole('client');

        $this->makeCase(['status' => 'active'], null);

        $service = app(\App\Services\ReportingService::class);
        $result = $service->openCasesSummary($otherUser, []);

        $this->assertSame(0, $result['total']);
    }

    public function test_csv_export_returns_csv_for_row_level_report(): void
    {
        $this->makeCase(['status' => 'active'], null);

        $response = $this->actingAs($this->admin)->get('/api/admin/reports/cases-by-client/export');

        $response->assertOk();
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
        $this->assertStringContainsString('Northgate Construction Ltd', $response->streamedContent());
    }

    public function test_csv_export_404s_for_aggregate_report(): void
    {
        $this->actingAs($this->admin)->get('/api/admin/reports/open-cases/export')->assertNotFound();
    }
}
