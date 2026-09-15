<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CaseWorkflowItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'case_id' => $this->case_id,
            'stage_key' => $this->stage_key,
            'title' => $this->title,
            'description' => $this->description,
            'status' => $this->status,
            'responsible_party' => $this->responsible_party,
            'deadline_date' => $this->deadline_date?->toDateString(),
            'completed_at' => $this->completed_at,
            'sort_order' => $this->sort_order,
            'notes' => $this->notes,
        ];
    }
}
