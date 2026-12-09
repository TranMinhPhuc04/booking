<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class ExtendTherapistAvailability extends Command
{
    protected $signature = 'app:extend-therapist-availability';

    protected $description = 'Extend full-time therapist schedule by 14 days if the latest schedule is nearly expired. Includes logging for traceability.';

    public function handle()
    {
        Log::info('[Batch] === START: ExtendTherapistAvailability ===');

        $today = Carbon::today();

        try {
            // B1: Lấy danh sách therapist fulltime và ngày cuối cùng có lịch
            Log::info('[Batch] Fetching full-time therapists and latest working dates');

            $therapists = DB::table('therapist_availabilities')
                ->select('therapist_id', DB::raw('MAX(date) as latest_date'))
                ->where('working_type', 'fulltime')
                ->groupBy('therapist_id')
                ->get();

            if ($therapists->isEmpty()) {
                Log::info('[Batch] No full-time therapists found. Exiting batch.');
                return Command::SUCCESS;
            }

            foreach ($therapists as $t) {
                $latestDate = Carbon::parse($t->latest_date);
                $diffDays = $latestDate->diffInDays($today, false);

                // B2: Kiểm tra nếu gần hết lịch (<= 1 ngày còn lại)
                if ($diffDays >= -1) {
                    Log::info("[Batch] Therapist ID {$t->therapist_id} has schedule up to {$latestDate->toDateString()}. Proceeding to extend.");

                    // B3: Lấy chi tiết các giờ làm việc của ngày cuối
                    $therapistRows = DB::table('therapist_availabilities')
                        ->where('therapist_id', $t->therapist_id)
                        ->whereDate('date', $latestDate->toDateString())
                        ->get();

                    // B4: Lặp để tạo 14 ngày tiếp theo
                    for ($i = 1; $i <= 14; $i++) {
                        $newDate = $latestDate->copy()->addDays($i)->toDateString();

                        foreach ($therapistRows as $row) {
                            try {
                                $originalHours = json_decode($row->hours, true);
                                $newHours = [];

                                foreach ($originalHours as $hourBlock) {
                                    $fromTime = Carbon::parse($hourBlock['from'])->format('H:i:s');
                                    $toTime = Carbon::parse($hourBlock['to'])->format('H:i:s');

                                    $newHours[] = [
                                        'from' => $newDate . ' ' . $fromTime,
                                        'to' => $newDate . ' ' . $toTime,
                                        'status' => $hourBlock['status'] ?? 'on',
                                    ];
                                }

                                DB::table('therapist_availabilities')->updateOrInsert(
                                    [
                                        'therapist_id' => $row->therapist_id,
                                        'date' => $newDate,
                                        'location_id' => $row->location_id,
                                    ],
                                    [
                                        'therapist_name' => $row->therapist_name,
                                        'location_name' => $row->location_name,
                                        'rate_per_hour' => $row->rate_per_hour,
                                        'hours' => json_encode($newHours),
                                        'working_type' => $row->working_type,
                                        'updated_at' => now(),
                                        'created_at' => now(), // không bắt buộc, nhưng cần nếu cần cập nhật luôn
                                    ]
                                );

                                Log::info("[Batch] Inserted new availability for therapist_id {$row->therapist_id} on {$newDate}");
                            } catch (\Exception $e) {
                                Log::error("[Batch] Failed to insert new row for therapist_id {$row->therapist_id} on {$newDate}: " . $e->getMessage());
                            }
                        }
                    }

                    Log::info("[Batch] ✅ Extended schedule for therapist_id {$t->therapist_id}");
                } else {
                    Log::info("[Batch] Therapist ID {$t->therapist_id} schedule is still valid beyond 1 day. Skipping.");
                }
            }

            Log::info('[Batch] === FINISH: ExtendTherapistAvailability ===');
            return Command::SUCCESS;
        } catch (\Exception $ex) {
            Log::error('[Batch] ❌ Exception occurred in ExtendTherapistAvailability: ' . $ex->getMessage());
            return Command::FAILURE;
        }
    }
}
