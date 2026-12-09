<?php

namespace App\Services;

use App\Models\MonthlyRevenueTarget;
use App\Models\WeeklyRevenueTarget;
use App\Models\YearlyRevenueTarget;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class RevenueTargetService
{
    public function createMonthlyTargetWithBreakdown(array $data)
    {
        \Log::info('=== RevenueTargetService createMonthlyTargetWithBreakdown START ===', [
            'data' => $data
        ]);

        return DB::transaction(function () use ($data) {
            \Log::info('=== Starting DB transaction ===');

            // Set timeout for transaction
            DB::statement('SET SESSION innodb_lock_wait_timeout = 30');

            $exists = MonthlyRevenueTarget::where([
                'tenant_id'   => $data['tenant_id'],
                'location_id' => $data['location_id'],
                'year'        => $data['year'],
                'month'       => $data['month'],
            ])->exists();

            \Log::info('=== Checking if target exists ===', ['exists' => $exists]);

            if ($exists) {
                \Log::warning('=== Target already exists ===');
                throw new \Exception("Mục tiêu tháng {$data['month']}/{$data['year']} đã tồn tại.");
            }

            \Log::info('=== Creating monthly target ===');
            $monthlyTarget = MonthlyRevenueTarget::create([
                'tenant_id'     => $data['tenant_id'],
                'location_id'   => $data['location_id'],
                'target_amount' => $data['target_amount'],
                'year'          => $data['year'],
                'month'         => $data['month'],
                'quarter'       => ceil($data['month'] / 3),
            ]);

            \Log::info('=== Monthly target created ===', ['target_id' => $monthlyTarget->id]);

            \Log::info('=== Creating weekly targets ===');
            $this->createWeeklyTargets($data);

            \Log::info('=== Updating yearly target ===');
            // Cập nhật lại Yearly target = tổng các tháng
            $yearlyTotal = MonthlyRevenueTarget::where([
                'tenant_id'   => $data['tenant_id'],
                'location_id' => $data['location_id'],
                'year'        => $data['year'],
            ])->sum('target_amount');

            YearlyRevenueTarget::updateOrCreate(
                [
                    'tenant_id'   => $data['tenant_id'],
                    'location_id' => $data['location_id'],
                    'year'        => $data['year'],
                ],
                [
                    'target_amount' => $yearlyTotal,
                ]
            );

            \Log::info('=== Transaction completed successfully ===');
            return $monthlyTarget;
        }, 3); // 3 attempts
    }

    public function updateMonthlyTargetWithBreakdown(array $data)
    {
        return DB::transaction(function () use ($data) {
            $monthlyTarget = MonthlyRevenueTarget::where([
                'tenant_id'   => $data['tenant_id'],
                'location_id' => $data['location_id'],
                'year'        => $data['year'],
                'month'       => $data['month'],
            ])->first();

            if (!$monthlyTarget) {
                throw new \Exception("Không tìm thấy mục tiêu tháng {$data['month']}/{$data['year']} để cập nhật.");
            }

            $monthlyTarget->update([
                'target_amount' => $data['target_amount'],
                'quarter'       => ceil($data['month'] / 3),
            ]);

            WeeklyRevenueTarget::where([
                'tenant_id'   => $data['tenant_id'],
                'location_id' => $data['location_id'],
                'year'        => $data['year'],
                'month'       => $data['month'],
            ])->delete();

            $this->createWeeklyTargets($data);

            // Cập nhật lại Yearly target = tổng các tháng
            $yearlyTotal = MonthlyRevenueTarget::where([
                'tenant_id'   => $data['tenant_id'],
                'location_id' => $data['location_id'],
                'year'        => $data['year'],
            ])->sum('target_amount');

            YearlyRevenueTarget::updateOrCreate(
                [
                    'tenant_id'   => $data['tenant_id'],
                    'location_id' => $data['location_id'],
                    'year'        => $data['year'],
                ],
                [
                    'target_amount' => $yearlyTotal,
                ]
            );

            return $monthlyTarget;
        });
    }

    protected function createWeeklyTargets(array $data): void
    {
        \Log::info('=== createWeeklyTargets START ===', ['data' => $data]);

        $weeks = $this->splitMonthToWeeks($data['year'], $data['month']);
        \Log::info('=== Weeks calculated ===', ['weeks' => $weeks]);

        $totalDays = array_sum(array_column($weeks, 'days'));
        \Log::info('=== Total days calculation ===', [
            'total_days' => $totalDays,
            'weeks_days' => array_column($weeks, 'days'),
            'target_amount' => $data['target_amount']
        ]);
        $totalAssigned = 0;

        foreach ($weeks as $index => $week) {
            \Log::info('=== Processing week ===', ['index' => $index, 'week' => $week]);

            // Tuần cuối dồn phần dư
            if ($index === count($weeks) - 1) {
                $amount = round($data['target_amount'] - $totalAssigned, 2);
                \Log::info('=== Last week calculation ===', [
                    'target_amount' => $data['target_amount'],
                    'totalAssigned' => $totalAssigned,
                    'amount' => $amount
                ]);
            } else {
                $amount = round($data['target_amount'] * $week['days'] / $totalDays, 2);
                \Log::info('=== Regular week calculation ===', [
                    'target_amount' => $data['target_amount'],
                    'week_days' => $week['days'],
                    'total_days' => $totalDays,
                    'amount' => $amount
                ]);
            }

            $totalAssigned += $amount;

            \Log::info('=== Creating/Updating weekly target ===', [
                'amount' => $amount,
                'week_start' => $week['start'],
                'week_end' => $week['end']
            ]);

            WeeklyRevenueTarget::updateOrCreate(
                [
                    'tenant_id'   => $data['tenant_id'],
                    'location_id' => $data['location_id'],
                    'year'        => $data['year'],
                    'month'       => $data['month'],
                    'week_start'  => $week['start'],
                    'week_end'    => $week['end'],
                ],
                [
                    'target_amount' => $amount,
                    'quarter'       => ceil($data['month'] / 3),
                ]
            );
        }

        \Log::info('=== createWeeklyTargets completed ===');
    }

  protected function splitMonthToWeeks($year, $month): array
{
    \Log::info('=== splitMonthToWeeks START ===', ['year' => $year, 'month' => $month]);
    
    $startOfMonth = Carbon::create($year, $month, 1);
    $endOfMonth   = $startOfMonth->copy()->endOfMonth();
    $weeks = [];
    
    \Log::info('=== Date range ===', [
        'start_of_month' => $startOfMonth->toDateString(),
        'end_of_month' => $endOfMonth->toDateString()
    ]);

    // Bắt đầu từ ngày 1 của tháng
    $currentStart = $startOfMonth->copy();
    
    \Log::info('=== Starting week calculation ===', [
        'current_start' => $currentStart->toDateString()
    ]);

    $loopCount = 0;
    $maxLoops = 10; // Safety check để tránh infinite loop

    while ($currentStart->lte($endOfMonth) && $loopCount < $maxLoops) {
        $loopCount++;
        \Log::info('=== Loop iteration ===', ['count' => $loopCount, 'current_start' => $currentStart->toDateString()]);
        
        // Kết thúc tuần là Chủ nhật của tuần hiện tại
        $currentEnd = $currentStart->copy()->endOfWeek(Carbon::SUNDAY);

        // Nếu tuần kết thúc sau tháng → điều chỉnh end = ngày cuối tháng
        if ($currentEnd->gt($endOfMonth)) {
            $currentEnd = $endOfMonth->copy();
        }

        // Tính số ngày trong tuần - SỬA LỖI
        $days = $currentStart->diffInDays($currentEnd) + 1;
        
        // Đảm bảo days là số nguyên - ép kiểu để tránh floating point precision
        $days = (int) floor($days);
        
        // Đảm bảo days > 0
        if ($days <= 0) {
            \Log::warning('=== Invalid days calculation ===', [
                'current_start' => $currentStart->toDateString(),
                'current_end' => $currentEnd->toDateString(),
                'days' => $days
            ]);
            break;
        }

        $weeks[] = [
            'start'        => $currentStart->toDateString(),
            'end'          => $currentEnd->toDateString(),
            'days'         => $days,
            'week_of_year' => $currentStart->weekOfYear,
        ];
        
        \Log::info('=== Week added ===', [
            'week' => end($weeks),
            'total_weeks' => count($weeks),
            'days_calculation' => [
                'start' => $currentStart->toDateString(),
                'end' => $currentEnd->toDateString(),
                'diff_days' => $currentStart->diffInDays($currentEnd),
                'final_days' => $days
            ]
        ]);

        // Sang tuần tiếp theo (bắt đầu thứ 2)
        $currentStart = $currentEnd->copy()->addDay();
        
        \Log::info('=== Next week start ===', ['next_start' => $currentStart->toDateString()]);
    }
    
    if ($loopCount >= $maxLoops) {
        \Log::error('=== Infinite loop detected ===', ['loop_count' => $loopCount]);
        throw new \Exception('Infinite loop detected in splitMonthToWeeks');
    }

    $totalDays = array_sum(array_column($weeks, 'days'));
    \Log::info('=== splitMonthToWeeks completed ===', [
        'total_weeks' => count($weeks), 
        'weeks' => $weeks,
        'total_days' => $totalDays,
        'expected_days' => $startOfMonth->daysInMonth
    ]);
    return $weeks;
}


}
