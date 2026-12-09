<?php

namespace App\Services\Voucher;

use App\Models\Voucher;
use App\Models\UserVoucher;
use Illuminate\Support\Str;

class VoucherValidator
{
    public function validate(Voucher $voucher, string $customerPhone, array $serviceGroups): array
    {
        $isBookingVoucher = $voucher->isBookingVoucher();
        $phoneUsedThisVoucher = false;
        $usedBookingVoucher = false;
        $canUseBookingVoucher = true;
        $isInServiceGroup = true;

        if ($isBookingVoucher) {
            // Lấy booking voucher gán cho số điện thoại
            $bookingVoucher = $voucher->bookingVouchers()
                                      ->where('customer_phone', $customerPhone)
                                      ->first();

            if (!$bookingVoucher) {
                $canUseBookingVoucher = false;
                $isInServiceGroup = false;
            } else {
                $usedBookingVoucher = !is_null($bookingVoucher->used_at);
                $canUseBookingVoucher = !$usedBookingVoucher;
                $isInServiceGroup = $this->checkBookingVoucherServiceType($voucher, $serviceGroups);
            }
        } else {
            // Voucher thường
            $isInServiceGroup = $voucher->canUseWithServiceGroupsFromRequest($serviceGroups);
            $phoneUsedThisVoucher = UserVoucher::where('voucher_id', $voucher->id)
                                               ->where('customer_phone', $customerPhone)
                                               ->where('status', 'applied')
                                               ->exists();
        }

        $isActive = $voucher->isActive();
        $canUse = !$phoneUsedThisVoucher && $isInServiceGroup && $isActive && $canUseBookingVoucher;

        return [
            'voucher_code' => $voucher->voucher_code,
            'value' => $voucher->value,
            'apply_rule' => $voucher->voucher_apply_rule,
            'start_date' => $voucher->start_date->format('Y-m-d H:i:s'),
            'end_date' => $voucher->end_date->format('Y-m-d H:i:s'),
            'is_expired' => $voucher->isExpired(),
            'applied_at' => $voucher->applied_at?->format('Y-m-d H:i:s'),
            'phone_used_this_voucher' => $phoneUsedThisVoucher,
            'is_in_service_group' => $isInServiceGroup,
            'is_between_start_date_and_end_date' => $isActive,
            'used_booking_voucher' => $usedBookingVoucher,
            'can_use_booking_voucher' => $canUseBookingVoucher,
            'can_use' => $canUse,
            'reason' => $this->reason($voucher, $phoneUsedThisVoucher, $usedBookingVoucher, $isActive, $isInServiceGroup, $canUseBookingVoucher),
        ];
    }

    private function reason(
        Voucher $voucher,
        bool $phoneUsed,
        bool $usedBooking,
        bool $isActive,
        bool $inServiceGroup,
        bool $canUseBookingVoucher
    ): string {
        if ($phoneUsed) return 'Phone number has already used this voucher';
        if (!$canUseBookingVoucher) return 'Booking voucher not valid for this customer';
        if ($usedBooking) return 'Booking voucher has already been used';
        if (!$isActive) return $voucher->isExpired() ? 'Voucher has expired' : 'Voucher not yet active';
        if (!$inServiceGroup) return 'Voucher cannot be used with selected services';
        return 'Can be used';
    }

    private function checkBookingVoucherServiceType(Voucher $voucher, array $serviceGroups): bool
    {
        if (empty($serviceGroups)) {
            return true; // Nếu không có service groups thì cho phép
        }

        // Xác định service type cần thiết dựa trên voucher code
        $requiredServiceType = null;
        if (Str::startsWith($voucher->voucher_code, 'VCTR')) {
            $requiredServiceType = 'treatment';
        } elseif (Str::startsWith($voucher->voucher_code, 'VCTU')) {
            $requiredServiceType = 'touch-up';
        } else {
            return true;
        }

        // Lấy tất cả service IDs từ service groups
        $serviceIds = [];
        foreach ($serviceGroups as $serviceGroup) {
            if (isset($serviceGroup['service_ids']) && is_array($serviceGroup['service_ids'])) {
                $serviceIds = array_merge($serviceIds, $serviceGroup['service_ids']);
            }
        }

        if (empty($serviceIds)) {
            return true; // Nếu không có service IDs thì cho phép
        }

        // Check xem có service nào có service_type phù hợp không
        $hasMatchingServiceType = \App\Models\Service::whereIn('id', $serviceIds)
            ->where('service_type', $requiredServiceType)
            ->exists();

        return $hasMatchingServiceType;
    }
}
