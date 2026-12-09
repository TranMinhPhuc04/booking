<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class UpdateRevenueReports extends Command
{
    
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'revenue:update-reports';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Command description';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("▶ Running revenue:update-reports");

        try {
            $env = app()->environment();
            $defaultDb = config('database.default');
            $bookingDb = config('database.connections.booking_db.database');
            $adminDb = config('database.connections.mysql.database');

            $this->info("ENV: $env");
            $this->info("Default DB: $defaultDb");
            $this->info("Booking DB: $bookingDb");
            $this->info("Admin DB: $adminDb");

            $start = now()->subDays(3)->startOfDay();
            $end = now()->addDays(3)->endOfDay();

            $this->info("Time range: $start → $end");

            $builder = DB::connection('booking_db')->table('service_bookings as sb')
                ->join('bookings as b', 'sb.booking_id', '=', 'b.id')
                ->selectRaw("
        DATE(sb.from_time) as report_date,
        b.tenant_id, b.location_id,
        SUM(sb.price) as expected_revenue,
        SUM(CASE WHEN sb.status_request = 'Approved' THEN sb.price ELSE 0 END) as actual_revenue
    ")
                ->whereNull('sb.deleted_at')
                ->whereBetween('sb.from_time', [$start, $end])
                ->groupBy(DB::raw('DATE(sb.from_time)'), 'b.tenant_id', 'b.brand_id', 'b.location_id');


            $this->info('[SQL] ' . $builder->toSql());
            $this->info('[SQL Bindings] ' . json_encode($builder->getBindings()));

            $revenueData = $builder->get();

            $this->info('✅ Total rows: ' . $revenueData->count());

            foreach ($revenueData as $index => $data) {
                $this->info("[$index] " . json_encode($data));

                DB::table('daily_revenue_reports')->updateOrInsert(
                    [
                        'tenant_id' => $data->tenant_id,
                        'location_id' => $data->location_id,
                        'report_date' => $data->report_date,
                    ],
                    [
                        'expected_revenue' => $data->expected_revenue,
                        'actual_revenue' => $data->actual_revenue,
                        'updated_at' => now(),
                    ]
                );
            }

            $this->info('✅ Revenue reports updated successfully.');
        } catch (\Throwable $e) {
            $this->error('❌ Exception: ' . $e->getMessage());
            $this->error($e->getTraceAsString());
        }
    }
}
