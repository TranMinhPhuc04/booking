<?php

namespace App\Http\Controllers\Api\Coupon;

use App\Http\Controllers\Controller;
use App\Services\CouponService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class CouponController extends Controller
{
    protected $couponService;

    public function __construct(CouponService $couponService)
    {
        $this->couponService = $couponService;
    }

    /**
     * Lấy tất cả coupons
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $result = $this->couponService->getAllCoupons($request);
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy danh sách coupon: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy coupons theo số điện thoại (chỉ coupons chưa sử dụng)
     */
    public function getByPhone(Request $request): JsonResponse
    {
        $phone = $request->query('phone');
        
        if (!$phone) {
            return response()->json([
                'success' => false,
                'message' => 'Số điện thoại là bắt buộc'
            ], 400);
        }

        try {
            $result = $this->couponService->getCouponsByPhone($phone);
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy danh sách coupon: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy tất cả coupons theo số điện thoại (đã dùng + chưa dùng)
     */
    public function getAllByPhone(Request $request): JsonResponse
    {
        $phone = $request->query('phone');
        
        if (!$phone) {
            return response()->json([
                'success' => false,
                'message' => 'Số điện thoại là bắt buộc'
            ], 400);
        }

        try {
            $result = $this->couponService->getAllCouponsByPhone($phone);
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy danh sách coupon: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Áp dụng coupon cho booking
     */
    public function apply(Request $request): JsonResponse
    {
        $request->validate([
            'coupon_code' => 'required|string',
            'amount'      => 'required|numeric|min:0.01',
        ]);

        try {
            $result = $this->couponService->applyCoupon($request);
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi áp dụng coupon: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy chi tiết coupon theo mã
     */
    public function show(string $couponCode): JsonResponse
    {
        try {
            $result = $this->couponService->getCouponDetail($couponCode);
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy thông tin coupon: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Tạo coupon khi edit service booking (tự động)
     */
    public function createFromServiceEdit(Request $request, string $id): JsonResponse
    {
        $request->validate([
            'price' => 'required|numeric',
            'therapist_id' => 'required|string',
            'service_id' => 'required|string',
            'updated_by' => 'required|string'
        ]);

        try {
            $result = $this->couponService->createCouponFromServiceEdit(
                $id,
                $request->all()
            );
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi tạo coupon: ' . $e->getMessage()
            ], 500);
        }
    }

    public function destroy(string $id): \Illuminate\Http\JsonResponse
    {
        try {
            $result = $this->couponService->deleteCoupon($id);
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi xóa coupon: '.$e->getMessage(),
            ], 500);
        }
    }
}
