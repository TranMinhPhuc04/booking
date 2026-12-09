<?php

namespace App\Console\Commands;

use App\Models\Booking;
use App\Services\EVoucherService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class CreateVouchersForEligibleBookings extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'vouchers:create-for-eligible-bookings';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Tạo voucher cho các booking đủ điều kiện';

    /**
     * Execute the console command.
     */
    public function handle(EVoucherService $eVoucherService)
    {
        $this->info('Bắt đầu tạo voucher cho các booking đủ điều kiện...');

        try {
            // Lấy các booking đủ điều kiện
            $eligibleBookings = Booking::where('status', 'Done')
                ->whereNotNull('checked_out_at')
                ->whereNotExists(function ($query) {
                    $query->select(\Illuminate\Support\Facades\DB::raw(1))
                          ->from('booking_vouchers')
                          ->whereColumn('booking_id', 'bookings.id');
                })
                ->get();

            $this->info("Tìm thấy {$eligibleBookings->count()} booking có thể tạo voucher");

            $createdCount = 0;
            $skippedCount = 0;

            foreach ($eligibleBookings as $booking) {
                if ($eVoucherService->isEligibleForEVoucher($booking)) {
                    try {
                        $voucher = $eVoucherService->createVoucher($booking);
                        $createdCount++;
                        
                        $this->info("✓ Đã tạo voucher {$voucher->voucher_code} cho booking {$booking->id}");
                        
                        Log::info('Voucher created via command', [
                            'booking_id' => $booking->id,
                            'voucher_code' => $voucher->voucher_code,
                        ]);
                    } catch (\Exception $e) {
                        $this->error("✗ Lỗi khi tạo voucher cho booking {$booking->id}: {$e->getMessage()}");
                        
                        Log::error('Failed to create voucher via command', [
                            'booking_id' => $booking->id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                } else {
                    $skippedCount++;
                    $this->line("- Bỏ qua booking {$booking->id} (không đủ điều kiện)");
                }
            }

            $this->info("Hoàn thành! Đã tạo {$createdCount} voucher, bỏ qua {$skippedCount} booking");

        } catch (\Exception $e) {
            $this->error("Lỗi: {$e->getMessage()}");
            
            Log::error('Voucher creation command failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            
            return 1;
        }

        return 0;
    }
}
