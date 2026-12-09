<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\UserVoucherService;
use App\Models\UserVoucher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class UserVoucherController extends Controller
{
    public function __construct(
        protected UserVoucherService $userVoucherService
    ) {}

    /**
     * Lấy tất cả voucher của user
     */
    public function index(Request $request)
    {
        try {
            $request->validate([
                'customer_phone' => 'required|string',
                'status' => 'nullable|string|in:available,used,expired',
            ]);

            $userVouchers = $this->userVoucherService->getUserVouchers(
                $request->customer_phone,
                $request->status
            );

            return response()->json([
                'success' => true,
                'data' => $userVouchers,
            ]);
        } catch (\Exception $e) {
            Log::error('Get user vouchers error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get user vouchers',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo voucher cho user
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'voucher_code' => 'required|string',
                'customer_phone' => 'required|string',
                'customer_id' => 'nullable|string',
                'metadata' => 'nullable|array',
            ]);

            $userVoucher = $this->userVoucherService->assignVoucherToUser(
                $request->voucher_code,
                $request->customer_phone,
                $request->customer_id
            );

            if (!$userVoucher) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không thể tạo voucher cho user. Voucher không tồn tại, đã hết hạn hoặc user đã có voucher này.',
                ], 400);
            }

            return response()->json([
                'success' => true,
                'message' => 'Voucher đã được tạo thành công cho user',
                'data' => $userVoucher->load(['voucher.serviceGroup']),
            ]);
        } catch (\Exception $e) {
            Log::error('Create user voucher error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to create user voucher',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Sử dụng voucher
     */
    public function use(Request $request)
    {
        try {
            $request->validate([
                'user_voucher_id' => 'required|string|exists:user_vouchers,id',
                'booking_id' => 'required|string|exists:bookings,id',
                'discount_amount' => 'nullable|numeric|min:0',
            ]);

            $success = $this->userVoucherService->useVoucher(
                $request->user_voucher_id,
                $request->booking_id,
                $request->discount_amount
            );

            if (!$success) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không thể sử dụng voucher. Voucher không available hoặc đã được sử dụng.',
                ], 400);
            }

            $userVoucher = UserVoucher::with(['voucher.serviceGroup', 'booking'])
                                    ->find($request->user_voucher_id);

            return response()->json([
                'success' => true,
                'message' => 'Voucher đã được sử dụng thành công',
                'data' => $userVoucher,
            ]);
        } catch (\Exception $e) {
            Log::error('Use user voucher error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to use user voucher',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Kiểm tra voucher có thể sử dụng không
     */
    public function check(Request $request)
    {
        try {
            $request->validate([
                'voucher_code' => 'required|string',
                'customer_phone' => 'required|string',
            ]);

            $voucher = \App\Models\Voucher::where('voucher_code', $request->voucher_code)->first();
            
            if (!$voucher) {
                return response()->json([
                    'success' => false,
                    'message' => 'Voucher không tồn tại',
                ], 404);
            }

            $canUse = $this->userVoucherService->canUseVoucher($voucher->id, $request->customer_phone);
            $userVoucher = $this->userVoucherService->getUserAvailableVoucher($voucher->id, $request->customer_phone);

            return response()->json([
                'success' => true,
                'data' => [
                    'voucher_code' => $request->voucher_code,
                    'customer_phone' => $request->customer_phone,
                    'can_use' => $canUse,
                    'user_voucher_id' => $userVoucher?->id,
                    'voucher_info' => [
                        'value' => $voucher->value,
                        'service_group_id' => $voucher->service_group_id,
                        'expired_at' => $voucher->end_date?->format('Y-m-d H:i:s'),
                    ],
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Check user voucher error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to check user voucher',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy thống kê voucher của user
     */
    public function stats(Request $request)
    {
        try {
            $request->validate([
                'customer_phone' => 'required|string',
            ]);

            $stats = $this->userVoucherService->getUserVoucherStats($request->customer_phone);

            return response()->json([
                'success' => true,
                'data' => $stats,
            ]);
        } catch (\Exception $e) {
            Log::error('Get user voucher stats error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get user voucher stats',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Chi tiết UserVoucher
     */
    public function show($id)
    {
        try {
            $userVoucher = UserVoucher::with(['voucher.serviceGroup', 'booking', 'customer'])
                                    ->findOrFail($id);

            return response()->json([
                'success' => true,
                'data' => $userVoucher,
            ]);
        } catch (\Exception $e) {
            Log::error('Get user voucher details error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get user voucher details',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}