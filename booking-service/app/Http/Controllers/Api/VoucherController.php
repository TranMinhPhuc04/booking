<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\EVoucherService;
use App\Services\Voucher\VoucherValidator;
use Illuminate\Support\Facades\DB;
use App\Models\BookingVoucher;
use App\Models\UserVoucher;
use App\Models\Voucher;
use App\Models\Booking;
use App\Models\ServiceGroup;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class VoucherController extends Controller
{
    public function __construct(
        protected EVoucherService $eVoucherService
    ) {}

    /**
     * Lấy danh sách vouchers (cho staff)
     */
    public function index(Request $request)
    {
        try {
            $filters = $request->only([
                'is_used',
                'is_sent', 
                'location_id',
                'date_from',
                'date_to'
            ]);

            $perPage = (int) ($request->input('per_page') ?? 15);
            $page    = (int) ($request->input('page') ?? 1);

            $paginator = $this->eVoucherService->getVouchersList($filters, $perPage, $page);

            return response()->json([
                'success' => true,
                'data' => $paginator->items(),
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'per_page'     => $paginator->perPage(),
                    'total'        => $paginator->total(),
                    'last_page'    => $paginator->lastPage(),
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Voucher list error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get vouchers list',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy thống kê vouchers
     */
    public function stats(Request $request)
    {
        try {
            $filters = $request->only(['location_id']);
            $stats = $this->eVoucherService->getVoucherStats($filters);

            return response()->json([
                'success' => true,
                'data' => $stats,
            ]);
        } catch (\Exception $e) {
            Log::error('Voucher stats error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get voucher stats',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Kiểm tra voucher có hợp lệ không
     */
    public function validate(Request $request)
    {
        try {
            $request->validate([
                'voucher_code' => 'required|string',
            ]);

            $voucher = $this->eVoucherService->getVoucherByCode($request->voucher_code);

            if (!$voucher) {
                return response()->json([
                    'success' => false,
                    'message' => 'Voucher không tồn tại',
                ], 404);
            }

            $customerPhone = $request->input('customer_phone');
            $isValid = $this->eVoucherService->isValidVoucher($voucher, $customerPhone);

            return response()->json([
                'success' => true,
                'data' => [
                    'is_valid' => $isValid,
                    'voucher' => $isValid ? [
                        'code' => $voucher->voucher_code,
                        'value' => $voucher->value,
                        'apply_rule' => $voucher->voucher_apply_rule,
                        'service_group_id' => $voucher->service_group_id,
                        'expired_at' => $voucher->end_date->format('Y-m-d H:i:s'),
                    ] : null,
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Voucher validation error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to validate voucher',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Áp dụng voucher cho booking (nhận mảng voucher codes và sdt)
     */
    public function apply(Request $request)
    {
        $request->validate([
            'voucher_codes'   => 'required|array|min:0',
            'voucher_codes.*' => 'required|string',
            'customer_phone'  => 'required|string',
            'booking_id'      => 'required|string|exists:bookings,id',
        ]);

        $tenantId      = Tenant::current()->id;
        $voucherCodes  = array_map(fn($c) => Str::upper(trim($c)), $request->voucher_codes);
        $customerPhone = trim($request->customer_phone);
        $bookingId     = $request->booking_id;

        $booking = Booking::where('id', $bookingId)
                        ->where('tenant_id', $tenantId)
                        ->firstOrFail();

        DB::beginTransaction();

        try {
            // --- Step 1: Lấy vouchers đang applied ---
            $appliedBookingVouchers = BookingVoucher::where('apply_to_booking_id', $bookingId)->get();
            $appliedUserVouchers    = UserVoucher::where('booking_id', $bookingId)->where('status', 'applied')->get();

            $currentAppliedCodes = collect()
                ->merge($appliedBookingVouchers->map(fn($bv) => $bv->voucher->voucher_code))
                ->merge($appliedUserVouchers->map(fn($uv) => $uv->voucher->voucher_code))
                ->toArray();

            // --- Step 2: Xác định vouchers cần remove / add ---
            $toRemove = array_diff($currentAppliedCodes, $voucherCodes);
            $toAdd    = array_diff($voucherCodes, $currentAppliedCodes);

            // --- Step 3: Remove vouchers không còn trong list ---
            foreach ($toRemove as $code) {
                $voucher = Voucher::where('voucher_code', $code)->where('tenant_id', $tenantId)->first();
                if (!$voucher) continue;

                if ($voucher->isBookingVoucher()) {
                    BookingVoucher::where('voucher_id', $voucher->id)
                        ->where('apply_to_booking_id', $bookingId)
                        ->update([
                            'apply_to_booking_id' => null,
                            'applied_at' => null,
                        ]);
                } else {
                    UserVoucher::where('voucher_id', $voucher->id)
                        ->where('booking_id', $bookingId)
                        ->update([
                            'status' => 'available',
                            'booking_id' => null,
                            'applied_at' => null,
                        ]);
                }
            }

            // --- Step 4: Add vouchers mới ---
            $appliedVouchers = [];
            foreach ($toAdd as $code) {
                $voucher = Voucher::where('voucher_code', $code)
                                ->where('tenant_id', $tenantId)
                                ->lockForUpdate()
                                ->firstOrFail();

                if (!$voucher->isActive()) {
                    throw new \Exception("Voucher {$code} is not active");
                }

                if ($voucher->isBookingVoucher()) {
                    $bookingVoucher = BookingVoucher::where('voucher_id', $voucher->id)
                                                    ->where('customer_phone', $customerPhone)
                                                    ->lockForUpdate()
                                                    ->firstOrFail();

                    $bookingVoucher->update([
                        'apply_to_booking_id' => $bookingId,
                        'applied_at'          => now(),
                    ]);
                    $voucher->update(['applied_at' => now()]);
                } else {
                    $userVoucher = UserVoucher::firstOrCreate([
                        'voucher_id'     => $voucher->id,
                        'customer_phone' => $customerPhone,
                    ]);

                    $userVoucher->update([
                        'status'      => 'applied',
                        'booking_id'  => $bookingId,
                        'applied_at'  => now(),
                        'discount_amount' => $voucher->value,
                    ]);
                }

                $appliedVouchers[] = [
                    'voucher_code' => $code,
                    'value'        => $voucher->value,
                    'applied_at'   => now()->toDateTimeString(),
                ];
            }

            // --- Step 5: Recalculate booking total ---
            $activeVouchers = Voucher::whereIn('voucher_code', $voucherCodes)->get();
            $totalDiscountVoucher = $activeVouchers->sum('value');

            $newTotalBill   = max(0, $booking->total_bill - $totalDiscountVoucher);
            $clampedDeposit = min((float) $booking->deposit_amount, (float) $newTotalBill);
            $newBalance     = max(0, $newTotalBill - $clampedDeposit);

            $booking->update([
                'total_bill'    => $newTotalBill,
                'voucher_price' => $totalDiscountVoucher,
                'deposit_amount'=> $clampedDeposit,
                'balance'       => $newBalance,
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Voucher sync completed',
                'data' => [
                    'booking_id'       => $bookingId,
                    'customer_phone'   => $customerPhone,
                    'applied_vouchers' => $appliedVouchers,
                    'total_discount'   => $totalDiscountVoucher,
                ]
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to apply vouchers',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }


    /**
     * Lấy voucher theo ID
     */
    public function show($id)
    {
        try {
            $voucher = Voucher::with(['bookingVouchers.booking.location', 'bookingVouchers.customer', 'serviceGroup'])
                             ->findOrFail($id);

            return response()->json([
                'success' => true,
                'data' => $voucher,
            ]);
        } catch (\Exception $e) {
            Log::error('Voucher show error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get voucher details',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Kiểm tra số điện thoại đã sử dụng voucher chưa
     */
    public function checkPhoneUsage(Request $request)
    {
        try {
            $request->validate([
                'voucher_code' => 'required|string',
                'customer_phone' => 'required|string',
            ]);

            $voucher = Voucher::where('voucher_code', $request->voucher_code)->first();
            
            if (!$voucher) {
                return response()->json([
                    'success' => false,
                    'message' => 'Voucher không tồn tại',
                ], 404);
            }

            // Kiểm tra số điện thoại đã sử dụng voucher này chưa
            $existingUsage = \App\Models\BookingVoucher::where('voucher_id', $voucher->id)
                                                      ->where('customer_phone', $request->customer_phone)
                                                      ->whereNotNull('applied_at')
                                                      ->first();

            $isValid = $this->eVoucherService->isValidVoucher($voucher, $request->customer_phone);

            return response()->json([
                'success' => true,
                'data' => [
                    'voucher_code' => $request->voucher_code,
                    'customer_phone' => $request->customer_phone,
                    'is_valid' => $isValid,
                    'already_used' => $existingUsage ? true : false,
                    'used_at' => $existingUsage?->applied_at?->format('Y-m-d H:i:s'),
                    'can_use' => $isValid && !$existingUsage,
                ],
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Check phone usage error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to check phone usage',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy thông tin voucher nhanh theo mã voucher và service group ID (cải thiện)
     * service_groups là optional - chỉ check nếu có cung cấp
     */
    public function getVoucherRequest(Request $request, VoucherValidator $voucherValidator)
    {
        try {
            $request->validate([
                'voucher_codes' => 'required|array|min:1|max:10',
                'voucher_codes.*' => 'required|string|max:50',
                'customer_phone' => 'required|string|regex:/^[0-9+\-\s()]+$/|min:10|max:15',
                'service_groups' => 'sometimes|array|max:20',
                'service_groups.*.id' => 'required|string|exists:service_groups,id',
                'service_groups.*.service_ids' => 'sometimes|array|max:50',
                'service_groups.*.service_ids.*' => 'required|string|uuid|exists:services,id',
            ]);

            // Chuyển tất cả voucher codes thành chữ HOA và loại bỏ khoảng trắng
            $voucherCodes = array_map(fn($code) => Str::upper(trim($code)), $request->voucher_codes);
            $serviceGroups = $request->service_groups ?? [];
            $customerPhone = trim($request->customer_phone);

            // Lấy tất cả vouchers theo codes với eager loading
            $tenantId = Tenant::current()->id;
            $vouchers = Voucher::with(['bookingVouchers' => function($query) use ($customerPhone) {
                $query->where('customer_phone', $customerPhone);
            }])
            ->whereIn('voucher_code', $voucherCodes)
            ->where('tenant_id', $tenantId)
            ->get();

            // Tạo map để tìm kiếm nhanh
            $voucherMap = $vouchers->keyBy('voucher_code');
            $voucherData = [];

            foreach ($voucherCodes as $voucherCode) {
                $voucher = $voucherMap->get($voucherCode);
                
                if (!$voucher) {
                    $voucherData[] = [
                        'voucher_code' => $voucherCode,
                        'can_use' => false,
                        'reason' => 'Voucher does not exist'
                    ];
                    continue;
                }

                $voucherData[] = $voucherValidator->validate($voucher, $customerPhone, $serviceGroups);
            }
            $voucherCollection = collect($voucherData);
            return response()->json([
                'success' => true,
                'message' => 'Voucher request processed successfully',
                'data' => [
                    'customer_phone' => $customerPhone,
                    'service_groups' => $serviceGroups,
                    'vouchers' => $voucherData,
                    'summary' => [
                        'total' => $voucherCollection->count(),
                        'usable' => $voucherCollection->where('can_use', true)->count(),
                        'unusable' => $voucherCollection->where('can_use', false)->count(),
                        'expired' => $voucherCollection->where('is_expired', true)->count(),
                        'already_used' => $voucherCollection->where('phone_used_this_voucher', true)->count(),
                        'booking_voucher_used' => $voucherCollection->where('used_booking_voucher', true)->count(),
                        'not_found' => collect($voucherCodes)->diff($voucherMap->keys())->count(),
                    ],
                ],
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Get voucher request error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get voucher request',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Xóa voucher khỏi booking (hủy áp dụng voucher)
     */
    public function deleteVoucherbyBookingId(Request $request)
    {
        try {
            $request->validate([
                'booking_id' => 'required|string|exists:bookings,id',
                'voucher_codes' => 'required|array|min:1|max:10',
                'voucher_codes.*' => 'required|string|max:50',
            ]);

            $voucherCodes = array_map(fn($code) => Str::upper(trim($code)), $request->voucher_codes);
            $bookingId = $request->booking_id;
            $tenantId = Tenant::current()->id;

            // Kiểm tra booking có tồn tại và thuộc tenant không
            $booking = Booking::where('id', $bookingId)
                            ->where('tenant_id', $tenantId)
                            ->first();

            if (!$booking) {
                return response()->json([
                    'success' => false,
                    'message' => 'Booking not found',
                    'error' => 'The specified booking does not exist or does not belong to this tenant',
                ], 404);
            }

            DB::beginTransaction();

            try {
                $removedVouchers = [];
                $totalDiscountRemoved = 0;

                foreach ($voucherCodes as $voucherCode) {
                    Log::info('Processing voucher removal', [
                        'voucher_code' => $voucherCode,
                        'tenant_id' => $tenantId,
                        'booking_id' => $bookingId
                    ]);

                    $voucher = Voucher::where('voucher_code', $voucherCode)
                                    ->where('tenant_id', $tenantId)
                                    ->first();

                    if (!$voucher) {
                        Log::warning('Voucher not found', [
                            'voucher_code' => $voucherCode,
                            'tenant_id' => $tenantId,
                            'booking_id' => $bookingId
                        ]);
                        continue; // Bỏ qua nếu voucher không tồn tại
                    }

                    Log::info('Voucher found', [
                        'voucher_id' => $voucher->id,
                        'voucher_code' => $voucher->voucher_code,
                        'is_booking_voucher' => $voucher->isBookingVoucher(),
                        'value' => $voucher->value
                    ]);

                    $removed = false;

                    if ($voucher->isBookingVoucher()) {
                        // Xử lý BookingVoucher
                        Log::info('Processing BookingVoucher removal', [
                            'voucher_id' => $voucher->id,
                            'booking_id' => $bookingId
                        ]);

                        $bookingVoucher = BookingVoucher::where('voucher_id', $voucher->id)
                                                        ->where('apply_to_booking_id', $bookingId)
                                                        ->first();

                        if ($bookingVoucher) {
                            $bookingVoucher->update([
                                'apply_to_booking_id' => null,
                                'applied_at' => null,
                            ]);
                            $removed = true;
                            Log::info('BookingVoucher removed', [
                                'voucher_id' => $voucher->id,
                                'voucher_code' => $voucherCode,
                                'booking_id' => $bookingId
                            ]);
                        } else {
                            Log::warning('BookingVoucher not found for removal', [
                                'voucher_id' => $voucher->id,
                                'voucher_code' => $voucherCode,
                                'booking_id' => $bookingId
                            ]);
                        }
                    } else {
                        // Xử lý UserVoucher
                        Log::info('Processing UserVoucher removal', [
                            'voucher_id' => $voucher->id,
                            'booking_id' => $bookingId
                        ]);

                        $userVoucher = UserVoucher::where('voucher_id', $voucher->id)
                                                 ->where('booking_id', $bookingId)
                                                 ->where('status', 'applied')
                                                 ->first();

                        if ($userVoucher) {
                            $userVoucher->forceDelete();
                            $removed = true;
                            Log::info('UserVoucher removed', [
                                'voucher_id' => $voucher->id,
                                'voucher_code' => $voucherCode,
                                'booking_id' => $bookingId
                            ]);
                        } else {
                            Log::warning('UserVoucher not found for removal', [
                                'voucher_id' => $voucher->id,
                                'voucher_code' => $voucherCode,
                                'booking_id' => $bookingId
                            ]);
                        }
                    }

                    if ($removed) {
                        $removedVouchers[] = [
                            'voucher_code' => $voucherCode,
                            'value' => $voucher->value,
                            'removed_at' => now()->toDateTimeString(),
                        ];
                        $totalDiscountRemoved += $voucher->value;
                    }
                }

                // Cập nhật lại tổng tiền booking sau khi xóa voucher
                if ($totalDiscountRemoved > 0) {
                    Log::info('Updating booking finance after voucher removal', [
                        'booking_id' => $bookingId,
                        'total_discount_removed' => $totalDiscountRemoved,
                        'current_total_bill' => $booking->total_bill,
                        'current_voucher_price' => $booking->voucher_price,
                        'current_balance' => $booking->balance,
                    ]);

                    $oldTotalBill = $booking->total_bill;
                    $oldVoucherPrice = $booking->voucher_price;
                    $oldBalance = $booking->balance;
                    
                    $newTotalBill = $booking->total_bill + $totalDiscountRemoved;
                    $clampedDeposit = min((float) $booking->deposit_amount, (float) $newTotalBill);
                    $newBalance = max(0, $newTotalBill - $clampedDeposit);
                    $newVoucherPrice = max(0, $booking->voucher_price - $totalDiscountRemoved);

                    $booking->update([
                        'total_bill' => $newTotalBill,
                        'voucher_price' => $newVoucherPrice,
                        'deposit_amount' => $clampedDeposit,
                        'balance' => $newBalance,
                    ]);

                    Log::info('Booking finance updated after voucher removal', [
                        'booking_id' => $bookingId,
                        'total_discount_removed' => $totalDiscountRemoved,
                        'old_total_bill' => $oldTotalBill,
                        'new_total_bill' => $newTotalBill,
                        'old_voucher_price' => $oldVoucherPrice,
                        'new_voucher_price' => $newVoucherPrice,
                        'old_balance' => $oldBalance,
                        'new_balance' => $newBalance,
                    ]);
                }

                DB::commit();

                $response = [
                    'success' => true,
                    'message' => 'Vouchers removed successfully',
                    'data' => [
                        'booking_id' => $bookingId,
                        'removed_vouchers' => $removedVouchers,
                        'total_discount_removed' => $totalDiscountRemoved,
                        'booking_updated' => [
                            'total_bill' => $booking->fresh()->total_bill,
                            'voucher_price' => $booking->fresh()->voucher_price,
                            'balance' => $booking->fresh()->balance,
                        ]
                    ]
                ];

                Log::info('Voucher removal completed successfully', [
                    'booking_id' => $bookingId,
                    'removed_count' => count($removedVouchers),
                    'total_discount_removed' => $totalDiscountRemoved,
                    'response' => $response
                ]);

                return response()->json($response);

            } catch (\Exception $e) {
                Log::error('Transaction failed during voucher removal', [
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString(),
                    'booking_id' => $bookingId,
                    'voucher_codes' => $voucherCodes,
                ]);
                DB::rollBack();
                throw $e;
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::warning('Voucher removal validation failed', [
                'errors' => $e->errors(),
                'request_data' => $request->all(),
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Delete voucher by booking id error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'booking_id' => $request->booking_id ?? 'unknown',
                'voucher_codes' => $request->voucher_codes ?? [],
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to remove vouchers',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function getVoucherByBookingId($bookingId){
        try {
            // Validate booking_id
            if (empty($bookingId) || !is_string($bookingId)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Booking ID is required',
                    'error' => 'Invalid booking ID format',
                ], 400);
            }

            // Check if booking exists
            $booking = Booking::where('id', $bookingId)->first();
            if (!$booking) {
                return response()->json([
                    'success' => false,
                    'message' => 'Booking not found',
                    'error' => 'The specified booking does not exist',
                ], 404);
            }

            $tenantId = Tenant::current()->id;

            $appliedBookingVouchers = BookingVoucher::where('apply_to_booking_id', $bookingId)->get();
            $appliedUserVouchers = UserVoucher::where('booking_id', $bookingId)->where('status', 'applied')->get();

            $vouchers = collect($appliedBookingVouchers)->merge($appliedUserVouchers)->pluck('voucher_id')->unique();

            $vouchers = Voucher::where('tenant_id', $tenantId)->whereIn('id', $vouchers)->get();
            
            return response()->json([
                'success' => true,
                'message' => 'Vouchers fetched successfully',
                'data' => $vouchers,
            ]);

        } catch (\Exception $e) {
            Log::error('Get voucher by booking id error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'booking_id' => $bookingId,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get voucher by booking id',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function getVoucherByPhone($phone){
        try {
            // Validate phone
            if (empty($phone) || !is_string($phone)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Phone number is required',
                    'error' => 'Invalid phone number format',
                ], 400);
            }

            $tenantId = Tenant::current()->id;

            // Get vouchers by phone from UserVoucher table
            $userVouchers = UserVoucher::where('customer_phone', $phone)
                ->where('status', 'applied')
                ->get();

            // Get voucher IDs
            $voucherIds = $userVouchers->pluck('voucher_id')->unique();

            // Get voucher details
            $vouchers = Voucher::where('tenant_id', $tenantId)
                ->whereIn('id', $voucherIds)
                ->get();
            
            return response()->json([
                'success' => true,
                'message' => 'Vouchers fetched successfully',
                'data' => $vouchers,
                'phone' => $phone,
                'total_count' => $vouchers->count(),
            ]);

        } catch (\Exception $e) {
            Log::error('Get voucher by phone error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'phone' => $phone,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get voucher by phone',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}