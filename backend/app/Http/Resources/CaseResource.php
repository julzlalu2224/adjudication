<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CaseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'case_reference' => $this->case_reference,
            'title' => $this->title,
            'description' => $this->description,
            'dispute_type' => $this->dispute_type,
            'contract_reference' => $this->contract_reference,
            'contract_date' => $this->contract_date?->toDateString(),
            'claimant_name' => $this->claimant_name,
            'respondent_name' => $this->respondent_name,
            'adjudicator_name' => $this->adjudicator_name,
            'status' => $this->status,
            'stage' => $this->stage,
            'amount_in_dispute' => $this->amount_in_dispute,
            'currency' => $this->currency,
            'notice_date' => $this->notice_date?->toDateString(),
            'nomination_date' => $this->nomination_date?->toDateString(),
            'appointment_date' => $this->appointment_date?->toDateString(),
            'referral_date' => $this->referral_date?->toDateString(),
            'response_due_date' => $this->response_due_date?->toDateString(),
            'reply_due_date' => $this->reply_due_date?->toDateString(),
            'decision_due_date' => $this->decision_due_date?->toDateString(),
            'decision_date' => $this->decision_date?->toDateString(),
            'outcome' => $this->outcome,
            'amount_awarded' => $this->amount_awarded,
            'costs_awarded' => $this->costs_awarded,
            'settlement_status' => $this->settlement_status,
            'case_summary' => $this->case_summary,
            'client_company_id' => $this->client_company_id,
            'client_company' => new CompanyResource($this->whenLoaded('clientCompany')),
            'assigned_admin' => new UserResource($this->whenLoaded('assignedAdmin')),
            'parties' => CasePartyResource::collection($this->whenLoaded('parties')),
            'workflow_items' => CaseWorkflowItemResource::collection($this->whenLoaded('workflowItems')),
            'documents' => CaseDocumentResource::collection($this->whenLoaded('documents')),
            'activities' => ActivityLogResource::collection($this->whenLoaded('activities')),
            'documents_count' => $this->whenCounted('documents'),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
