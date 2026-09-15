<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Run by the `scheduler` container's `php artisan schedule:work` process in
// Docker/local dev. In a non-Docker (VM/Forge-style) deployment, run
// `php artisan schedule:run` from a real system cron every minute instead —
// see README for the production note.
Schedule::command('deadlines:mark-overdue')->everyFiveMinutes();
