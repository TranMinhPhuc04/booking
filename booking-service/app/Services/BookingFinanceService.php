<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\PaymentHistoryServiceBooking;
use Illuminate\Support\Collection;

class BookingFinanceService
{
    public function __construct(
        protected \App\Services\Voucher\VoucherCalculationService $voucherService
    ) {}
    /**
     * Tính tổng số tiền đã thanh toán từ payment history
     */
    public function calculatePaidAmount(string $bookingId): float
    {
        return PaymentHistoryServiceBooking::where('booking_id', $bookingId)->sum('amount');
    }

    /**
     * Tính toán balance dựa trên total_bill, deposit_amount và paid amount thực tế
     */
    public function calculateBalance(string $bookingId, float $totalBill): float
    {
        $booking = Booking::find($bookingId);
        if (!$booking) {
            return 0;
        }
        
        $depositAmount = (float) ($booking->deposit_amount ?? 0);
        $paidAmount = $this->calculatePaidAmount($bookingId);
        
        // Sử dụng VoucherCalculationService để tính voucher price
        $voucherReduction = $this->voucherService->calculateTotalVoucherPrice($booking);
        $finalTotal = max(0, $totalBill - $voucherReduction);
        
        // Balance = total_bill - deposit_amount - payment_history
        return max(0, round($finalTotal - $depositAmount - $paidAmount, 2));
    }

    /**
     * Tính total_bill từ service bookings
     */
    public function calculateTotalBill(Collection $serviceBookings): float
    {
        return $serviceBookings->sum(function($sb) {
            $price = (float) $sb->price;
            $discount = (float) ($sb->discount_amount ?? 0);
            return max(0, $price - $discount);
        });
    }

    /**
     * Cập nhật tất cả thông tin tài chính của booking
     */
    public function updateBookingFinance(Booking $booking): void
    {
        // Tải lại service bookings
        $booking->load('serviceBookings');
        
        // Lọc active service bookings
        $activeSB = $booking->serviceBookings->where('status_request', '!=', 'Rejected');
        
        // Tính toán subtotal (tổng giá dịch vụ trước khi trừ voucher)
        $subtotal = $this->calculateTotalBill($activeSB);
        
        // Sử dụng VoucherCalculationService để tính voucher price
        $voucherReduction = $this->voucherService->calculateTotalVoucherPrice($booking);
        
        // Validate voucher price - chỉ validate nếu có voucher và subtotal > 0
        if ($voucherReduction > 0 && $subtotal > 0) {
            $this->voucherService->validateVoucherPriceAgainstSubtotal($voucherReduction, $subtotal);
        }
        
        // Nếu subtotal = 0 nhưng có voucher, reset voucher về 0
        if ($subtotal == 0 && $voucherReduction > 0) {
            \Illuminate\Support\Facades\Log::warning('Subtotal is 0 but voucher exists, resetting voucher', [
                'booking_id' => $booking->id,
                'subtotal' => $subtotal,
                'voucher_reduction' => $voucherReduction
            ]);
            $voucherReduction = 0;
        }
        
        $totalBill = max(0, $subtotal - $voucherReduction);
        
        // Tính toán các giá trị khác
        $paidAmount = $this->calculatePaidAmount($booking->id);
        $depositAmount = (float) ($booking->deposit_amount ?? 0);
        $balance = max(0, $totalBill - $depositAmount - $paidAmount);
        
        // Log thông tin tài chính để debug
        \Illuminate\Support\Facades\Log::info('BookingFinanceService::updateBookingFinance', [
            'booking_id' => $booking->id,
            'subtotal' => $subtotal,
            'voucher_price' => $voucherReduction,
            'total_bill' => $totalBill,
            'deposit_amount' => $depositAmount,
            'paid_amount' => $paidAmount,
            'balance' => $balance,
            'calculation' => [
                'total_bill' => $totalBill,
                'deposit_amount' => $depositAmount,
                'paid_amount' => $paidAmount,
                'balance_formula' => "{$totalBill} - {$depositAmount} - {$paidAmount} = {$balance}",
            ],
        ]);
        
        // Cập nhật voucher_price nếu khác với giá trị hiện tại
        if (abs($voucherReduction - (float)($booking->voucher_price ?? 0)) > 0.01) {
            $this->voucherService->updateVoucherPrice($booking, $voucherReduction);
        }
        
        // ✅ Giữ nguyên deposit_amount gốc, chỉ cập nhật total_bill và balance
        $booking->update([
            'total_bill' => $totalBill,
            'balance'    => $balance,
            // Không cập nhật deposit_amount - giữ nguyên giá trị gốc
        ]);
    }

