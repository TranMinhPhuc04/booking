<?php

namespace App\Services;

use Eds\EdsPackage\Services\BookingService;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Request;

class CouponService
{
    protected $bookingService;

    public function __construct(BookingService $bookingService)
    {
        $this->bookingService = $bookingService;
    }

    /**
     * Lấy tất cả coupons
     */
    public function getAllCoupons(Request $request): array
    {
        try {
            $result = $this->bookingService->getAllCoupons($request);
            return $result['data'];
        } catch (\Exception $e) {
            Log::error('Lỗi khi lấy tất cả coupons: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Lấy coupons theo số điện thoại (chỉ coupons chưa sử dụng)
     */
    public function getCouponsByPhone(string $phone): array
    {
        try {
            $result = $this->bookingService->getCouponsByPhone($phone);
            return $result['data'];
        } catch (\Exception $e) {
            Log::error('Lỗi khi lấy coupons theo phone: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Lấy tất cả coupons theo số điện thoại (đã dùng + chưa dùng)
     */
    public function getAllCouponsByPhone(string $phone): array
    {
        try {
            $result = $this->bookingService->getAllCouponsByPhone($phone);
            return $result['data'];
        } catch (\Exception $e) {
            Log::error('Lỗi khi lấy tất cả coupons theo phone: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Áp dụng coupon (truyền nguyên Request)
     */
    public function applyCoupon(Request $request): array
    {
        try {
            $result = $this->bookingService->applyCoupon($request);
            return $result['data'];
        } catch (\Exception $e) {
            Log::error('Lỗi khi áp dụng coupon: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Lấy chi tiết coupon theo mã
     */
    public function getCouponDetail(string $couponCode): array
    {
        try {
            $result = $this->bookingService->getCouponDetail($couponCode);
            return $result['data'];
        } catch (\Exception $e) {
            Log::error('Lỗi khi lấy chi tiết coupon: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Tạo coupon khi edit service booking (tự động)
     */
    public function createCouponFromServiceEdit(string $serviceBookingId, array $data): array
    {
        try {
            $result = $this->bookingService->editServiceBooking($serviceBookingId, $data);
            return $result['data'];
        } catch (\Exception $e) {
            Log::error('Lỗi khi tạo coupon từ service edit: ' . $e->getMessage());
            throw $e;
        }
    }

    public function deleteCoupon(string $id): array
    {
        try {
            $result = $this->bookingService->deleteCoupon($id);
            return $result['data'];
        } catch (\Exception $e) {
            Log::error('Lỗi khi xóa coupon: '.$e->getMessage());
            throw $e;
        }
    }
}
