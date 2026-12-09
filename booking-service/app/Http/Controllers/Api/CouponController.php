<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class CouponController extends Controller
{
    /**
     * Lấy tất cả coupons theo tenant
     */
       public function index(Request $request)
    {
        try {
            $tenantId = \Eds\EdsPackage\Models\Tenant::current()->id ?? null;
            $page     = max(1, (int) $request->query('page', 1));
            $perPage  = max(1, min(100, (int) $request->query('per_page', 20)));

            $paginator = Coupon::where('tenant_id', $tenantId)
                ->orderBy('created_at', 'desc')
                ->paginate($perPage, ['*'], 'page', $page);

            $paginator->setCollection(
                $paginator->getCollection()->map(function ($coupon) {
                    return [
                        'id' => $coupon->id,
                        'coupon_code' => $coupon->coupon_code,
                        'amount' => (float) $coupon->amount,
                        'customer_name' => $coupon->customer_name,
                        'customer_phone' => $coupon->customer_phone,
                        'customer_email' => $coupon->customer_email,
                        'reason' => $coupon->reason,
                        'status' => $coupon->status,
                        'created_at' => optional($coupon->created_at)->format('Y-m-d H:i:s'),
                        'expired_at' => optional($coupon->expired_at)->format('Y-m-d H:i:s'),
                        'used_at' => optional($coupon->used_at)->format('Y-m-d H:i:s'),
                        'is_available' => $coupon->isAvailable(),
                        'is_used' => $coupon->isUsed(),
                    ];
                })
            );

            return response()->json([
                'success' => true,
                'coupons' => $paginator->items(),
                'pagination' => [
                    'current_page' => $paginator->currentPage(),
                    'per_page'     => $paginator->perPage(),
                    'total'        => $paginator->total(),
                    'last_page'    => $paginator->lastPage(),
                ],
                'page_total_amount' => collect($paginator->items())->sum('amount'),
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy danh sách coupon: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy danh sách coupons của khách hàng theo số điện thoại và tenant
     */
public function getCouponsByPhone(Request $request)
{
    try {
        // 1) Validate
        $data = $request->validate(['phone' => 'required|string']);
        $rawPhone = trim($data['phone']);

        // 2) Chuẩn hoá & sinh biến thể so khớp
        $normalized = $this->normalizeAuPhone($rawPhone); // +61166626734
        $variants   = $this->phoneVariants($rawPhone, $normalized);

        // 3) Lấy tenant an toàn
        $tenantId = \Eds\EdsPackage\Models\Tenant::current()->id
            ?? $request->header('X-Tenant-ID');

        if (!$tenantId) {
            return response()->json([
                'success' => false,
                'error'   => 'tenant_not_set',
                'message' => 'Thiếu Tenant. Gửi header X-Tenant-ID hoặc dùng middleware set Tenant::current().',
            ], 400);
        }

        // 4) Query – chỉ coupon active, chưa dùng; so khớp nhiều biến thể số ĐT
        $coupons = \App\Models\Coupon::query()
            ->where('tenant_id', $tenantId)
            ->where('status', 'active')
            ->whereNull('used_at')
            ->where(function ($q) use ($variants) {
                foreach ($variants as $v) {
                    $q->orWhere('customer_phone', $v);
                }
            })
            ->orderByDesc('created_at')
            ->get()
            ->map(function ($c) {
                return [
                    'id'             => $c->id,
                    'coupon_code'    => $c->coupon_code,
                    'amount'         => (float) $c->amount,
                    'customer_name'  => $c->customer_name,
                    'customer_phone' => $c->customer_phone,
                    'customer_email' => $c->customer_email,
                    'reason'         => $c->reason,
                    'status'         => $c->status,
                    'created_at'     => optional($c->created_at)->format('Y-m-d H:i:s'),
                    'expired_at'     => optional($c->expired_at)->format('Y-m-d H:i:s'),
                    // Chỉ check đã dùng hay chưa, đúng yêu cầu “không check expire”
                    'is_available'   => is_null($c->used_at) && $c->status === 'active',
                    'is_used'        => !is_null($c->used_at),
                ];
            });

        return response()->json([
            'success'               => true,
            'coupons'               => $coupons,
            'total_count'           => $coupons->count(),
            'total_available_amount'=> $coupons->sum('amount'),
            'total_used_amount'     => 0,
        ]);

    } catch (\Illuminate\Validation\ValidationException $e) {
        return response()->json([
            'success' => false,
            'error'   => 'validation_failed',
            'details' => $e->errors(),
        ], 422);
    } catch (\Throwable $e) {
        \Log::error('getCouponsByPhone failed', ['e' => $e->getMessage()]);
        return response()->json([
            'success' => false,
            'error'   => 'server_error',
            'message' => $e->getMessage(),
        ], 500);
    }
}

/**
 * Chuẩn hoá số AU về E.164 (+61…) đơn giản, không cần lib.
 * Ví dụ: "61166626734" -> "+61166626734", "0166626734" -> "+61166626734"
 */
private function normalizeAuPhone(string $phone): string
{
    $digits = preg_replace('/\D+/', '', $phone);  // giữ chữ số
    if (str_starts_with($digits, '61')) {
        return '+' . $digits;
    }
    if (str_starts_with($digits, '0')) {
        return '+61' . substr($digits, 1);
    }
    return '+61' . $digits;
}

/** Sinh các biến thể để so khớp trong DB */
private function phoneVariants(string $raw, string $normalized): array
{
    $digits = preg_replace('/\D+/', '', $raw);
    return array_values(array_unique([
        $normalized,          // +6112345678
        ltrim($normalized,'+'), // 6112345678
        $digits,                // 012345678 hoặc 6112345678
        '+' . $digits,          // +6112345678
    ]));
}

    /**
     * Áp dụng coupon vào booking mới (check tenant)
     */
       /**
     * Trừ tiền trực tiếp vào coupon (không đụng booking)
     * Body: { coupon_code: string, amount: number }
     */
    public function applyCoupon(Request $request)
    {
        try {
            $validated = $request->validate([
                'coupon_code' => 'required|string',
                'amount'      => 'required|numeric|min:0.01',
            ]);

            $tenantId = \Eds\EdsPackage\Models\Tenant::current()->id ?? null;

            // Lấy coupon active còn hiệu lực (chưa dùng)
            $coupon = Coupon::where('coupon_code', $validated['coupon_code'])
                ->where('tenant_id', $tenantId)
                ->where('status', 'active')
                ->whereNull('used_at')
                ->first();

            if (!$coupon) {
                return response()->json([
                    'success' => false,
                    'message' => 'Coupon không hợp lệ hoặc đã được sử dụng',
                ], 400);
            }

            $deduct = (float) $validated['amount'];
            $current = (float) $coupon->amount;

            if ($deduct > $current) {
                return response()->json([
                    'success' => false,
                    'message' => 'Số tiền trừ vượt quá giá trị coupon',
                    'coupon_amount' => $current,
                    'requested_deduct' => $deduct,
                ], 400);
            }

            $remaining = round($current - $deduct, 2);

            if ($remaining <= 0) {
                // Trừ hết -> đánh dấu used
                $coupon->update([
                    'amount'  => 0,
                    'status'  => 'used',
                    'used_at' => now(),
                ]);
            } else {
                // Còn dư -> giữ active
                $coupon->update([
                    'amount' => $remaining,
                ]);
            }

            \Log::info('Coupon deducted', [
                'coupon_code' => $coupon->coupon_code,
                'deducted'    => $deduct,
                'remaining'   => $remaining,
                'tenant_id'   => $tenantId,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Đã trừ tiền vào coupon',
                'coupon'  => [
                    'coupon_code' => $coupon->coupon_code,
                    'amount'      => $coupon->amount,
                    'status'      => $coupon->status,
                    'used_at'     => $coupon->used_at?->format('Y-m-d H:i:s'),
                ],
                // preview cho FE nếu cần hiển thị
                'deducted'  => $deduct,
                'remaining' => $coupon->amount,
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors'  => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Apply coupon error', [
                'error' => $e->getMessage(),
                'data'  => $request->all(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to apply coupon',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }
    /**
     * Lấy thông tin chi tiết coupon (check tenant)
     */
    public function getCouponDetails(Request $request, $couponCode)
    {
        try {
            $tenantId = \Eds\EdsPackage\Models\Tenant::current()->id ?? null;
            
            $coupon = Coupon::where('coupon_code', $couponCode)
                ->where('tenant_id', $tenantId)
                ->first();

            if (!$coupon) {
                return response()->json([
                    'success' => false,
                    'message' => 'Coupon không tồn tại',
                ], 404);
            }

            return response()->json([
                'success' => true,
                'coupon' => [
                    'id' => $coupon->id,
                    'coupon_code' => $coupon->coupon_code,
                    'amount' => $coupon->amount,
                    'customer_name' => $coupon->customer_name,
                    'customer_phone' => $coupon->customer_phone,
                    'customer_email' => $coupon->customer_email,
                    'reason' => $coupon->reason,
                    'status' => $coupon->status,
                    'expired_at' => $coupon->expired_at->format('Y-m-d H:i:s'),
                    'used_at' => $coupon->used_at?->format('Y-m-d H:i:s'),
                    'is_available' => $coupon->isAvailable(), // Chỉ check used, không check expired
                    'is_used' => $coupon->isUsed(),
                ],
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get coupon details error', [
                'error' => $e->getMessage(),
                'coupon_code' => $couponCode,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get coupon details',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy tất cả coupons của khách hàng theo tenant (bao gồm đã sử dụng)
     */
    public function getAllCouponsByPhone(Request $request)
    {
        try {
            $phone = $request->validate(['phone' => 'required|string'])['phone'];
            $tenantId = \Eds\EdsPackage\Models\Tenant::current()->id ?? null;
            
            $coupons = Coupon::where('customer_phone', $phone)
                ->where('tenant_id', $tenantId)
                ->orderBy('created_at', 'desc')
                ->get()
                ->map(function ($coupon) {
                    return [
                        'id' => $coupon->id,
                        'coupon_code' => $coupon->coupon_code,
                        'amount' => $coupon->amount,
                        'customer_name' => $coupon->customer_name,
                        'reason' => $coupon->reason,
                        'status' => $coupon->status,
                        'created_at' => $coupon->created_at->format('Y-m-d H:i:s'),
                        'used_at' => $coupon->used_at?->format('Y-m-d H:i:s'),
                        'is_available' => $coupon->isAvailable(),
                        'is_used' => $coupon->isUsed(),
                    ];
                });

            $availableCoupons = $coupons->where('is_available', true);
            $usedCoupons = $coupons->where('is_used', true);

            return response()->json([
                'success' => true,
                'all_coupons' => $coupons,
                'available_coupons' => $availableCoupons,
                'used_coupons' => $usedCoupons,
                'total_available_amount' => $availableCoupons->sum('amount'),
                'total_used_amount' => $usedCoupons->sum('amount'),
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get all coupons by phone error', [
                'error' => $e->getMessage(),
                'phone' => $request->phone ?? null,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get coupons',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function destroy($id)
    {
        try {
            $tenantId = \Eds\EdsPackage\Models\Tenant::current()->id ?? null;

            $coupon = \App\Models\Coupon::where('id', $id)
                ->where('tenant_id', $tenantId)
                ->first();

            if (!$coupon) {
                return response()->json(['success' => false, 'message' => 'Coupon không tồn tại'], 404);
            }
            if (!is_null($coupon->used_at) || $coupon->status === 'used') {
                return response()->json(['success' => false, 'message' => 'Không thể xóa coupon đã sử dụng'], 400);
            }

            $coupon->delete();

            return response()->json(['success' => true, 'message' => 'Đã xóa coupon', 'deleted_id' => $id], 200);
        } catch (\Throwable $e) {
            return response()->json(['success' => false, 'message' => 'Xóa coupon thất bại', 'error' => $e->getMessage()], 500);
        }
    }
}
