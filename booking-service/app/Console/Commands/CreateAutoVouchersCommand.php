<?php

namespace App\Console\Commands;

use App\Models\Booking;
use App\Models\VoucherCampaign;
use App\Models\Voucher;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Collection;

class CreateAutoVouchersCommand extends Command
{
    protected $signature = 'vouchers:create-auto {--dry-run : Run without creating vouchers} {--campaign= : Process specific campaign ID}';
    protected $description = 'Create auto vouchers for eligible bookings based on active campaigns';

    private const TOUCHUP_VOUCHER_TYPE = 'T';
    private const TREATMENT_VOUCHER_TYPE = 'A';
    private const TOUCHUP_DURATION_MONTHS = 3;
    private const TREATMENT_DURATION_MONTHS = 2;
    private const BATCH_SIZE = 100;

    private int $totalProcessed = 0;
    private int $totalCreated = 0;
    private float $startTime;
    private bool $isDryRun = false;

    public function handle(): int
    {
        $this->initializeCommand();

        try {
            $campaigns = $this->getActiveCampaigns();
            
            if ($campaigns->isEmpty()) {
                $this->info('No active campaigns found');
                return 0;
            }

            $this->processCampaigns($campaigns);
            $this->logCompletion();

            return 0;

        } catch (\Exception $e) {
            $this->handleCommandFailure($e);
            return 1;
        }
    }

    private function initializeCommand(): void
    {
        Log::setDefaultDriver('auto-vouchers');
        $this->startTime = microtime(true);
        $this->isDryRun = $this->option('dry-run');
        
        $message = $this->isDryRun ? 'Starting auto voucher creation (DRY RUN)...' : 'Starting auto voucher creation...';
        Log::info($message);
        $this->info($message);
    }

    private function getActiveCampaigns(): Collection
    {
        $query = VoucherCampaign::where('is_active', true);
        
        if ($campaignId = $this->option('campaign')) {
            $query->where('id', $campaignId);
        }

        return $query->get();
    }

    private function processCampaigns(Collection $campaigns): void
    {
        foreach ($campaigns as $campaign) {
            $this->info("Processing campaign: {$campaign->id}");
            Log::info("Processing campaign: {$campaign->id}");
            
            $this->processCampaignBookings($campaign);
        }
    }

    private function processCampaignBookings(VoucherCampaign $campaign): void
    {
        $eligibleBookings = $this->getEligibleBookings($campaign);
        
        if ($eligibleBookings->isEmpty()) {
            $this->info("No eligible bookings found for campaign {$campaign->id}");
            return;
        }

        $this->info("Processing {$eligibleBookings->count()} eligible bookings for campaign {$campaign->id}");
        
        // Process bookings in batches to avoid memory issues
        $eligibleBookings->chunk(self::BATCH_SIZE)->each(function ($bookingChunk) use ($campaign) {
            $this->processBatch($bookingChunk, $campaign);
        });
    }

    private function getEligibleBookings(VoucherCampaign $campaign): Collection
    {
        return Booking::with(['serviceBookings.service'])
            ->where('location_id', $campaign->location_id)
            ->where('tenant_id', $campaign->tenant_id)
            ->whereHas('serviceBookings', function ($query) use ($campaign) {
                $query->where('status_request', 'Done')
                    ->whereBetween('from_time', [$campaign->from_date, $campaign->to_date]);
            })
            ->whereDoesntHave('bookingVouchers')
            ->get();
    }

    private function processBatch(Collection $bookings, VoucherCampaign $campaign): void
    {
        DB::transaction(function () use ($bookings, $campaign) {
            foreach ($bookings as $booking) {
                $this->processBooking($booking, $campaign);
            }
        });
    }

    private function processBooking(Booking $booking, VoucherCampaign $campaign): void
    {
        $this->totalProcessed++;
        
        try {
            $doneServices = $this->getDoneServices($booking, $campaign);
            
            if ($doneServices->isEmpty()) {
                Log::debug("No done services found for booking {$booking->id}");
                return;
            }

            $vouchers = $this->createVouchersForServices($booking, $doneServices, $campaign);
            
            if (!empty($vouchers)) {
                $this->totalCreated += count($vouchers);
                $this->logVoucherCreation($booking, $campaign, $vouchers);
            }

        } catch (\Exception $e) {
            $this->handleBookingError($booking, $campaign, $e);
        }
    }

    private function getDoneServices(Booking $booking, VoucherCampaign $campaign): Collection
    {
        return $booking->serviceBookings()
            ->with('service')
            ->where('status_request', 'Done')
            ->whereBetween('from_time', [$campaign->from_date, $campaign->to_date])
            ->get();
    }

    private function createVouchersForServices(Booking $booking, Collection $doneServices, VoucherCampaign $campaign): array
    {
        $vouchers = [];
        
        foreach ($doneServices as $service) {
            $voucher = $this->createVoucherForService($booking, $service, $campaign);
            
            if ($voucher) {
                $vouchers[] = [
                    'code' => $voucher->voucher_code,
                    'value' => $voucher->value,
                    'type' => $this->getVoucherTypeLabel($voucher->voucher_apply_rule),
                    'service_id' => $service->service_id
                ];
                
                Log::info("{$this->getVoucherTypeLabel($voucher->voucher_apply_rule)} voucher created: {$voucher->voucher_code}");
            }
        }
        
        return $vouchers;
    }

    private function createVoucherForService($booking, $service, VoucherCampaign $campaign): ?Voucher
    {
        $treatmentDate = Carbon::parse($service->from_time);
        $isTouchup = $service->service->service_type == 'touch-up';
        
        $voucherData = $this->buildVoucherData($booking, $service, $campaign, $treatmentDate, $isTouchup);
        
        if ($this->isDryRun) {
            Log::info("DRY RUN: Would create voucher", $voucherData);
            return $this->createMockVoucher($voucherData);
        }
        
        return $this->createVoucher($voucherData, $service->id, $booking->id);
    }

