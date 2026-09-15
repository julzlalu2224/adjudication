<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // The API is Next.js/API-only — point the default ResetPassword
        // notification's link at the frontend's reset-password page instead
        // of Laravel's (nonexistent, web-guard) named route. Reads
        // config('services.frontend.url'), not env() directly, so this
        // stays correct when configuration is cached.
        ResetPassword::createUrlUsing(function (object $notifiable, string $token): string {
            $email = urlencode($notifiable->getEmailForPasswordReset());

            return rtrim(config('services.frontend.url'), '/')."/reset-password?token={$token}&email={$email}";
        });

        // Keyed by normalised email + IP so one abusive identity/IP pair
        // can't exhaust a bucket shared with unrelated legitimate users.
        RateLimiter::for('login', function (Request $request) {
            $key = Str::lower((string) $request->input('email')).'|'.$request->ip();

            return Limit::perMinute(5)->by($key);
        });

        RateLimiter::for('password-reset-request', function (Request $request) {
            $key = Str::lower((string) $request->input('email')).'|'.$request->ip();

            return Limit::perMinute(3)->by($key);
        });

        // IP-only: a reset-token guess doesn't necessarily know a real
        // email to key alongside.
        RateLimiter::for('password-reset', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });

        RateLimiter::for('contact', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });
    }
}
