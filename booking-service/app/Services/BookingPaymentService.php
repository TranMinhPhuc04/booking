<?php
namespace App\Services;

use App\Models\Booking;
use App\Models\PaymentHistoryServiceBooking;
use Illuminate\Support\Facades\DB;

class BookingPaymentService
{
    /**
     * Ghi nhận partial payment và update balance + payment_status
     */
    public function recordPartialPayment(Booking $booking, float $amount, string $method, ?string $transactionId = null, array $images = []): void
    {
        DB::transaction(function () use ($booking, $amount, $method, $transactionId, $images) {
            // 1) Ghi ledger
            $booking->paymentHistories()->create([
                'amount'         => $amount,
                'method'         => $method,
                'transaction_id' => $transactionId,
                'images'         => $images,
            ]);

            // 2) Tính tổng đã trả
            $paid = $booking->paymentHistories()->sum('amount');

            // 3) Cập nhật balance & payment_status
            $newStatus = $paid >= $booking->total_bill ? 'Paid' : 'PartialPaid';
            $booking->update([
                'balance'        => max(0, round($booking->total_bill - $paid, 2)),
                'payment_status' => $newStatus,
            ]);
        });
    }
}
