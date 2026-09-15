<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * The primary entity of the platform. Mapped to the `cases` table.
 * Named AdjudicationCase because `Case` is a reserved word in PHP.
 */
class AdjudicationCase extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'cases';

    protected $fillable = [
        'case_reference', 'client_company_id', 'managed_by_company_id',
        'assigned_admin_id', 'created_by',
        'title', 'description', 'dispute_type', 'contract_reference', 'contract_date',
        'claimant_name', 'respondent_name', 'adjudicator_name',
        'status', 'stage',
        'notice_date', 'nomination_date', 'appointment_date', 'referral_date',
        'response_due_date', 'reply_due_date', 'decision_due_date', 'decision_date',
        'amount_in_dispute', 'currency', 'metadata',
        'outcome', 'amount_awarded', 'costs_awarded', 'settlement_status', 'case_summary',
    ];

    protected function casts(): array
    {
        return [
            'contract_date' => 'date',
            'notice_date' => 'date',
            'nomination_date' => 'date',
            'appointment_date' => 'date',
            'referral_date' => 'date',
            'response_due_date' => 'date',
            'reply_due_date' => 'date',
            'decision_due_date' => 'date',
            'decision_date' => 'date',
            'amount_in_dispute' => 'decimal:2',
            'amount_awarded' => 'decimal:2',
            'costs_awarded' => 'decimal:2',
            'metadata' => 'array',
        ];
    }

    public function clientCompany(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'client_company_id');
    }

    public function managedByCompany(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'managed_by_company_id');
    }

    public function assignedAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_admin_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function parties(): HasMany
    {
        return $this->hasMany(CaseParty::class, 'case_id');
    }

    public function workflowItems(): HasMany
    {
        return $this->hasMany(CaseWorkflowItem::class, 'case_id')->orderBy('sort_order');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(CaseDocument::class, 'case_id');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(ActivityLog::class, 'case_id')->latest();
    }

    /**
     * The Pre-Adjudication intake & eligibility assessment (one per case).
     * May be null until PreAdjudicationAssessmentService::forCase() first
     * creates it.
     */
    public function assessment(): HasOne
    {
        return $this->hasOne(CaseAdjudicationAssessment::class, 'case_id');
    }

    public function scopeActive($query)
    {
        return $query->whereIn('status', ['open', 'active', 'awaiting_client', 'awaiting_response', 'decision_pending']);
    }
}
