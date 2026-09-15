<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CompanyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'type' => $this->type,
            'registration_number' => $this->registration_number,
            'vat_number' => $this->vat_number,
            'contact_email' => $this->contact_email,
            'contact_phone' => $this->contact_phone,
            'website' => $this->website,
            'address_line1' => $this->address_line1,
            'address_line2' => $this->address_line2,
            'city' => $this->city,
            'postcode' => $this->postcode,
            'country' => $this->country,
            'is_active' => $this->is_active,
            'users_count' => $this->whenCounted('users'),
            'cases_count' => $this->whenCounted('cases'),
            'created_at' => $this->created_at,
        ];
    }
}
