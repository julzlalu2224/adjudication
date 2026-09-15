<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Company extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name', 'slug', 'type', 'registration_number', 'vat_number',
        'contact_email', 'contact_phone', 'website',
        'address_line1', 'address_line2', 'city', 'postcode', 'country',
        'is_active', 'metadata',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'metadata' => 'array',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function cases(): HasMany
    {
        return $this->hasMany(AdjudicationCase::class, 'client_company_id');
    }

    public function branding(): HasOne
    {
        return $this->hasOne(BrandingSetting::class);
    }

    public function scopeClients($query)
    {
        return $query->where('type', 'client');
    }

    public function scopeServiceProviders($query)
    {
        return $query->where('type', 'service_provider');
    }
}
