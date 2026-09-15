<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RateLimitingTest extends TestCase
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

    // --- LOGIN ---

    public function test_valid_login_works_normally_under_the_limit(): void
    {
        $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'password123',
        ])->assertOk();
    }

    public function test_repeated_failed_logins_are_throttled_after_five_attempts(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', [
                'email' => 'admin@test.local',
                'password' => 'wrong-password',
            ])->assertUnprocessable();
        }

        $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'wrong-password',
        ])->assertStatus(429);
    }

    public function test_login_limiter_bucket_is_keyed_per_email_and_ip_not_globally_shared(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', [
                'email' => 'admin@test.local',
                'password' => 'wrong-password',
            ]);
        }
        $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'wrong-password',
        ])->assertStatus(429);

        // A different identity from the same request/IP context is not
        // caught in the same bucket.
        $this->postJson('/api/auth/login', [
            'email' => 'someone-else@test.local',
            'password' => 'wrong-password',
        ])->assertStatus(422);
    }

    public function test_login_limiter_window_clears_after_a_minute(): void
    {
        for ($i = 0; $i < 6; $i++) {
            $this->postJson('/api/auth/login', [
                'email' => 'admin@test.local',
                'password' => 'wrong-password',
            ]);
        }

        $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'password123',
        ])->assertStatus(429);

        $this->travel(61)->seconds();

        $this->postJson('/api/auth/login', [
            'email' => 'admin@test.local',
            'password' => 'password123',
        ])->assertOk();
    }

    // --- FORGOT PASSWORD ---

    public function test_forgot_password_is_throttled_after_three_requests(): void
    {
        for ($i = 0; $i < 3; $i++) {
            $this->postJson('/api/auth/forgot-password', ['email' => 'admin@test.local'])->assertOk();
        }

        $this->postJson('/api/auth/forgot-password', ['email' => 'admin@test.local'])
            ->assertStatus(429);
    }

    // --- RESET PASSWORD ---

    public function test_reset_password_is_throttled_after_five_requests_from_one_ip(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/reset-password', [
                'email' => 'admin@test.local',
                'token' => 'irrelevant',
                'password' => 'brand-new-password',
                'password_confirmation' => 'brand-new-password',
            ])->assertStatus(422);
        }

        $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@test.local',
            'token' => 'irrelevant',
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ])->assertStatus(429);
    }

    // --- CONTACT ---

    public function test_contact_is_throttled_after_five_submissions_from_one_ip(): void
    {
        $payload = [
            'name' => 'Thomas Whitfield',
            'email' => 'thomas@whitfieldcontracts.co.uk',
            'message' => 'We have a payment dispute we would like to discuss.',
        ];

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/contact', $payload)->assertOk();
        }

        $this->postJson('/api/contact', $payload)->assertStatus(429);
    }
}
