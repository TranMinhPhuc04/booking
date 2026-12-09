<?php

namespace App\Services\Voucher;

use App\Models\Booking;
use App\Models\ServiceBooking;
use App\Models\UserVoucher;
use App\Models\BookingVoucher;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class VoucherCalculationService
{
    public function __construct(
        protected VoucherValidationService $validationService
    ) {}

    /**
     * Tính tổng voucher price từ tất cả voucher đã apply
     */
    public function calculateTotalVoucherPrice(Booking $booking): float
    {
        $totalVoucherPrice = 0;

        // Tính từ BookingVouchers
        $bookingVouchers = $booking->bookingVouchers()
            ->whereNotNull('applied_at')
            ->with('voucher')
            ->get();

        foreach ($bookingVouchers as $bookingVoucher) {
            if ($bookingVoucher->voucher) {
                $totalVoucherPrice += (float) $bookingVoucher->voucher->value;
            }
        }

        // Tính từ UserVouchers
        $userVouchers = UserVoucher::where('booking_id', $booking->id)
            ->where('status', 'applied')
            ->with('voucher')
            ->get();

        foreach ($userVouchers as $userVoucher) {
            if ($userVoucher->voucher) {
                $totalVoucherPrice += (float) $userVoucher->voucher->value;
            }
        }

        return $totalVoucherPrice;
    }

    /**
     * Cập nhật voucher_price trong booking một cách an toàn
     */
    public function updateVoucherPrice(Booking $booking, float $newVoucherPrice): void
    {
        $this->validationService->validateVoucherPrice($newVoucherPrice);
        
        $booking->update(['voucher_price' => $newVoucherPrice]);
        
        Log::info('Voucher price updated', [
            'booking_id' => $booking->id,
            'old_voucher_price' => $booking->getOriginal('voucher_price'),
            'new_voucher_price' => $newVoucherPrice,
        ]);
    }

    /**
     * Tính lại voucher price từ database và cập nhật
     */
    public function recalculateVoucherPrice(Booking $booking): float
    {
        $calculatedVoucherPrice = $this->calculateTotalVoucherPrice($booking);
        
        // Chỉ cập nhật nếu khác với giá trị hiện tại
        if (abs($calculatedVoucherPrice - (float)($booking->voucher_price ?? 0)) > 0.01) {
            $this->updateVoucherPrice($booking, $calculatedVoucherPrice);
        }
        
        return $calculatedVoucherPrice;
    }

    /**
     * Xử lý khi voucher bị remove do không tương thích
     */
    public function removeVoucherPrice(Booking $booking, float $voucherValue): void
    {
        $this->validationService->validateVoucherRemoval($booking, $voucherValue);
        
        $currentVoucherPrice = (float) ($booking->voucher_price ?? 0);
        $newVoucherPrice = max(0, $currentVoucherPrice - $voucherValue);
        
        $this->updateVoucherPrice($booking, $newVoucherPrice);
        
        Log::info('Voucher price removed due to incompatibility', [
            'booking_id' => $booking->id,
            'removed_value' => $voucherValue,
            'old_voucher_price' => $currentVoucherPrice,
            'new_voucher_price' => $newVoucherPrice,
        ]);
    }

    /**
     * Kiểm tra xem booking có voucher đã apply không
     */
    public function hasAppliedVouchers(Booking $booking): bool
    {
        $hasBookingVouchers = $booking->bookingVouchers()
            ->whereNotNull('applied_at')
            ->exists();
            
        $hasUserVouchers = UserVoucher::where('booking_id', $booking->id)
            ->where('status', 'applied')
            ->exists();
            
        return $hasBookingVouchers || $hasUserVouchers;
    }

    /**
     * Lấy danh sách voucher đã apply
     */
    public function getAppliedVouchers(Booking $booking): array
    {
        $vouchers = [];

        // Booking vouchers
        $bookingVouchers = BookingVoucher::where('apply_to_booking_id', $booking->id)->whereNotNull('applied_at')->with('voucher')->get();

        foreach ($bookingVouchers as $bookingVoucher) {
            if ($bookingVoucher->voucher) {
                $vouchers[] = $bookingVoucher;
            }
        }

        // User vouchers
        $userVouchers = UserVoucher::where('booking_id', $booking->id)
            ->where('status', 'applied')
            ->with('voucher')
            ->get();

        foreach ($userVouchers as $userVoucher) {
            if ($userVoucher->voucher) {
                $vouchers[] = $userVoucher;
            }
        }

        return $vouchers;
    }

    /**
     * Validate voucher price against subtotal
     */
    public function validateVoucherPriceAgainstSubtotal(float $voucherPrice, float $subtotal): void
    {
        $this->validationService->validateVoucherPriceAgainstSubtotal($voucherPrice, $subtotal);
    }
}