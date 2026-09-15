<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ActivityLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'action' => $this->action,
            'description' => $this->description,
            'case_id' => $this->case_id,
            // Minimal reference only — never the full case (that goes through
            // CaseResource on the case's own endpoints, with its own
            // authorization). Case-less events (login, password change,
            // user-management actions) simply have `case: null`.
            'case' => $this->whenLoaded(
                'case',
                fn () => $this->case ? [
                    'id' => $this->case->id,
                    'case_reference' => $this->case->case_reference,
                ] : null,
            ),
            'user' => new UserResource($this->whenLoaded('user')),
            'created_at' => $this->created_at,
        ];
    }
}
