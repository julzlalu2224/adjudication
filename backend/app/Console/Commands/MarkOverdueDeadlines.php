<?php

namespace App\Console\Commands;

use App\Services\DeadlineService;
use Illuminate\Console\Command;

class MarkOverdueDeadlines extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'deadlines:mark-overdue';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Flag workflow items past their deadline as overdue';

    /**
     * Execute the console command.
     */
    public function handle(DeadlineService $deadlines): int
    {
        $count = $deadlines->markOverdue();
        $this->info("Marked {$count} workflow item(s) as overdue.");

        return self::SUCCESS;
    }
}
