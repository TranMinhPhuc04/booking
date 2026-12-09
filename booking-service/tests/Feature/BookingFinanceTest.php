<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\Booking;
use App\Models\ServiceBooking;
use App\Models\PaymentHistoryServiceBooking;
use App\Services\BookingFinanceService;
use Illuminate\Foundation\Testing\RefreshDatabase;

class BookingFinanceTest extends TestCase
{
    use RefreshDatabase;

    protected BookingFinanceService $financeService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->financeService = new BookingFinanceService();
    }

    /** @test */
    public function it_calculates_paid_amount_correctly()
    {
        // Tạo booking
        $booking = Booking::factory()->create([
            'total_bill' => 1000,
            'deposit_amount' => 0,
            'balance' => 1000,
        ]);

        // Tạo payment history
        PaymentHistoryServiceBooking::create([
            'id' => \Illuminate\Support\Str::uuid(),
            'booking_id' => $booking->id,
            'method' => 'Cash',
            'amount' => 300,
        ]);

        PaymentHistoryServiceBooking::create([
            'id' => \Illuminate\Support\Str::uuid(),
            'booking_id' => $booking->id,
            'method' => 'Card',
            'amount' => 200,
        ]);

        $paidAmount = $this->financeService->calculatePaidAmount($booking->id);
        
        $this->assertEquals(500, $paidAmount);
    }

    /** @test */
    public function it_calculates_balance_correctly()
    {
        // Tạo booking
        $booking = Booking::factory()->create([
            'total_bill' => 1000,
        ]);

        // Tạo payment history
        PaymentHistoryServiceBooking::create([
            'id' => \Illuminate\Support\Str::uuid(),
            'booking_id' => $booking->id,
            'method' => 'Cash',
            'amount' => 600,
        ]);

        $balance = $this->financeService->calculateBalance($booking->id, 1000);
        
        // Balance = total_bill - deposit_amount - payment_history
        // 1000 - 0 - 600 = 400
        $this->assertEquals(400, $balance);
    }

    /** @test */
    public function it_updates_booking_finance_correctly()
    {
        // Tạo booking với service bookings
        $booking = Booking::factory()->create([
            'total_bill' => 0,
            'deposit_amount' => 0,
            'balance' => 0,
        ]);

        // Tạo service bookings
        ServiceBooking::create([
            'id' => \Illuminate\Support\Str::uuid(),
            'booking_id' => $booking->id,
            'therapist_id' => \Illuminate\Support\Str::uuid(),
            'service_id' => \Illuminate\Support\Str::uuid(),
            'price' => 800,
            'discount_amount' => 100,
            'status_request' => 'Approved',
        ]);

        ServiceBooking::create([
            'id' => \Illuminate\Support\Str::uuid(),
            'booking_id' => $booking->id,
            'therapist_id' => \Illuminate\Support\Str::uuid(),
            'service_id' => \Illuminate\Support\Str::uuid(),
            'price' => 400,
            'discount_amount' => 0,
            'status_request' => 'Approved',
        ]);

        // Tạo payment history
        PaymentHistoryServiceBooking::create([
            'id' => \Illuminate\Support\Str::uuid(),
            'booking_id' => $booking->id,
            'method' => 'Cash',
            'amount' => 500,
        ]);

        // Cập nhật tài chính
        $this->financeService->updateBookingFinance($booking);

        $booking->refresh();

        // Kiểm tra kết quả
        $this->assertEquals(1100, $booking->total_bill); // 800-100 + 400
        $this->assertEquals(0, $booking->deposit_amount); // Giữ nguyên deposit gốc (0)
        $this->assertEquals(600, $booking->balance); // 1100 - 0 - 500 = 600
    }

    /** @test */
    public function it_preserves_original_deposit_amount()
    {
        // Tạo booking với deposit_amount gốc
        $booking = Booking::factory()->create([
            'total_bill' => 1000,
            'deposit_amount' => 500, // Deposit gốc
            'balance' => 500,
        ]);

        // Tạo payment history
        PaymentHistoryServiceBooking::create([
            'id' => \Illuminate\Support\Str::uuid(),
            'booking_id' => $booking->id,
            'method' => 'Cash',
            'amount' => 300,
        ]);

        // Cập nhật tài chính
        $this->financeService->updateBookingFinance($booking);

        $booking->refresh();

        // Kiểm tra deposit_amount vẫn giữ nguyên giá trị gốc
        $this->assertEquals(500, $booking->deposit_amount); // Giữ nguyên deposit gốc
        $this->assertEquals(1000, $booking->total_bill); // Total bill không đổi
        $this->assertEquals(200, $booking->balance); // Balance = 1000 - 500 - 300 = 200
    }

    /** @test */
    public function it_processes_partial_payment_correctly()
    {
        // Tạo booking
        $booking = Booking::factory()->create([
            'total_bill' => 1000,
            'deposit_amount' => 0,
            'balance' => 1000,
        ]);

        $paymentData = [
            'payment_method' => 'Cash',
            'payment_name' => 'Partial Payment',
            'amount' => 300,
            'transaction_id' => 'TXN123',
            'images' => [],
        ];

        $payment = $this->financeService->processPartialPayment($booking, $paymentData);

        $booking->refresh();

        // Kiểm tra payment history được tạo
        $this->assertEquals(300, $payment->amount);
        $this->assertEquals('Cash', $payment->method);

        // Kiểm tra booking được cập nhật
        $this->assertEquals(0, $booking->deposit_amount); // Giữ nguyên deposit gốc
        $this->assertEquals(700, $booking->balance); // 1000 - 0 - 300 = 700
    }

    /** @test */
    public function it_processes_full_payment_correctly()
    {
        // Tạo booking với balance
        $booking = Booking::factory()->create([
            'total_bill' => 1000,
            'deposit_amount' => 300,
            'balance' => 700,
        ]);

        $this->financeService->processFullPayment($booking);

        $booking->refresh();

        // Kiểm tra booking được cập nhật
        $this->assertEquals('Paid', $booking->payment_status);
        $this->assertEquals('Done', $booking->status);
        $this->assertEquals(300, $booking->deposit_amount); // Giữ nguyên deposit gốc
        $this->assertEquals(0, $booking->balance);

        // Kiểm tra payment history được tạo cho phần còn lại
        $finalPayment = PaymentHistoryServiceBooking::where('booking_id', $booking->id)
            ->where('method', 'Full Payment')
            ->first();

        $this->assertNotNull($finalPayment);
        $this->assertEquals(700, $finalPayment->amount);
    }
} 