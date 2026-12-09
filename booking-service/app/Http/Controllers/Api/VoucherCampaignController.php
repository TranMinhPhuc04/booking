<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VoucherCampaign;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Mail;

class VoucherCampaignController extends Controller
{
    /**
     * Lấy danh sách campaigns
     */
    public function index(Request $request)
    {
        try {
            $query = VoucherCampaign::query();

            // Filter theo trạng thái
            if ($request->has('is_active')) {
                $query->where('is_active', $request->boolean('is_active'));
            }

            // Filter theo location
            if ($request->has('location_id')) {
                $query->whereJsonContains('location_id', $request->location_id);
            }

            // Filter theo tenant
            if ($request->has('tenant_id')) {
                $query->whereJsonContains('tenant_id', $request->tenant_id);
            }

            $campaigns = $query->orderBy('created_at', 'desc')->get();

            return response()->json([
                'success' => true,
                'data' => $campaigns,
            ]);
        } catch (\Exception $e) {
            Log::error('Voucher campaign list error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get campaigns list',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo campaign mới
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'campaign_name' => 'required|string|max:255',
                'from_date' => 'required|date',
                'to_date' => 'required|date|after:from_date',
                'location_id' => 'required|array',
                'location_id.*' => 'integer',
                'voucher_value' => 'required|array',
                'tenant_id' => 'nullable|array',
                'tenant_id.*' => 'string',
                'is_active' => 'boolean',
            ]);

            $campaign = VoucherCampaign::create($validated);

            return response()->json([
                'success' => true,
                'message' => 'Campaign created successfully',
                'data' => $campaign,
            ], 201);
        } catch (\Exception $e) {
            Log::error('Voucher campaign create error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to create campaign',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Cập nhật campaign
     */
    public function update(Request $request, $id)
    {
        try {
            $campaign = VoucherCampaign::findOrFail($id);

            $validated = $request->validate([
                'campaign_name' => 'sometimes|string|max:255',
                'from_date' => 'sometimes|date',
                'to_date' => 'sometimes|date|after:from_date',
                'location_id' => 'sometimes|array',
                'location_id.*' => 'integer',
                'voucher_value' => 'sometimes|array',
                'tenant_id' => 'nullable|array',
                'tenant_id.*' => 'string',
                'is_active' => 'sometimes|boolean',
            ]);

            $campaign->update($validated);

            return response()->json([
                'success' => true,
                'message' => 'Campaign updated successfully',
                'data' => $campaign,
            ]);
        } catch (\Exception $e) {
            Log::error('Voucher campaign update error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to update campaign',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Xem chi tiết campaign
     */
    public function show($id)
    {
        try {
            $campaign = VoucherCampaign::findOrFail($id);

            return response()->json([
                'success' => true,
                'data' => $campaign,
            ]);
        } catch (\Exception $e) {
            Log::error('Voucher campaign show error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get campaign details',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Xóa campaign
     */
    public function destroy($id)
    {
        try {
            $campaign = VoucherCampaign::findOrFail($id);
            $campaign->delete();

            return response()->json([
                'success' => true,
                'message' => 'Campaign deleted successfully',
            ]);
        } catch (\Exception $e) {
            Log::error('Voucher campaign delete error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to delete campaign',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy campaign phù hợp cho booking
     */
    public function getActiveCampaign(Request $request)
    {
        try {
            $request->validate([
                'location_id' => 'required|integer',
                'tenant_id' => 'nullable|string',
            ]);

            $campaign = VoucherCampaign::getActiveCampaignForBooking(
                $request->location_id,
                $request->tenant_id
            );

            if (!$campaign) {
                return response()->json([
                    'success' => false,
                    'message' => 'No active campaign found for this location',
                ], 404);
            }

            return response()->json([
                'success' => true,
                'data' => $campaign,
            ]);
        } catch (\Exception $e) {
            Log::error('Get active campaign error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get active campaign',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Thống kê campaigns
     */
    public function stats()
    {
        try {
            $total = VoucherCampaign::count();
            $active = VoucherCampaign::where('is_active', true)->count();
            $expired = VoucherCampaign::where('to_date', '<', now())->count();
            $upcoming = VoucherCampaign::where('from_date', '>', now())->count();
            $current = VoucherCampaign::where('from_date', '<=', now())
                                    ->where('to_date', '>=', now())
                                    ->count();

            return response()->json([
                'success' => true,
                'data' => [
                    'total' => $total,
                    'active' => $active,
                    'expired' => $expired,
                    'upcoming' => $upcoming,
                    'current' => $current,
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Voucher campaign stats error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get campaign stats',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy thông tin Grand Opening campaign
     */
    public function getGrandOpeningInfo()
    {
        try {
            $grandOpeningCampaign = VoucherCampaign::where('campaign_name', 'LIKE', '%GRAND OPENING SPECIAL%')
                                                 ->where('is_active', true)
                                                 ->first();

            if (!$grandOpeningCampaign) {
                return response()->json([
                    'success' => false,
                    'message' => 'Grand Opening campaign not found',
                ], 404);
            }

            // Đếm số voucher đã tạo cho Grand Opening
            // allow dynamic month range if needed; fallback to Aug 2025
            $from = request('from_date', '2025-08-01');
            $to   = request('to_date', '2025-08-31');
            $vouchersCreated = \App\Models\Voucher::whereHas('bookingVouchers.booking', function ($query) use ($from, $to) {
                $query->where('created_at', '>=', $from)
                      ->where('created_at', '<=', $to);
            })->count();

            // Đếm số voucher đã sử dụng
            $vouchersUsed = \App\Models\Voucher::whereHas('bookingVouchers.booking', function ($query) use ($from, $to) {
                $query->where('created_at', '>=', $from)
                      ->where('created_at', '<=', $to);
            })->where('is_used', true)->count();

            // Tính số slot còn lại (20 khách đầu tiên)
            $remainingSlots = max(0, 20 - $vouchersCreated);

            return response()->json([
                'success' => true,
                'data' => [
                    'campaign' => $grandOpeningCampaign,
                    'grand_opening_stats' => [
                        'total_slots' => 20,
                        'vouchers_created' => $vouchersCreated,
                        'vouchers_used' => $vouchersUsed,
                        'remaining_slots' => $remainingSlots,
                        'usage_rate' => $vouchersCreated > 0 ? round(($vouchersUsed / $vouchersCreated) * 100, 2) : 0,
                    ],
                    'offer_details' => [
                        'main_offer' => '$100 OFF any luxury PMU services',
                        'services' => ['Brows', 'Lips', 'Eyeliner'],
                        'included' => [
                            'Tư vấn cá nhân hoá miễn phí',
                            'Bộ Aftercare cao cấp',
                            'Tặng $30 E-Voucher cho lần touch-up (3 tháng)',
                            'Tặng $50 E-Voucher cho lần điều trị tiếp theo (2 tháng)',
                        ],
                        'terms' => [
                            'Cần cọc $100 để giữ lịch',
                            'Áp dụng cho các treatment giá full',
                            'E-Voucher touch-up ($30) có hiệu lực trong 3 tháng',
                            'E-Voucher treatment mới ($50) có hiệu lực trong 2 tháng',
                            'Voucher được chuyển nhượng, không quy đổi tiền mặt',
                            'Không áp dụng chung với các chương trình ưu đãi khác',
                            'Lịch hẹn phải được đặt trong thời gian khuyến mãi',
                            'Không hoàn cọc nếu khách huỷ sát giờ hoặc không đến',
                        ],
                    ],
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Get Grand Opening info error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get Grand Opening info',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy danh sách khách hàng đã nhận Grand Opening voucher
     */
    public function getGrandOpeningCustomers(Request $request)
    {
        try {
            $query = \App\Models\Booking::with(['bookingVouchers.voucher', 'location'])
                                       ->whereHas('bookingVouchers.voucher', function ($q) {
                                           $q->where('created_at', '>=', '2025-08-01')
                                             ->where('created_at', '<=', '2025-08-31');
                                       })
                                       ->where('created_at', '>=', '2025-08-01')
                                       ->where('created_at', '<=', '2025-08-31');

            // Filter theo location
            if ($request->has('location_id')) {
                $query->where('location_id', $request->location_id);
            }

            // Filter theo status
            if ($request->has('status')) {
                $query->where('status', $request->status);
            }

            $customers = $query->orderBy('created_at', 'desc')->get();

            $customerStats = [
                'total_customers' => $customers->count(),
                'by_location' => $customers->groupBy('location_id')->map->count(),
                'by_status' => $customers->groupBy('status')->map->count(),
                'vouchers_used' => $customers->filter(function ($booking) {
                    return $booking->bookingVouchers->some(function ($bookingVoucher) {
                        return $bookingVoucher->voucher->is_used;
                    });
                })->count(),
            ];

            return response()->json([
                'success' => true,
                'data' => [
                    'customers' => $customers,
                    'stats' => $customerStats,
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Get Grand Opening customers error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to get Grand Opening customers',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo voucher cho Grand Opening campaign
     */
    public function createGrandOpeningVoucher(Request $request)
    {
        try {
            $request->validate([
                'booking_id' => 'required|string',
                'customer_id' => 'required|string',
                'voucher_type' => 'required|in:main,touchup,treatment', // main=$100, touchup=$30, treatment=$50
            ]);

            $booking = \App\Models\Booking::findOrFail($request->booking_id);
            
            // Kiểm tra xem booking có đủ điều kiện không
            if ($booking->status !== 'Done') {
                return response()->json([
                    'success' => false,
                    'message' => 'Booking must be completed to create voucher',
                ], 400);
            }

            // Kiểm tra xem đã có voucher cho booking này chưa
            if ($booking->bookingVouchers()->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Voucher already exists for this booking',
                ], 400);
            }

            // Xác định giá trị voucher theo loại
            $voucherValues = [
                'main' => 100.00,      // $100 OFF chính
                'touchup' => 30.00,    // $30 cho touch-up
                'treatment' => 50.00,  // $50 cho treatment mới
            ];

            $value = $voucherValues[$request->voucher_type];
            $duration = $request->voucher_type === 'touchup' ? 90 : 60; // 3 tháng hoặc 2 tháng

            // Tạo voucher
            $voucher = \App\Models\Voucher::create([
                'id' => Str::uuid(),
                'voucher_code' => $this->generateGrandOpeningVoucherCode($booking, $value, $request->voucher_type),
                'voucher_apply_rule' => 'A', // All services
                'value' => $value,
                'start_date' => now(),
                'end_date' => now()->addDays($duration),
                'duration' => $duration,
                'is_used' => false,
                'is_sent' => false,
            ]);

            // Tạo booking voucher
            \App\Models\BookingVoucher::create([
                'id' => Str::uuid(),
                'booking_id' => $booking->id,
                'voucher_id' => $voucher->id,
                'customer_id' => $request->customer_id,
            ]);

            // Gửi email thông báo
            $this->sendGrandOpeningVoucherEmail($booking, $voucher, $request->voucher_type);

            // Đánh dấu đã gửi
            $voucher->update(['is_sent' => true]);

            return response()->json([
                'success' => true,
                'message' => 'Grand Opening voucher created successfully',
                'data' => [
                    'voucher' => $voucher,
                    'voucher_type' => $request->voucher_type,
                    'value' => $value,
                    'duration_days' => $duration,
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Create Grand Opening voucher error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to create Grand Opening voucher',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo mã voucher cho Grand Opening
     */
    private function generateGrandOpeningVoucherCode($booking, $value, $type): string
    {
        $bookingId = substr($booking->id, 0, 8);
        $typeCode = [
            'main' => 'GO',      // Grand Opening main
            'touchup' => 'GT',   // Grand Opening touchup
            'treatment' => 'GN', // Grand Opening new treatment
        ][$type];
        $monthYear = '082025';
        
        return "{$typeCode}{$bookingId}{$value}{$monthYear}";
    }

    /**
     * Gửi email voucher Grand Opening
     */
    private function sendGrandOpeningVoucherEmail($booking, $voucher, $type): void
    {
        try {
            $typeNames = [
                'main' => 'Grand Opening Special ($100 OFF)',
                'touchup' => 'Touch-up Voucher ($30)',
                'treatment' => 'New Treatment Voucher ($50)',
            ];

            $emailData = [
                'customer_name' => $booking->first_name . ' ' . $booking->last_name,
                'voucher_code' => $voucher->voucher_code,
                'voucher_type' => $typeNames[$type],
                'value' => $voucher->value,
                'end_date' => $voucher->end_date->format('d/m/Y'),
                'location_name' => $booking->location->name ?? 'SOMA',
                'campaign_name' => '🎉 GRAND OPENING SPECIAL',
            ];

            Mail::send('emails.grand_opening_voucher', $emailData, function ($message) use ($booking, $type) {
                $message->to($booking->email)
                        ->subject('🎉 Grand Opening Special - Your Voucher');
            });

            Log::info('Grand Opening voucher email sent', [
                'booking_id' => $booking->id,
                'email' => $booking->email,
                'voucher_type' => $type,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to send Grand Opening voucher email', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
