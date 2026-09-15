<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class CaseParty extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'case_id', 'role', 'name', 'organisation', 'email', 'phone', 'address', 'notes', 'metadata',
    ];

    protected function casts(): array
    {
        return ['metadata' => 'array'];
    }

    public function case(): BelongsTo
    {
        return $this->belongsTo(AdjudicationCase::class, 'case_id');
    }

    /**
     * Human-readable label for a party role, using official UK adjudication
     * terminology for the legal roles. The stored `role` value (e.g.
     * 'claimant') is unchanged — this only affects display text.
     */
    public static function roleLabel(string $role): string
    {
        return match ($role) {
            'claimant' => 'Referring Party',
            'respondent' => 'Responding Party',
            default => ucwords(str_replace('_', ' ', $role)),
        };
    }
}
