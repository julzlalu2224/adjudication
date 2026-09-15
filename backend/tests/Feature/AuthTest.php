<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private Company $provider;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->provider = Company::create(['name' => 'Adjudication Services', 'slug' => 'adj-services', 'type' => 'service_provider']);

        $this->admin = User::create([
            'name' => 'Test Admin', 'email' => 'admin@test.local', 'password' => bcrypt('password123'),
            'company_id' => $this->provider->id,
        ]);
        $this->admin->assignRole('admin');
    }

    // --- login: success ---
    public function test_user_can_log_in_with_valid_credentials(): void
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'password123',
        ]);

        $response->assertOk();
        $response->assertJsonStructure(['token', 'user', 'redirect']);
        $response->assertJsonPath('user.email', 'admin@test.local');
        $response->assertJsonPath('redirect', '/admin');
    }

    public function test_client_login_redirects_to_portal(): void
    {
        $clientCompany = Company::create(['name' => 'Northgate Construction Ltd', 'slug' => 'northgate', 'type' => 'client']);
        $client = User::create([
            'name' => 'Test Client', 'email' => 'client@test.local', 'password' => bcrypt('password123'),
            'company_id' => $clientCompany->id,
        ]);
        $client->assignRole('client');

        $response = $this->postJson('/api/auth/login', [
            'email' => 'client@test.local',
            'password' => 'password123',
        ]);

        $response->assertOk();
        $response->assertJsonPath('redirect', '/portal');
    }

    // --- login: validation ---
    public function test_login_requires_email_and_password(): void
    {
        $response = $this->postJson('/api/auth/login', []);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_login_requires_a_valid_email_format(): void
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => 'not-an-email',
            'password' => 'password123',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['email']);
    }

    // --- login: failure cases ---
    public function test_login_fails_with_wrong_password(): void
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'wrong-password',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['email']);
    }

    public function test_login_fails_for_unknown_email(): void
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => 'nobody@test.local',
            'password' => 'password123',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['email']);
    }

    // --- login: inactive account is blocked (see UserManagementTest for the
    // full deactivation lifecycle; this only checks the login-time gate). ---
    public function test_login_fails_for_a_deactivated_account(): void
    {
        $this->admin->forceFill(['is_active' => false])->save();

        $response = $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'password123',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['email']);
    }

    // --- login: no credentials are leaked in the failure message ---
    public function test_login_failure_message_does_not_reveal_whether_the_account_exists(): void
    {
        $unknown = $this->postJson('/api/auth/login', [
            'email' => 'nobody@test.local',
            'password' => 'password123',
        ])->json('errors.email.0');

        $wrongPassword = $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'wrong-password',
        ])->json('errors.email.0');

        $this->assertSame($unknown, $wrongPassword);
    }

    // --- /api/auth/me ---
    public function test_authenticated_user_can_fetch_their_own_profile(): void
    {
        $response = $this->actingAs($this->admin)->getJson('/api/auth/me');

        $response->assertOk();
        $response->assertJsonPath('user.email', 'admin@test.local');
        $response->assertJsonPath('redirect', '/admin');
    }

    public function test_unauthenticated_request_to_me_is_rejected(): void
    {
        $response = $this->getJson('/api/auth/me');

        $response->assertUnauthorized();
    }

    public function test_a_deleted_or_invalid_token_cannot_authenticate(): void
    {
        $response = $this->withHeader('Authorization', 'Bearer nonexistent-token-value')
            ->getJson('/api/auth/me');

        $response->assertUnauthorized();
    }

    // --- logout ---
    public function test_user_can_log_out_and_the_token_is_revoked(): void
    {
        $token = $this->admin->createToken('web')->plainTextToken;
        $this->assertDatabaseCount('personal_access_tokens', 1);

        $response = $this->withHeader('Authorization', "Bearer {$token}")->postJson('/api/auth/logout');
        $response->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);

        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_logging_out_only_revokes_the_current_token_not_other_sessions(): void
    {
        $tokenA = $this->admin->createToken('device-a')->plainTextToken;
        $tokenB = $this->admin->createToken('device-b')->plainTextToken;
        $this->assertDatabaseCount('personal_access_tokens', 2);

        $this->withHeader('Authorization', "Bearer {$tokenA}")->postJson('/api/auth/logout')->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 1);

        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$tokenB}")->getJson('/api/auth/me')->assertOk();
    }

    // --- login records last_login_at and logs activity ---
    public function test_successful_login_records_last_login_at_and_logs_activity(): void
    {
        $this->assertNull($this->admin->fresh()->last_login_at);

        $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'password123',
        ])->assertOk();

        $this->assertNotNull($this->admin->fresh()->last_login_at);
        $this->assertContains(
            'user.login',
            \App\Models\ActivityLog::pluck('action')->all(),
        );
    }

    // --- unauthenticated API requests must always get a clean 401 JSON
    // response, regardless of the caller's Accept header — this API-only
    // app has no web `login` route to redirect an unauthenticated request
    // to, and must not let that surface as a raw 500. ---
    public function test_unauthenticated_request_with_no_accept_header_gets_a_clean_401(): void
    {
        // Plain get() sends no Accept header at all, unlike getJson().
        $response = $this->get('/api/auth/me');

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Unauthenticated.']);
        $response->assertDontSee('Route [login] not defined', false);
        $response->assertDontSee('RouteNotFoundException', false);
        $response->assertDontSee('vendor/laravel', false);
    }

    public function test_unauthenticated_request_with_html_accept_header_still_gets_a_clean_401(): void
    {
        $response = $this->get('/api/auth/me', ['Accept' => 'text/html']);

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Unauthenticated.']);
        $response->assertDontSee('Route [login] not defined', false);
    }

    public function test_unauthenticated_request_with_json_accept_header_gets_a_clean_401(): void
    {
        $response = $this->getJson('/api/auth/me');

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Unauthenticated.']);
    }

    public function test_an_authenticated_request_still_succeeds_after_the_redirect_fix(): void
    {
        $this->actingAs($this->admin)->getJson('/api/auth/me')->assertOk();
    }

    public function test_a_public_endpoint_is_unaffected_by_the_redirect_fix(): void
    {
        // /auth/login itself is public and requires no auth at all.
        $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'password123',
        ])->assertOk();
    }
}
