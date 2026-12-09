<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Voucher;
use App\Models\BookingVoucher;
use App\Models\VoucherCampaign;
use App\Models\Location;
use Carbon\Carbon;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class EVoucherService
{
    private const DEFAULT_VALUE = 50.00;
    private const DURATION_DAYS = 90;

    /**
     * Kiểm tra xem booking có đủ điều kiện để nhận e-voucher không
     */
    public function isEligibleForEVoucher(Booking $booking): bool
    {
        // Kiểm tra status
        if ($booking->status !== 'Done') {
            return false;
        }

        // Kiểm tra xem đã có voucher chưa
        if ($booking->bookingVouchers()->exists()) {
            return false;
        }

        // Kiểm tra campaign phù hợp
        $campaign = VoucherCampaign::getActiveCampaignForBooking(
            $booking->location_id,
            $booking->tenant_id
        );

        if (!$campaign) {
            return false;
        }

        // Kiểm tra thời gian checkout có trong campaign không
        $checkoutDate = Carbon::parse($booking->checked_out_at ?? $booking->updated_at);
        if (!$campaign->isActive() || !$checkoutDate->between($campaign->from_date, $campaign->to_date)) {
            return false;
        }

        return true;
    }

    /**
     * Tạo voucher cho booking
     */
    public function createVoucher(Booking $booking, float $value = null): ?Voucher
    {
        try {
            // Tìm campaign active cho booking này
            $campaign = VoucherCampaign::getActiveCampaignForBooking($booking->location_id, $booking->tenant_id);
            
            if (!$campaign) {
                Log::info('No active campaign found for booking', [
                    'booking_id' => $booking->id,
                    'location_id' => $booking->location_id,
                ]);
                return null;
            }

            // Xác định giá trị voucher từ campaign
            $value = $value ?? $campaign->getVoucherValue($booking->location_id) ?? self::DEFAULT_VALUE;
            
            // Tính end date từ campaign duration hoặc default
            $endDate = now()->addDays(self::DURATION_DAYS);
            
            // Tạo voucher chính
            $voucher = Voucher::create([
                'id' => Str::uuid(),
                'voucher_code' => $this->generateVoucherCode($booking, $value),
                'voucher_apply_rule' => 'A', // All services
                'value' => $value,
                'start_date' => now(),
                'end_date' => $endDate,
                'duration' => self::DURATION_DAYS,
                'is_used' => false,
                'is_sent' => false,
            ]);

            // Tạo booking voucher
            BookingVoucher::create([
                'id' => Str::uuid(),
                'booking_id' => $booking->id,
                'voucher_id' => $voucher->id,
                'customer_id' => $booking->id, // Sử dụng booking_id làm customer_id
            ]);

            // Gửi email voucher
            $this->sendVoucherEmail($booking, $voucher);

            // Đánh dấu đã gửi
            $voucher->update(['is_sent' => true]);

            Log::info('Voucher created successfully', [
                'booking_id' => $booking->id,
                'voucher_id' => $voucher->id,
                'voucher_code' => $voucher->voucher_code,
                'value' => $value,
            ]);

            return $voucher;
        } catch (\Exception $e) {
            Log::error('Failed to create voucher', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
            return null;
        }
    }

    /**
     * Tạo 2 loại e-voucher tự động khi checkout
     * 5. Touch-up e-voucher ($30) có hiệu lực trong vòng 3 tháng
     * 6. Treatment e-voucher ($50) có hiệu lực trong vòng 2 tháng
     */
    public function createAutoVouchers(Booking $booking): array
    {
        $vouchers = [];
        
        try {
            // Lấy treatment date từ service booking đầu tiên
            $firstServiceBooking = $booking->serviceBookings()->orderBy('from_time')->first();
            
            if (!$firstServiceBooking) {
                Log::warning('No service booking found for voucher creation', [
                    'booking_id' => $booking->id,
                ]);
                return $vouchers;
            }

            $treatmentDate = \Carbon\Carbon::parse($firstServiceBooking->from_time);
            
            // Tạo Touch-up voucher ($30) - 3 tháng
            $touchupVoucher = $this->createTouchupVoucher($booking, $treatmentDate);
            if ($touchupVoucher) {
                $vouchers[] = $touchupVoucher;
            }

            // Tạo Treatment voucher ($50) - 2 tháng  
            $treatmentVoucher = $this->createTreatmentVoucher($booking, $treatmentDate);
            if ($treatmentVoucher) {
                $vouchers[] = $treatmentVoucher;
            }

            Log::info('Auto vouchers created successfully', [
                'booking_id' => $booking->id,
                'treatment_date' => $treatmentDate,
                'vouchers_count' => count($vouchers),
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to create auto vouchers', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }

        return $vouchers;
    }

    /**
     * Tạo Touch-up voucher ($30) - 3 tháng
     */
    private function createTouchupVoucher(Booking $booking, $treatmentDate): ?Voucher
    {
        try {
            $voucher = Voucher::create([
                'id' => Str::uuid(),
                'voucher_code' => $this->generateTouchupVoucherCode($booking),
                'voucher_apply_rule' => 'T', // Touch-up services
                'value' => 30.00,
                'start_date' => $treatmentDate,
                'end_date' => $treatmentDate->copy()->addMonths(3),
                'duration' => 90, // 3 tháng
                'is_used' => false,
                'is_sent' => false,
            ]);

            // Tạo booking voucher
            BookingVoucher::create([
                'id' => Str::uuid(),
                'booking_id' => $booking->id,
                'voucher_id' => $voucher->id,
                'customer_id' => $booking->id,
            ]);

            // Gửi email
            $this->sendTouchupVoucherEmail($booking, $voucher);
            $voucher->update(['is_sent' => true]);

            Log::info('Touch-up voucher created', [
                'booking_id' => $booking->id,
                'voucher_code' => $voucher->voucher_code,
                'treatment_date' => $treatmentDate,
                'expiry_date' => $voucher->end_date,
            ]);

            return $voucher;
        } catch (\Exception $e) {
            Log::error('Failed to create touch-up voucher', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
            return null;
        }
    }

    /**
     * Tạo Treatment voucher ($50) - 2 tháng
     */
    private function createTreatmentVoucher(Booking $booking, $treatmentDate): ?Voucher
    {
        try {
            $voucher = Voucher::create([
                'id' => Str::uuid(),
                'voucher_code' => $this->generateTreatmentVoucherCode($booking),
                'voucher_apply_rule' => 'A', // All services
                'value' => 50.00,
                'start_date' => $treatmentDate,
                'end_date' => $treatmentDate->copy()->addMonths(2),
                'duration' => 60, // 2 tháng
                'is_used' => false,
                'is_sent' => false,
            ]);

            // Tạo booking voucher
            BookingVoucher::create([
                'id' => Str::uuid(),
                'booking_id' => $booking->id,
                'voucher_id' => $voucher->id,
                'customer_id' => $booking->id,
            ]);

            // Gửi email
            $this->sendTreatmentVoucherEmail($booking, $voucher);
            $voucher->update(['is_sent' => true]);

            Log::info('Treatment voucher created', [
                'booking_id' => $booking->id,
                'voucher_code' => $voucher->voucher_code,
                'treatment_date' => $treatmentDate,
                'expiry_date' => $voucher->end_date,
            ]);

            return $voucher;
        } catch (\Exception $e) {
            Log::error('Failed to create treatment voucher', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
            return null;
        }
    }

    /**
     * Tạo mã voucher cho Touch-up
     */
    private function generateTouchupVoucherCode(Booking $booking): string
    {
        $bookingId = substr($booking->id, 0, 8);
        $monthYear = now()->format('mY');
        return "TU{$bookingId}30{$monthYear}"; // TU = Touch-up, 30 = $30
    }

    /**
     * Tạo mã voucher cho Treatment
     */
    private function generateTreatmentVoucherCode(Booking $booking): string
    {
        $bookingId = substr($booking->id, 0, 8);
        $monthYear = now()->format('mY');
        return "TR{$bookingId}50{$monthYear}"; // TR = Treatment, 50 = $50
    }

    /**
     * Gửi email Touch-up voucher
     */
    private function sendTouchupVoucherEmail(Booking $booking, Voucher $voucher): void
    {
        try {
            $emailData = [
                'customer_name' => $booking->first_name . ' ' . $booking->last_name,
                'voucher_code' => $voucher->voucher_code,
                'voucher_type' => 'Touch-up Voucher ($30)',
                'value' => $voucher->value,
                'end_date' => $voucher->end_date->format('d/m/Y'),
                'location_name' => $booking->location->name ?? 'SOMA',
                'campaign_name' => 'Touch-up E-Voucher',
            ];

            Mail::send('emails.touchup_voucher', $emailData, function ($message) use ($booking) {
                $message->to($booking->email)
                        ->subject('Touch-up Voucher - SOMA');
            });

            Log::info('Touch-up voucher email sent', [
                'booking_id' => $booking->id,
                'email' => $booking->email,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to send touch-up voucher email', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Gửi email Treatment voucher
     */
    private function sendTreatmentVoucherEmail(Booking $booking, Voucher $voucher): void
    {
        try {
            $emailData = [
                'customer_name' => $booking->first_name . ' ' . $booking->last_name,
                'voucher_code' => $voucher->voucher_code,
                'voucher_type' => 'Treatment Voucher ($50)',
                'value' => $voucher->value,
                'end_date' => $voucher->end_date->format('d/m/Y'),
                'location_name' => $booking->location->name ?? 'SOMA',
                'campaign_name' => 'Treatment E-Voucher',
            ];

            Mail::send('emails.treatment_voucher', $emailData, function ($message) use ($booking) {
                $message->to($booking->email)
                        ->subject('Treatment Voucher - SOMA');
            });

            Log::info('Treatment voucher email sent', [
                'booking_id' => $booking->id,
                'email' => $booking->email,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to send treatment voucher email', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Tạo mã voucher
     */
    private function generateVoucherCode(Booking $booking, float $value): string
    {
        $bookingId = substr($booking->id, 0, 8);
        $monthYear = now()->format('mY');
        $valuePart = (int) round($value);
        return "{$bookingId}{$valuePart}{$monthYear}";
    }

    /**
     * Gửi email voucher
     */
    private function sendVoucherEmail(Booking $booking, Voucher $voucher): void
    {
        try {
            // Tạo template email đơn giản
            $emailData = [
                'customer_name' => $booking->first_name . ' ' . $booking->last_name,
                'voucher_code' => $voucher->voucher_code,
                'value' => $voucher->value,
                'end_date' => $voucher->end_date->format('d/m/Y'),
                'location_name' => $booking->location->name ?? 'SOMA',
            ];

            // Gửi email (có thể sử dụng Mail facade hoặc service khác)
            Mail::send('emails.voucher', $emailData, function ($message) use ($booking) {
                $message->to($booking->email)
                        ->subject('Voucher của bạn - SOMA');
            });

            Log::info('Voucher email sent', [
                'booking_id' => $booking->id,
                'email' => $booking->email,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to send voucher email', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Apply voucher
     */
    public function applyVoucher(string $voucherCode, Booking $targetBooking, string $customerId, string $customerPhone = null): bool
    {
        $voucher = Voucher::where('voucher_code', $voucherCode)
                          ->where('start_date', '<=', now())
                          ->where('end_date', '>=', now())
                          ->first();

        if (!$voucher) {
            return false;
        }

        // Kiểm tra xem số điện thoại này đã sử dụng voucher này chưa
        if ($customerPhone) {
            $existingUsage = BookingVoucher::where('voucher_id', $voucher->id)
                                          ->where('customer_phone', $customerPhone)
                                          ->whereNotNull('applied_at')
                                          ->first();

            if ($existingUsage) {
                return false; // Số điện thoại này đã sử dụng voucher này rồi
            }
        }

        // Kiểm tra xem voucher đã được áp dụng cho booking này chưa
        $bookingVoucher = BookingVoucher::where('voucher_id', $voucher->id)
                                       ->where('apply_to_booking_id', $targetBooking->id)
                                       ->first();

        if ($bookingVoucher) {
            return false; // Voucher đã được áp dụng cho booking này
        }

        // Tạo booking voucher cho việc áp dụng
        BookingVoucher::create([
            'id' => Str::uuid(),
            'booking_id' => $targetBooking->id,
            'voucher_id' => $voucher->id,
            'customer_id' => $customerId,
            'customer_phone' => $customerPhone,
            'apply_to_booking_id' => $targetBooking->id,
            'apply_by_customer_id' => $customerId,
            'applied_at' => now(),
        ]);

        // KHÔNG đánh dấu voucher đã sử dụng (cho phép nhiều user sử dụng)
        // $voucher->update(['is_used' => true]);

        // Trừ tiền voucher từ booking
        $targetBooking->update([
            'voucher_price' => $voucher->value,
            'balance' => max(0, $targetBooking->balance - $voucher->value),
        ]);

        Log::info('Voucher applied', [
            'voucher_code' => $voucherCode,
            'target_booking_id' => $targetBooking->id,
            'customer_phone' => $customerPhone,
            'applied_at' => now(),
        ]);
        return true;
    }

    /**
     * Lấy danh sách vouchers (cho staff)
     */
    public function getVouchersList(
        array $filters = [],
        int $perPage = 15,
        int $page = 1
        ): \Illuminate\Contracts\Pagination\LengthAwarePaginator
    {

        $query = Voucher::with([
            'bookingVouchers.booking.location', 
            'bookingVouchers.customer',
            'userVouchers' => function($q) {
                $q->where('status', 'used');
            }
        ]);
    
        if (isset($filters['is_used'])) {
            $query->where('is_used', $filters['is_used']);
        }
    
        if (isset($filters['is_sent'])) {
            $query->where('is_sent', $filters['is_sent']);
        }
    
        if (isset($filters['location_id'])) {
            $query->whereHas('bookingVouchers.booking', function ($q) use ($filters) {
                $q->where('location_id', $filters['location_id']);
            });
        }
    
        if (isset($filters['date_from'])) {
            $query->where('created_at', '>=', $filters['date_from']);
        }
    
        if (isset($filters['date_to'])) {
            $query->where('created_at', '<=', $filters['date_to']);
        }
    
        // Thêm filter theo loại voucher nếu cần
        if (isset($filters['voucher_type'])) {
            $query->where('type', $filters['voucher_type']); // giả sử có field 'type' để phân biệt
        }
    
        $paginator = $query
            ->orderBy('created_at', 'desc')
            ->paginate($perPage, ['*'], 'page', $page);
    
        // Transform data để thêm thống kê
        $paginator->getCollection()->transform(function ($voucher) {
            // Kiểm tra loại voucher
            $isSingleUse = str_starts_with($voucher->code, 'VCT');
            
            if ($isSingleUse) {
                // Voucher sử dụng 1 lần - từ bảng booking_vouchers
                $voucher->usage_type = 'single_use';
                $voucher->is_used = !empty($voucher->bookingVouchers);
                $voucher->times_used = $voucher->is_used ? 1 : 0;
                
                // Thông tin người sử dụng (nếu có)
                if ($voucher->is_used && $voucher->bookingVouchers->first()) {
                    $customer = $voucher->bookingVouchers->first()->customer;
                    $voucher->used_by = [
                        'name' => $customer->name ?? null,
                        'phone' => $customer->phone ?? null,
                        'email' => $customer->email ?? null,
                    ];
                } else {
                    $voucher->used_by = null;
                }
                
                $voucher->used_phones = $voucher->used_by ? [$voucher->used_by['phone']] : [];
                
            } else {
                // Voucher sử dụng nhiều lần - từ bảng user_vouchers
                $voucher->usage_type = 'multiple_use';
                $voucher->is_used = $voucher->times_used > 0;
                
                // Chỉ giữ lại thông tin cần thiết từ user_vouchers
                $voucher->user_vouchers = $voucher->userVouchers->map(function($userVoucher) {
                    return [
                        'customer_phone' => $userVoucher->customer_phone,
                        'booking_id' => $userVoucher->booking_id,
                        'used_at' => $userVoucher->used_at,
                        'discount_amount' => $userVoucher->discount_amount,
                    ];
                })->toArray();
            }
            
            // Thống kê tổng quan đơn giản hóa
            $voucher->usage_summary = [
                'total_used' => $voucher->times_used,
                'unique_users' => $voucher->userVouchers->pluck('customer_phone')->unique()->count(),
            ];
    
            return $voucher;
        });

        return $paginator;
    }

    /**
     * Thống kê vouchers
     */
    public function getVoucherStats(array $filters = []): array
    {
        $query = Voucher::query();

        if (isset($filters['location_id'])) {
            $query->whereHas('bookingVouchers.booking', function ($q) use ($filters) {
                $q->where('location_id', $filters['location_id']);
            });
        }

        $total = $query->count();
        $used = $query->where('is_used', true)->count();
        $active = $query->where('is_used', false)
                       ->where('start_date', '<=', now())
                       ->where('end_date', '>=', now())
                       ->count();
        $expired = $query->where('is_used', false)
                        ->where('end_date', '<', now())
                        ->count();
        $sent = $query->where('is_sent', true)->count();

        return [
            'total' => $total,
            'used' => $used,
            'active' => $active,
            'expired' => $expired,
            'sent' => $sent,
            'usage_rate' => $total > 0 ? round(($used / $total) * 100, 2) : 0,
        ];
    }

    /**
     * Lấy voucher theo code
     */
    public function getVoucherByCode(string $code): ?Voucher
    {
        return Voucher::where('voucher_code', $code)->first();
    }

    /**
     * Kiểm tra voucher có hợp lệ không (cho phép nhiều user sử dụng)
     */
    public function isValidVoucher(Voucher $voucher, string $customerPhone = null): bool
    {
        // Kiểm tra voucher còn trong thời gian hiệu lực
        if ($voucher->start_date > now() || $voucher->end_date < now()) {
            return false;
        }

        // Nếu có số điện thoại, kiểm tra số đó đã sử dụng voucher này chưa
        if ($customerPhone) {
            $existingUsage = BookingVoucher::where('voucher_id', $voucher->id)
                                          ->where('customer_phone', $customerPhone)
                                          ->whereNotNull('applied_at')
                                          ->exists();
            
            if ($existingUsage) {
                return false; // Số điện thoại này đã sử dụng voucher này rồi
            }
        }

        return true;
    }
}