    /**
     * Xử lý partial payment và cập nhật balance
     */
    public function processPartialPayment(Booking $booking, array $paymentData): PaymentHistoryServiceBooking
    {
        // Tạo payment history
        $payment = PaymentHistoryServiceBooking::create([
            'id'             => \Illuminate\Support\Str::uuid(),
            'booking_id'     => $booking->id,
            'transaction_id' => $paymentData['transaction_id'] ?? null,
            'method'         => $paymentData['payment_method'],
            'payment_name'   => $paymentData['payment_name'] ?? null,
            'amount'         => $paymentData['amount'],
            'images'         => $paymentData['images'] ?? [],
        ]);

        // Cập nhật balance
        $this->updateBookingFinance($booking);

        return $payment;
    }

    /**
     * Xử lý full payment (checkout)
     */
    public function processFullPayment(Booking $booking): void
    {
        // Debug: Log thông tin trước khi checkout
        \Illuminate\Support\Facades\Log::info('BookingFinanceService::processFullPayment - BEFORE', [
            'booking_id' => $booking->id,
            'total_bill' => $booking->total_bill,
            'deposit_amount' => $booking->deposit_amount,
            'balance' => $booking->balance,
            'paid_amount' => $this->calculatePaidAmount($booking->id),
        ]);
        
        $remainingBalance = $booking->balance;
        
        // Tạo payment history cho phần còn lại nếu có
        if ($remainingBalance > 0) {
            PaymentHistoryServiceBooking::create([
                'id'             => \Illuminate\Support\Str::uuid(),
                'booking_id'     => $booking->id,
                'transaction_id' => 'checkout_' . $booking->id,
                'method'         => 'Full Payment',
                'payment_name'   => 'Final Payment',
                'amount'         => $remainingBalance,
                'images'         => [],
            ]);
            
            \Illuminate\Support\Facades\Log::info('BookingFinanceService::processFullPayment - Payment History Created', [
                'booking_id' => $booking->id,
                'amount' => $remainingBalance,
            ]);
        }

        // Cập nhật trạng thái booking
        $booking->update([
            'payment_status' => 'Paid',
            'status'         => 'Done',
            'balance'        => 0,
            // Không cập nhật deposit_amount - giữ nguyên giá trị gốc
        ]);
        
        // Debug: Log thông tin sau khi checkout
        \Illuminate\Support\Facades\Log::info('BookingFinanceService::processFullPayment - AFTER', [
            'booking_id' => $booking->id,
            'total_bill' => $booking->total_bill,
            'deposit_amount' => $booking->deposit_amount,
            'balance' => $booking->balance,
            'paid_amount' => $this->calculatePaidAmount($booking->id),
        ]);
    }

    /**
     * Lấy thông tin tài chính chi tiết của booking
     */
    public function getBookingFinanceInfo(Booking $booking): array
    {
        $paidAmount = $this->calculatePaidAmount($booking->id);
        
        // Tính subtotal (tổng giá dịch vụ trước khi trừ voucher)
        $booking->load('serviceBookings');
        $activeSB = $booking->serviceBookings->where('status_request', '!=', 'Rejected');
        $subtotal = $this->calculateTotalBill($activeSB);
        
        // Sử dụng VoucherCalculationService để tính voucher price
        $voucherReduction = $this->voucherService->calculateTotalVoucherPrice($booking);
        $totalBill = max(0, $subtotal - $voucherReduction);
        
        // Tính balance
        $depositAmount = (float) ($booking->deposit_amount ?? 0);
        $balance = max(0, $totalBill - $depositAmount - $paidAmount);
        
        return [
            'subtotal'       => $subtotal,
            'voucher_price'  => $voucherReduction,
            'total_bill'     => $totalBill,
            'deposit_amount' => $depositAmount,
            'paid_amount'    => $paidAmount,
            'balance'        => $balance,
            'applied_vouchers' => $this->voucherService->getAppliedVouchers($booking),
            'payment_history' => PaymentHistoryServiceBooking::where('booking_id', $booking->id)
                ->orderBy('created_at', 'desc')
                ->get()
        ];
    }
} 