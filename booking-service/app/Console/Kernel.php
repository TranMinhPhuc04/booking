<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * Define the application's command schedule.
     */
    protected function schedule(Schedule $schedule): void
    {
        // Chạy mỗi 5 phút
        $schedule->command('vouchers:create-auto')
            ->everydayAt('00:00')
            ->withoutOverlapping() // Tránh chạy chồng chéo
            ->runInBackground()    // Chạy background để không block process khác
            ->appendOutputTo(storage_path('logs/auto-vouchers.log')); // Log output
    }

    /**
     * Register the commands for the application.
     */
    protected function commands(): void
    {
        $this->load(__DIR__.'/Commands');

        require base_path('routes/console.php');
    }
}
