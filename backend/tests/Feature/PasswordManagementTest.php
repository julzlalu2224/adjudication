<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordManagementTest extends TestCase
{
    use RefreshDatabase;

    private Company $provider;

    private Company $clientCompany;

    private User $superAdmin;

    private User $admin;

    private User $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->provider = Company::create(['name' => 'Adjudication Services', 'slug' => 'adj-services', 'type' => 'service_provider']);
        $this->clientCompany = Company::create(['name' => 'Northgate Construction Ltd', 'slug' => 'northgate', 'type' => 'client']);

        $this->superAdmin = User::create([
            'name' => 'Super Admin', 'email' => 'superadmin@test.local', 'password' => bcrypt('password123'),
            'company_id' => $this->provider->id,
        ]);
        $this->superAdmin->assignRole('super_admin');

        $this->admin = User::create([
            'name' => 'Test Admin', 'email' => 'admin@test.local', 'password' => bcrypt('password123'),
            'company_id' => $this->provider->id,
        ]);
        $this->admin->assignRole('admin');

        $this->client = User::create([
            'name' => 'Test Client', 'email' => 'client@test.local', 'password' => bcrypt('password123'),
            'company_id' => $this->clientCompany->id,
        ]);
        $this->client->assignRole('client');
    }

    // ==================================================================
    // CHANGE PASSWORD
    // ==================================================================

    public function test_authenticated_user_can_change_own_password(): void
    {
        $response = $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ]);

        $response->assertOk();
        $response->assertJsonPath('message', 'Password changed successfully. Please sign in again.');
    }

    public function test_current_password_is_required(): void
    {
        $response = $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['current_password']);
    }

    public function test_wrong_current_password_is_rejected(): void
    {
        $response = $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'current_password' => 'totally-wrong',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['current_password']);
        $this->assertTrue(Hash::check('password123', $this->admin->fresh()->password));
    }

    public function test_new_password_must_meet_minimum_length(): void
    {
        $response = $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'short',
            'new_password_confirmation' => 'short',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['new_password']);
    }

    public function test_confirmation_mismatch_is_rejected(): void
    {
        $response = $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'does-not-match',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['new_password']);
    }

    public function test_new_password_is_persisted_hashed(): void
    {
        $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();

        $stored = $this->admin->fresh()->password;
        $this->assertNotSame('new-password-456', $stored);
        $this->assertTrue(Hash::check('new-password-456', $stored));
    }

    public function test_old_password_no_longer_works_after_change(): void
    {
        $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();

        $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'password123',
        ])->assertUnprocessable();
    }

    public function test_new_password_works_after_change(): void
    {
        $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();

        $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'new-password-456',
        ])->assertOk();
    }

    public function test_all_sanctum_tokens_are_revoked_after_password_change(): void
    {
        $this->admin->createToken('device-a');
        $this->admin->createToken('device-b');
        $currentToken = $this->admin->createToken('current-session')->plainTextToken;
        $this->assertDatabaseCount('personal_access_tokens', 3);

        $this->withHeader('Authorization', "Bearer {$currentToken}")->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_the_token_used_to_authenticate_the_change_request_itself_stops_working(): void
    {
        $currentToken = $this->admin->createToken('current-session')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$currentToken}")->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$currentToken}")->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_client_can_change_their_own_password(): void
    {
        $this->actingAs($this->client)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();
    }

    public function test_admin_can_change_their_own_password(): void
    {
        $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();
    }

    public function test_super_admin_can_change_their_own_password(): void
    {
        $this->actingAs($this->superAdmin)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();
    }

    public function test_endpoint_has_no_target_user_id_and_only_ever_changes_the_caller(): void
    {
        // There's no {user} route parameter at all — even an extra, unexpected
        // "user_id" field in the payload can't redirect the change elsewhere.
        $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'user_id' => $this->superAdmin->id,
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();

        $this->assertTrue(Hash::check('new-password-456', $this->admin->fresh()->password));
        $this->assertTrue(Hash::check('password123', $this->superAdmin->fresh()->password));
    }

    public function test_password_change_activity_log_never_contains_password_values(): void
    {
        $this->actingAs($this->admin)->putJson('/api/auth/password', [
            'current_password' => 'password123',
            'new_password' => 'new-password-456',
            'new_password_confirmation' => 'new-password-456',
        ])->assertOk();

        $log = ActivityLog::where('action', 'password.changed')->firstOrFail();
        $payload = json_encode($log->toArray());

        $this->assertStringNotContainsString('password123', $payload);
        $this->assertStringNotContainsString('new-password-456', $payload);
        $this->assertNull($log->old_values);
        $this->assertNull($log->new_values);
    }

    // ==================================================================
    // FORGOT PASSWORD
    // ==================================================================

    public function test_active_known_account_triggers_a_reset_notification(): void
    {
        Notification::fake();

        $this->postJson('/api/auth/forgot-password', ['email' => 'admin@test.local'])
            ->assertOk()
            ->assertJsonPath(
                'message',
                'If an account exists for that email address, password reset instructions have been sent.'
            );

        Notification::assertSentTo($this->admin, ResetPassword::class);
    }

    public function test_unknown_email_returns_the_same_generic_response(): void
    {
        Notification::fake();

        $known = $this->postJson('/api/auth/forgot-password', ['email' => 'admin@test.local'])->json('message');
        $unknown = $this->postJson('/api/auth/forgot-password', ['email' => 'nobody@test.local'])->json('message');

        $this->assertSame($known, $unknown);
    }

    public function test_inactive_account_returns_generic_response_with_no_notification(): void
    {
        Notification::fake();
        $this->admin->forceFill(['is_active' => false])->save();

        $this->postJson('/api/auth/forgot-password', ['email' => 'admin@test.local'])
            ->assertOk()
            ->assertJsonPath(
                'message',
                'If an account exists for that email address, password reset instructions have been sent.'
            );

        Notification::assertNothingSent();
    }

    public function test_soft_deleted_account_returns_generic_response_with_no_notification(): void
    {
        Notification::fake();
        $this->admin->delete();

        $this->postJson('/api/auth/forgot-password', ['email' => 'admin@test.local'])
            ->assertOk()
            ->assertJsonPath(
                'message',
                'If an account exists for that email address, password reset instructions have been sent.'
            );

        Notification::assertNothingSent();
    }

    public function test_malformed_email_returns_a_422(): void
    {
        $this->postJson('/api/auth/forgot-password', ['email' => 'not-an-email'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    // ==================================================================
    // RESET PASSWORD
    // ==================================================================

    /** Drives a real reset link through the broker and returns the plain token. */
    private function captureResetToken(User $user): string
    {
        Notification::fake();
        $this->postJson('/api/auth/forgot-password', ['email' => $user->email])->assertOk();

        $sent = Notification::sent($user, ResetPassword::class)->first();
        $this->assertNotNull($sent, 'Expected a ResetPassword notification to have been sent.');

        return $sent->token;
    }

    public function test_a_valid_token_resets_the_password(): void
    {
        $token = $this->captureResetToken($this->admin);

        $response = $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ]);

        $response->assertOk();
        $this->assertTrue(Hash::check('brand-new-password', $this->admin->fresh()->password));
    }

    public function test_an_invalid_token_is_rejected(): void
    {
        $this->captureResetToken($this->admin);

        $response = $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => 'not-the-real-token',
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ]);

        $response->assertStatus(422);
        $response->assertJsonPath('message', 'This password reset link is invalid or unavailable.');
        $this->assertTrue(Hash::check('password123', $this->admin->fresh()->password));
    }

    public function test_a_token_for_a_different_email_is_rejected(): void
    {
        $token = $this->captureResetToken($this->admin);

        $response = $this->postJson('/api/auth/reset-password', [
            'email' => 'client@test.local',
            'token' => $token,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ]);

        $response->assertStatus(422);
        $this->assertTrue(Hash::check('password123', $this->client->fresh()->password));
    }

    public function test_a_used_token_cannot_be_reused(): void
    {
        $token = $this->captureResetToken($this->admin);

        $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ])->assertOk();

        $second = $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'yet-another-password',
            'password_confirmation' => 'yet-another-password',
        ]);

        $second->assertStatus(422);
        $this->assertTrue(Hash::check('brand-new-password', $this->admin->fresh()->password));
    }

    public function test_all_existing_sanctum_tokens_are_revoked_after_a_reset(): void
    {
        $this->admin->createToken('device-a');
        $this->admin->createToken('device-b');
        $this->assertDatabaseCount('personal_access_tokens', 2);

        $token = $this->captureResetToken($this->admin);

        $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ])->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_an_inactive_account_with_a_valid_token_cannot_reset(): void
    {
        $token = $this->captureResetToken($this->admin);
        $this->admin->forceFill(['is_active' => false])->save();

        $response = $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ]);

        $response->assertStatus(422);
        $response->assertJsonPath('message', 'This password reset link is invalid or unavailable.');
        $this->assertTrue(Hash::check('password123', $this->admin->fresh()->password));
    }

    public function test_a_soft_deleted_account_cannot_reset(): void
    {
        $token = $this->captureResetToken($this->admin);
        $this->admin->delete();

        $response = $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ]);

        $response->assertStatus(422);
    }

    public function test_reset_never_changes_is_active(): void
    {
        $token = $this->captureResetToken($this->admin);

        $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ])->assertOk();

        $this->assertTrue($this->admin->fresh()->is_active);
    }

    public function test_successful_reset_does_not_auto_log_in(): void
    {
        $token = $this->captureResetToken($this->admin);

        $response = $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ]);

        $response->assertOk();
        $response->assertJsonMissing(['token']);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_reset_password_validation_requires_min_length_and_confirmation(): void
    {
        $token = $this->captureResetToken($this->admin);

        $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'short',
            'password_confirmation' => 'short',
        ])->assertUnprocessable()->assertJsonValidationErrors(['password']);

        $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => $token,
            'password' => 'brand-new-password',
            'password_confirmation' => 'mismatch',
        ])->assertUnprocessable()->assertJsonValidationErrors(['password']);
    }
}
