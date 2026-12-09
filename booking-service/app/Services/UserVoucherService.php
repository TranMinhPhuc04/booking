<?php

namespace App\Services;

use App\Models\UserVoucher;
use App\Models\Voucher;
use App\Models\Booking;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class UserVoucherService
{
    /**
     * Tạo UserVoucher cho user
     */
    public function createUserVoucher(string $voucherId, string $customerPhone, string $customerId = null, array $metadata = []): UserVoucher
    {
        return UserVoucher::create([
            'id' => Str::uuid(),
            'voucher_id' => $voucherId,
            'customer_phone' => $customerPhone,
            'customer_id' => $customerId,
            'status' => 'available',
            'metadata' => $metadata,
        ]);
    }

    /**
     * Kiểm tra user đã có voucher này chưa
     */
    public function hasUserVoucher(string $voucherId, string $customerPhone): bool
    {
        return UserVoucher::where('voucher_id', $voucherId)
                         ->where('customer_phone', $customerPhone)
                         ->exists();
    }

    /**
     * Lấy UserVoucher available của user
     */
    public function getUserAvailableVoucher(string $voucherId, string $customerPhone): ?UserVoucher
    {
        return UserVoucher::where('voucher_id', $voucherId)
                         ->where('customer_phone', $customerPhone)
                         ->available()
                         ->first();
    }

    /**
     * Lấy tất cả voucher của user
     */
    public function getUserVouchers(string $customerPhone, string $status = null): \Illuminate\Database\Eloquent\Collection
    {
        $query = UserVoucher::byPhone($customerPhone)
                           ->with(['voucher.serviceGroup', 'booking']);

        if ($status) {
            $query->where('status', $status);
        }

        return $query->get();
    }

    /**
     * Sử dụng voucher
     */
    public function useVoucher(string $userVoucherId, string $bookingId, float $discountAmount = null): bool
    {
        try {
            $userVoucher = UserVoucher::findOrFail($userVoucherId);

            if (!$userVoucher->isAvailable()) {
                return false;
            }

            $userVoucher->markAsUsed($bookingId, $discountAmount);

            // Cập nhật booking
            $booking = Booking::findOrFail($bookingId);
            $booking->update([
                'voucher_price' => $userVoucher->discount_amount,
                'balance' => max(0, $booking->balance - $userVoucher->discount_amount),
            ]);

            Log::info('UserVoucher used', [
                'user_voucher_id' => $userVoucherId,
                'booking_id' => $bookingId,
                'discount_amount' => $userVoucher->discount_amount,
            ]);

            return true;
        } catch (\Exception $e) {
            Log::error('Failed to use UserVoucher', [
                'user_voucher_id' => $userVoucherId,
                'booking_id' => $bookingId,
                'error' => $e->getMessage(),
            ]);
            return false;
        }
    }

    /**
     * Kiểm tra voucher có thể sử dụng không
     */
    public function canUseVoucher(string $voucherId, string $customerPhone): bool
    {
        $voucher = Voucher::find($voucherId);
        
        if (!$voucher || $voucher->isExpired()) {
            return false;
        }

        // Kiểm tra user đã có voucher này chưa
        if (!$this->hasUserVoucher($voucherId, $customerPhone)) {
            return false;
        }

        // Kiểm tra có voucher available không
        $userVoucher = $this->getUserAvailableVoucher($voucherId, $customerPhone);
        
        return $userVoucher !== null;
    }

    /**
     * Tạo voucher cho user từ voucher template
     */
    public function assignVoucherToUser(string $voucherCode, string $customerPhone, string $customerId = null): ?UserVoucher
    {
        $voucher = Voucher::where('voucher_code', $voucherCode)->first();
        
        if (!$voucher || $voucher->isExpired()) {
            return null;
        }

        // Kiểm tra user đã có voucher này chưa
        if ($this->hasUserVoucher($voucher->id, $customerPhone)) {
            return null;
        }

        return $this->createUserVoucher($voucher->id, $customerPhone, $customerId);
    }

    /**
     * Lấy thống kê voucher của user
     */
    public function getUserVoucherStats(string $customerPhone): array
    {
        $userVouchers = UserVoucher::byPhone($customerPhone)->get();

        return [
            'total_vouchers' => $userVouchers->count(),
            'available_vouchers' => $userVouchers->where('status', 'available')->count(),
            'used_vouchers' => $userVouchers->where('status', 'used')->count(),
            'expired_vouchers' => $userVouchers->where('status', 'expired')->count(),
            'total_discount_used' => $userVouchers->where('status', 'used')->sum('discount_amount'),
        ];
    }

    /**
     * Đánh dấu voucher hết hạn
     */
    public function markExpiredVouchers(): int
    {
        $expiredVouchers = UserVoucher::available()
                                    ->whereHas('voucher', function ($query) {
                                        $query->where('end_date', '<', now());
                                    })
                                    ->get();

        $count = 0;
        foreach ($expiredVouchers as $userVoucher) {
            $userVoucher->markAsExpired();
            $count++;
        }

        return $count;
    }
}
