<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class CaseWorkflowItem extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'case_id', 'stage_key', 'title', 'description', 'status',
        'responsible_party', 'deadline_date', 'completed_at', 'completed_by',
        'sort_order', 'notes', 'metadata',
    ];

    protected function casts(): array
    {
        return [
            'deadline_date' => 'date',
            'completed_at' => 'datetime',
            'metadata' => 'array',
        ];
    }

    public function case(): BelongsTo
    {
        return $this->belongsTo(AdjudicationCase::class, 'case_id');
    }

    public function completedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'completed_by');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(CaseDocument::class, 'workflow_item_id');
    }
}