    private function buildVoucherData(Booking $booking, $service, VoucherCampaign $campaign, Carbon $treatmentDate, bool $isTouchup): array
    {
        $voucherType = $isTouchup ? 'touch-up' : 'treatment';
        $value = $campaign->getVoucherValue($booking->location_id, $voucherType);
        
        return [
            'id' => \Illuminate\Support\Str::uuid(),
            'voucher_code' => $this->generateVoucherCode($booking, $service->service_id, $isTouchup),
            'tenant_id' => $booking->tenant_id,
            'voucher_apply_rule' => $isTouchup ? self::TOUCHUP_VOUCHER_TYPE : self::TREATMENT_VOUCHER_TYPE,
            'value' => $value,
            'start_date' => $treatmentDate,
            'end_date' => $this->calculateEndDate($treatmentDate, $isTouchup),
            'duration' => $this->calculateDuration($isTouchup),
            'is_used' => false,
            'is_sent' => false,
        ];
    }

    private function calculateEndDate(Carbon $treatmentDate, bool $isTouchup): Carbon
    {
        $months = $isTouchup ? self::TOUCHUP_DURATION_MONTHS : self::TREATMENT_DURATION_MONTHS;
        return $treatmentDate->copy()->addMonths($months);
    }

    private function calculateDuration(bool $isTouchup): int
    {
        return $isTouchup ? (self::TOUCHUP_DURATION_MONTHS * 30) : (self::TREATMENT_DURATION_MONTHS * 30);
    }

    private function generateVoucherCode(Booking $booking, string $serviceId, bool $isTouchup): string
    {
        $bookingCode = substr(str_replace('BOOK-', '', $booking->booking_code ?? substr($booking->id, 0, 8)), -4);
        $suffix = strtoupper(substr(str_replace('-', '', $serviceId), -4));
        $type   = $isTouchup ? 'TU' : 'TR';
    
        return "VC{$type}{$bookingCode}{$suffix}";
    }    

    private function createVoucher(array $voucherData, ?string $bookingServiceId = null, ?string $bookingId = null): ?Voucher
    {
        try {
            // Tạo voucher
            $voucher = Voucher::create($voucherData);

            // Nếu có booking_id, tạo booking_vouchers
            if ($bookingId && $voucher) {
                $booking = \App\Models\Booking::find($bookingId);
                if ($booking) {
                    \App\Models\BookingVoucher::create([
                        'id' => \Illuminate\Support\Str::uuid(),
                        'booking_id' => $bookingId,
                        'booking_service_id' => $bookingServiceId,
                        'voucher_id' => $voucher->id,
                        'customer_phone' => $booking->phone,
                        'apply_to_booking_id' => null,
                        'apply_by_customer_id' => null,
                        'applied_date' => null,
                        'updated_date' => null,
                        'created_at' => now(),
                        'updated_at' => now(),
                        'deleted_at' => null,
                    ]);

                    Log::info('Created booking voucher', [
                        'booking_id' => $bookingId,
                        'voucher_id' => $voucher->id,
                        'voucher_code' => $voucher->voucher_code,
                        'customer_phone' => $booking->customer_phone,
                    ]);
                }
            }

            return $voucher;
        } catch (\Exception $e) {
            Log::error('Failed to create voucher or booking voucher', [
                'voucher_data' => $voucherData,
                'booking_id' => $bookingId,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    private function createMockVoucher(array $voucherData): Voucher
    {
        // Create a mock voucher object for dry run
        $voucher = new Voucher();
        foreach ($voucherData as $key => $value) {
            $voucher->$key = $value;
        }
        return $voucher;
    }

    private function getVoucherTypeLabel(string $voucherApplyRule): string
    {
        return $voucherApplyRule === self::TOUCHUP_VOUCHER_TYPE ? 'Touch-up' : 'Treatment';
    }

    private function logVoucherCreation(Booking $booking, VoucherCampaign $campaign, array $vouchers): void
    {
        $this->info("Created " . count($vouchers) . " vouchers for booking {$booking->id}");
        
        Log::info('Auto vouchers created via command', [
            'booking_id' => $booking->id,
            'campaign_id' => $campaign->id,
            'vouchers' => $vouchers,
            'dry_run' => $this->isDryRun
        ]);
    }

    private function handleBookingError(Booking $booking, VoucherCampaign $campaign, \Exception $e): void
    {
        $this->error("Error processing booking {$booking->id}: {$e->getMessage()}");
        
        Log::error('Failed to create vouchers for booking', [
            'booking_id' => $booking->id,
            'campaign_id' => $campaign->id,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);
    }

    private function logCompletion(): void
    {
        $duration = round(microtime(true) - $this->startTime, 2);
        $message = $this->isDryRun 
            ? "DRY RUN completed in {$duration}s. Would process {$this->totalProcessed} bookings and create {$this->totalCreated} vouchers."
            : "Completed in {$duration}s. Processed {$this->totalProcessed} bookings, created {$this->totalCreated} vouchers.";
        
        $this->info($message);
        
        Log::info('Auto voucher creation completed', [
            'duration' => $duration,
            'total_processed' => $this->totalProcessed,
            'total_created' => $this->totalCreated,
            'dry_run' => $this->isDryRun
        ]);
    }

    private function handleCommandFailure(\Exception $e): void
    {
        $this->error("Command failed: {$e->getMessage()}");
        
        Log::error('Auto voucher creation command failed', [
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString(),
            'dry_run' => $this->isDryRun
        ]);
    }
}