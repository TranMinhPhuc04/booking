<?php

namespace App\Services;

use App\Models\TherapistAvailability;
use App\Models\TherapistServicesView;
use Illuminate\Http\Request;
use Log;

class TherapistService
{
    public function getFilteredTherapists(string $tenantId, Request $request, string $locationId = "")
    {
        $locationIdParam = $request->input('location_id');
        $locationId = empty($locationIdParam) ? $locationId : $locationIdParam;
        $serviceGroupId = $request->input('service_group_id');
      $query = TherapistServicesView::where('tenant_id', $tenantId)
            ->where('status', 'ACTIVE'); // Lọc chỉ thợ có status = ACTIVE

        if (!empty($serviceGroupId)) {
            $query->whereJsonContains('services', [['service_group_id' => $serviceGroupId]]);
        }

        if (!empty($locationId)) {
            $query->whereJsonContains('locations', (string) $locationId);
        }

        $therapists = $query->get();

        $therapists->transform(function ($therapist) use ($serviceGroupId) {
            $therapist->services = collect($therapist->services ?? [])
                ->filter(fn($service) => !$serviceGroupId || $service['service_group_id'] == $serviceGroupId)
                ->values();

            $therapist->availability = TherapistAvailability::where('therapist_id', $therapist->id)
                ->select('location_id', 'location_name', 'rate_per_hour', 'date', 'hours', 'working_type')
                ->get();

            return $therapist;
        });

        return $therapists;
    }
}
