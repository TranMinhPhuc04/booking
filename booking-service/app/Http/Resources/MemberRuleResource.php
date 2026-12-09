<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class MemberRuleResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id'                => $this->id,
            'tenant_id'         => $this->tenant_id,
            'name'              => $this->name,
            'points_multiplier' => (float) $this->points_multiplier,
            'upgrade_condition' => (int) $this->upgrade_condition,
            'expiration_date'   => $this->expiration_date?->toDateString(), // null-safe date formatting
            'conversion_rate'   => (float) $this->conversion_rate,
            'location_id'       => $this->location_id,
            'brand'             => $this->brand,
            'created_at'        => $this->created_at->toDateTimeString(),
            'updated_at'        => $this->updated_at->toDateTimeString(),
        ];
    }
}
