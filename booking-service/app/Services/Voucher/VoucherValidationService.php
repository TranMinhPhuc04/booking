<?php

namespace App\Services\Voucher;

use App\Models\Booking;
use App\Models\Voucher;
use App\Models\UserVoucher;
use App\Models\BookingVoucher;
use Illuminate\Support\Facades\Log;

class VoucherValidationService
{
    /**
     * Validate voucher price không âm
     */
    public function validateVoucherPrice(float $voucherPrice): void
    {
        if ($voucherPrice < 0) {
            throw new \InvalidArgumentException('Voucher price cannot be negative');
        }
    }

    /**
     * Validate voucher price không vượt quá subtotal
     */
    public function validateVoucherPriceAgainstSubtotal(float $voucherPrice, float $subtotal): void
    {
        $this->validateVoucherPrice($voucherPrice);
        
        if ($voucherPrice > $subtotal) {
            throw new \InvalidArgumentException('Voucher price cannot exceed subtotal');
        }
    }

    /**
     * Validate voucher có thể apply cho booking không
     */
    public function validateVoucherForBooking(Voucher $voucher, Booking $booking): array
    {
        $errors = [];

        // Kiểm tra voucher đã hết hạn chưa
        if ($voucher->isExpired()) {
            $errors[] = 'Voucher has expired';
        }

        // Kiểm tra voucher đã được sử dụng chưa
        if ($voucher->is_used) {
            $errors[] = 'Voucher has already been used';
        }

        // Kiểm tra voucher có active không
        if (!$voucher->isActive()) {
            $errors[] = 'Voucher is not active';
        }

        // Kiểm tra voucher có thể sử dụng với service groups không
        $serviceGroupIds = $booking->serviceBookings()
            ->with('service.serviceGroup')
            ->get()
            ->pluck('service.service_group_id')
            ->filter()
            ->toArray();

        if (!$voucher->canUseWithServiceGroups($serviceGroupIds)) {
            $errors[] = 'Voucher cannot be used with current services';
        }

        return $errors;
    }

    /**
     * Validate booking có thể nhận voucher không
     */
    public function validateBookingForVoucher(Booking $booking): array
    {
        $errors = [];

        // Kiểm tra booking có service bookings không
        if ($booking->serviceBookings()->count() === 0) {
            $errors[] = 'Booking has no services';
        }

        // Kiểm tra booking có active services không
        $activeServices = $booking->serviceBookings()
            ->whereNotIn('status_request', ['Rejected', 'Cancelled'])
            ->count();

        if ($activeServices === 0) {
            $errors[] = 'Booking has no active services';
        }

        // Kiểm tra booking đã có voucher chưa (nếu cần)
        $hasVouchers = $booking->bookingVouchers()->exists() || 
                      UserVoucher::where('booking_id', $booking->id)->exists();

        if ($hasVouchers) {
            $errors[] = 'Booking already has vouchers applied';
        }

        return $errors;
    }

    /**
     * Validate voucher removal operation
     */
    public function validateVoucherRemoval(Booking $booking, float $voucherValue): void
    {
        $currentVoucherPrice = (float) ($booking->voucher_price ?? 0);
        
        if ($voucherValue < 0) {
            throw new \InvalidArgumentException('Voucher value to remove cannot be negative');
        }
        
        if ($voucherValue > $currentVoucherPrice) {
            throw new \InvalidArgumentException('Cannot remove more voucher value than currently applied');
        }
    }

    /**
     * Validate service booking có thể tạo voucher không
     */
    public function validateServiceBookingForVoucher($serviceBooking): array
    {
        $errors = [];

        if (!$serviceBooking) {
            $errors[] = 'Service booking not found';
            return $errors;
        }

        if ($serviceBooking->status_request !== 'Done') {
            $errors[] = 'Service booking must be completed to create voucher';
        }

        if (!$serviceBooking->booking) {
            $errors[] = 'Service booking must belong to a booking';
        }

        if (!$serviceBooking->service) {
            $errors[] = 'Service booking must have a service';
        }

        // Kiểm tra đã có voucher cho service booking này chưa
        $existingVoucher = \App\Models\BookingVoucher::where('booking_service_id', $serviceBooking->id)->exists();
        if ($existingVoucher) {
            $errors[] = 'Voucher already exists for this service booking';
        }

        return $errors;
    }

    /**
     * Validate coupon creation
     */
    public function validateCouponCreation(Booking $booking, float $amount): void
    {
        if ($amount <= 0) {
            throw new \InvalidArgumentException('Coupon amount must be positive');
        }

        if (!$booking->phone) {
            throw new \InvalidArgumentException('Booking must have customer phone for coupon creation');
        }

      
    }

    /**
     * Log validation errors
     */
    public function logValidationErrors(string $operation, array $errors, array $context = []): void
    {
        if (!empty($errors)) {
            Log::warning("Voucher validation failed for {$operation}", [
                'errors' => $errors,
                'context' => $context,
            ]);
        }
    }
}