<?php

namespace App\Services\Voucher;

use App\Models\Booking;
use App\Models\ServiceBooking;
use App\Models\UserVoucher;
use App\Models\BookingVoucher;
use App\Services\Voucher\VoucherCalculationService;
use Illuminate\Support\Facades\Log;

class VoucherCompatibilityService
{
    public function __construct(
        protected VoucherCalculationService $voucherService
    ) {}
    /**
     * Kiểm tra và xử lý tính tương thích của voucher khi thay đổi service
     */
    public function handle(Booking $booking, ServiceBooking $serviceBooking): array
    {
        $removedVouchers = [];

        // Lấy tất cả service group id trong booking
        $serviceGroupIds = $booking->serviceBookings()
            ->where('id', '!=', $serviceBooking->id)
            ->with('service.serviceGroup')
            ->get()
            ->pluck('service.service_group_id')
            ->filter()
            ->toArray();

        // Thêm service group của service mới
        if ($serviceBooking->service && $serviceBooking->service->service_group_id) {
            $serviceGroupIds[] = $serviceBooking->service->service_group_id;
        }

        // Check booking vouchers
        $removedVouchers = array_merge(
            $removedVouchers,
            $this->handleBookingVouchers($booking, $serviceBooking, $serviceGroupIds)
        );

        // Check user vouchers
        $removedVouchers = array_merge(
            $removedVouchers,
            $this->handleUserVouchers($booking, $serviceBooking, $serviceGroupIds)
        );

        return $removedVouchers;
    }

    private function handleBookingVouchers(Booking $booking, ServiceBooking $serviceBooking, array $serviceGroupIds): array
    {
        $removed = [];
        $bookingVouchers = BookingVoucher::where('apply_to_booking_id', $booking->id)->whereNotNull('applied_at')->with('voucher')->get();

        // Lấy danh sách service_type hiện tại của booking (sau khi edit)
        $currentServiceTypes = $booking->serviceBookings()
            ->whereNotIn('status_request', ['Rejected', 'Cancelled'])
            ->with('service')
            ->get()
            ->pluck('service.service_type')
            ->filter()
            ->unique()
            ->toArray();

        \Log::info('[VoucherCompat] Current service types', ['currentServiceTypes' => $currentServiceTypes]);
        \Log::info('[VoucherCompat] Booking vouchers', ['bookingVouchers' => $bookingVouchers]);

        foreach ($bookingVouchers as $bookingVoucher) {
            $voucher = $bookingVoucher->voucher;
            if (!$voucher) continue;

            // Xác định loại voucher
            $requiredType = $voucher->voucher_apply_rule === 'T' ? 'touch-up' : 'treatment';
            \Log::info('[VoucherCompat] Checking voucher', [
                'voucher_code' => $voucher->voucher_code,
                'requiredType' => $requiredType,
                'currentServiceTypes' => $currentServiceTypes,
            ]);

            // Nếu booking không còn service nào có service_type phù hợp
            if (!in_array($requiredType, $currentServiceTypes)) {
                \Log::info('[VoucherCompat] Remove voucher (service_type not found)', [
                    'voucher_code' => $voucher->voucher_code,
                    'requiredType' => $requiredType,
                    'currentServiceTypes' => $currentServiceTypes,
                ]);
                $removed[] = [
                    'type' => 'booking_voucher',
                    'voucher_code' => $voucher->voucher_code,
                    'value' => $voucher->value,
                    'reason' => "No service with type $requiredType in booking after edit",
                ];
                $voucher->update(['applied_at' => null, 'used_at' => null]);
                $bookingVoucher->update([
                    'apply_to_booking_id' => null,
                    'applied_at' => null,
                    'used_at' => null,
                ]);
                $this->voucherService->recalculateVoucherPrice($booking);
            }
        }
        return $removed;
    }

    private function handleUserVouchers(Booking $booking, ServiceBooking $serviceBooking, array $serviceGroupIds): array
    {
        $removed = [];
        $userVouchers = UserVoucher::where('booking_id', $booking->id)
            ->where('status', 'applied')
            ->with('voucher')
            ->get();

        foreach ($userVouchers as $userVoucher) {
            $voucher = $userVoucher->voucher;
            if (!$voucher) continue;

            if (!$voucher->canUseWithServiceGroups($serviceGroupIds)) {
                $removed[] = [
                    'type' => 'user_voucher',
                    'voucher_code' => $voucher->voucher_code,
                    'value' => $voucher->value,
                    'old_service_id' => $serviceBooking->getOriginal('service_id'),
                    'new_service_id' => $serviceBooking->service_id,
                ];

                $userVoucher->forceDelete();
                // Sử dụng VoucherCalculationService để cập nhật voucher price
                $this->voucherService->recalculateVoucherPrice($booking);
            }
        }

        return $removed;
    }
}
