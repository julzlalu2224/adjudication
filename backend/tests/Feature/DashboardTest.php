<?php

namespace Tests\Feature;

use App\Models\AdjudicationCase;
use App\Models\CaseWorkflowItem;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    /**
     * Minimal fixture: a service provider + client company, an admin user
     * assigned to a case, a client user on that case's company, and one
     * workflow item in a known state.
     *
     * @return array{admin:User,client:User,case:AdjudicationCase,item:CaseWorkflowItem}
     */
    private function makeCaseFixture(string $itemStatus = 'in_progress', string $stageKey = 'reply'): array
    {
        $provider = Company::create(['name' => 'Adjudication Services', 'slug' => 'adj-services', 'type' => 'service_provider']);
        $clientCompany = Company::create(['name' => 'Test Client Ltd', 'slug' => 'test-client', 'type' => 'client']);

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
            'title' => 'Fixture Case',
            'status' => 'active',
            'stage' => $stageKey,
            'decision_due_date' => now()->addDays(3)->toDateString(),
        ]);

        $item = CaseWorkflowItem::create([
            'case_id' => $case->id,
            'stage_key' => $stageKey,
            'title' => ucfirst($stageKey),
            'status' => $itemStatus,
            'sort_order' => 0,
            'deadline_date' => now()->subDay()->toDateString(),
        ]);

        return compact('admin', 'client', 'case', 'item');
    }

    public function test_admin_dashboard_returns_operational_sections(): void
    {
        $fixture = $this->makeCaseFixture();

        $response = $this->actingAs($fixture['admin'])->getJson('/api/admin/dashboard');

        $response->assertOk()->assertJsonStructure([
            'needs_attention' => ['overdue_stages', 'blocked_by_validation', 'decision_due_today', 'decision_due_this_week'],
            'waiting_on' => ['Referring Party', 'Responding Party', 'Adjudicator', 'Adjudicator Nominating Body', 'Adjudication Services'],
            'my_work' => ['owned', 'awaiting_review', 'recently_assigned', 'approaching_deadline'],
            'upcoming_decisions',
            'recent_client_uploads',
            'recent_activity',
            'recent_notifications',
        ]);
    }

    public function test_overdue_workflow_item_appears_in_needs_attention(): void
    {
        $fixture = $this->makeCaseFixture(itemStatus: 'overdue');

        $response = $this->actingAs($fixture['admin'])->getJson('/api/admin/dashboard');

        $response->assertOk();
        $response->assertJsonPath('needs_attention.overdue_stages.0.case_id', $fixture['case']->id);
    }

    public function test_case_appears_in_waiting_on_referring_party_bucket(): void
    {
        // 'reply' stage's default responsible_role is Referring Party.
        $fixture = $this->makeCaseFixture(itemStatus: 'in_progress', stageKey: 'reply');

        $response = $this->actingAs($fixture['admin'])->getJson('/api/admin/dashboard');

        $response->assertOk();
        $response->assertJsonPath('waiting_on.Referring Party.0.case_id', $fixture['case']->id);
        $response->assertJsonCount(0, 'waiting_on.Responding Party');
    }

    public function test_case_assigned_to_admin_appears_in_my_work_owned(): void
    {
        $fixture = $this->makeCaseFixture();

        $response = $this->actingAs($fixture['admin'])->getJson('/api/admin/dashboard');

        $response->assertOk();
        $response->assertJsonPath('my_work.owned.0.case_id', $fixture['case']->id);
    }

    public function test_client_dashboard_returns_action_required_not_internal_sections(): void
    {
        // 'reply' requires a 'reply' category document — an allowed client
        // upload category — so it should surface in Action Required.
        $fixture = $this->makeCaseFixture(itemStatus: 'in_progress', stageKey: 'reply');

        $response = $this->actingAs($fixture['client'])->getJson('/api/portal/dashboard');

        $response->assertOk();
        $response->assertJsonMissingPath('waiting_on');
        $response->assertJsonMissingPath('my_work');
        $response->assertJsonMissingPath('needs_attention.blocked_by_validation');
        $response->assertJsonPath('action_required.0.case_id', $fixture['case']->id);
        $response->assertJsonPath('action_required.0.category', 'reply');
    }

    public function test_client_cannot_access_admin_dashboard(): void
    {
        $fixture = $this->makeCaseFixture();

        $response = $this->actingAs($fixture['client'])->getJson('/api/admin/dashboard');

        $response->assertForbidden();
    }

    public function test_guest_cannot_access_either_dashboard(): void
    {
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $this->getJson('/api/portal/dashboard')->assertUnauthorized();
    }

    public function test_client_only_sees_their_own_company_cases(): void
    {
        $fixtureA = $this->makeCaseFixture(stageKey: 'reply');

        // A second, unrelated client/case pair.
        $otherCompany = Company::create(['name' => 'Other Ltd', 'slug' => 'other-ltd', 'type' => 'client']);
        $otherClient = User::create([
            'name' => 'Other Client', 'email' => 'other@test.local', 'password' => bcrypt('password'),
            'company_id' => $otherCompany->id,
        ]);
        $otherClient->assignRole('client');

        $response = $this->actingAs($otherClient)->getJson('/api/portal/dashboard');

        $response->assertOk();
        $response->assertJsonCount(0, 'action_required');
        $response->assertJsonCount(0, 'upcoming_decisions');
    }
}
