<?php

namespace App\Services\Voucher;

use App\Models\ServiceBooking;
use App\Models\Voucher;
use App\Models\BookingVoucher;
use App\Models\VoucherCampaign;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Carbon\Carbon;

class VoucherCreationService
{
    public function createForDoneService(ServiceBooking $serviceBooking): ?Voucher
    {
        if (!$this->isValidForVoucherCreation($serviceBooking)) {
            return null;
        }

        $campaign = VoucherCampaign::where('is_active', true)
            ->where('location_id', $serviceBooking->booking->location_id)
            ->where('tenant_id', $serviceBooking->booking->tenant_id)
            ->first();

        if (!$campaign) return null;

        $voucherData = $this->buildVoucherData($serviceBooking, $campaign);

        return \DB::transaction(function () use ($voucherData, $serviceBooking) {
            $voucher = Voucher::create($voucherData);

            BookingVoucher::create([
                'id' => Str::uuid(),
                'booking_id' => $serviceBooking->booking_id,
                'booking_service_id' => $serviceBooking->id,
                'voucher_id' => $voucher->id,
                'customer_phone' => $serviceBooking->booking->phone,
            ]);

            Log::info('Auto voucher created', [
                'voucher_code' => $voucher->voucher_code,
                'booking_id' => $serviceBooking->booking_id,
                'service_booking_id' => $serviceBooking->id,
            ]);

            return $voucher;
        });
    }

    private function isValidForVoucherCreation(ServiceBooking $serviceBooking): bool
    {
        if ($serviceBooking->status_request !== 'Done') return false;
        if (!$serviceBooking->booking || !$serviceBooking->service) return false;

        $exists = BookingVoucher::where('booking_service_id', $serviceBooking->id)->count();
        return $exists === 0;
    }

    private function buildVoucherData(ServiceBooking $serviceBooking, VoucherCampaign $campaign): array
    {
        $isTouchup = $serviceBooking->service->service_type === 'touch-up';
        $treatmentDate = Carbon::parse($serviceBooking->from_time);
        $durationMonths = $isTouchup ? 3 : 2;
        $endDate = $treatmentDate->copy()->addMonths($durationMonths);

        $voucherCode = $this->generateVoucherCode(
            $serviceBooking->booking->id,
            $serviceBooking->service->id,
            $isTouchup
        );

        return [
            'id' => Str::uuid(),
            'tenant_id' => $serviceBooking->booking->tenant_id,
            'voucher_code' => $voucherCode,
            'voucher_apply_rule' => $isTouchup ? 'T' : 'A',
            'value' => $campaign->getVoucherValue($serviceBooking->booking->location_id, $isTouchup ? 'touch-up' : 'treatment'),
            'start_date' => $treatmentDate->copy()->subDay(),
            'end_date' => $endDate,
            'duration' => $durationMonths * 30,
        ];
    }

    private function generateVoucherCode(string $bookingId, string $serviceId, bool $isTouchup): string
    {
        $suffix = strtoupper(substr(str_replace('-', '', $serviceId), -4));
        $typeCode = $isTouchup ? 'TU' : 'TR';
        return "VC{$typeCode}".strtoupper(substr($bookingId, -4)).$suffix;
    }
}
