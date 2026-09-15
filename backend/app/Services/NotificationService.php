<?php

namespace App\Services;

use App\Models\AdjudicationCase;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Thin creator over the notifications table (the 3a foundation). Scheduling and
 * automated triggers come later; for now services call this directly.
 */
class NotificationService
{
    public function create(User $user, string $type, string $title, ?string $body = null, ?int $caseId = null, ?string $link = null): Notification
    {
        return Notification::create([
            'user_id' => $user->id,
            'case_id' => $caseId,
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'link' => $link,
        ]);
    }

    /**
     * Recipients for case-level events: the assigned admin plus the client
     * company's users. De-duplicated, excluding the acting user.
     */
    public function caseRecipients(AdjudicationCase $case, ?int $excludeUserId = null): Collection
    {
        $recipients = collect();

        if ($case->assigned_admin_id) {
            $recipients->push($case->assigned_admin_id);
        }

        $clientUserIds = User::where('company_id', $case->client_company_id)->pluck('id');
        $recipients = $recipients->concat($clientUserIds)
            ->unique()
            ->reject(fn ($id) => $excludeUserId !== null && $id === $excludeUserId);

        return User::whereIn('id', $recipients)->get();
    }

    /**
     * Notify all case recipients of an event.
     */
    public function notifyCase(AdjudicationCase $case, string $type, string $title, ?string $body = null, ?int $excludeUserId = null): void
    {
        foreach ($this->caseRecipients($case, $excludeUserId) as $user) {
            $this->create($user, $type, $title, $body, $case->id);
        }
    }
}
