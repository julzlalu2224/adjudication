<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\Request;

class ActivityLogService
{
    /**
     * Record an activity entry. Designed to be called from controllers/services.
     */
    public function log(
        string $action,
        ?string $description = null,
        ?int $caseId = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?User $user = null,
        ?Request $request = null,
    ): ActivityLog {
        $user ??= auth()->user();
        $request ??= request();

        return ActivityLog::create([
            'user_id' => $user?->id,
            'company_id' => $user?->company_id,
            'case_id' => $caseId,
            'action' => $action,
            'description' => $description,
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'ip_address' => $request?->ip(),
            'user_agent' => $request?->userAgent(),
        ]);
    }
}
