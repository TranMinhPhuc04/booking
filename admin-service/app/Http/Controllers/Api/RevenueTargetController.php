<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MonthlyRevenueTarget;
use Illuminate\Http\Request;
use App\Models\RevenueTarget;
use App\Models\WeeklyRevenueTarget;
use App\Models\YearlyRevenueTarget;
use Illuminate\Support\Facades\DB;
use App\Services\RevenueTargetService;


class RevenueTargetController extends Controller
{
    // ====================== STORE ==========================
    public function storeMonthlyTarget(Request $request)
    {
        \Log::info('=== ADMIN-SERVICE storeMonthlyTarget START ===', [
            'request_data' => $request->all(),
            'headers' => $request->headers->all()
        ]);
        
        try {
            $validated = $request->validate([
                'tenant_id'     => 'required|string',
                'location_id'   => 'required|string',
                'year'          => 'required|integer',
                'month'         => 'required|integer|between:1,12',
                'target_amount' => 'required|numeric|min:0',
            ]);
            
            \Log::info('=== ADMIN-SERVICE validation passed ===', [
                'validated_data' => $validated
            ]);

            $target = app(RevenueTargetService::class)->createMonthlyTargetWithBreakdown($validated);

            \Log::info('=== ADMIN-SERVICE service call success ===', [
                'target' => $target
            ]);

            return response()->json([
                'message' => 'Monthly target & weekly breakdown created successfully.',
                'data' => $target,
                'status_code' => 201
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::error('=== ADMIN-SERVICE validation failed ===', [
                'errors' => $e->errors(),
                'request_data' => $request->all()
            ]);
            
            return response()->json([
                'error' => 'Validation failed',
                'message' => 'Dữ liệu không hợp lệ: ' . implode(', ', array_flatten($e->errors())),
                'validation_errors' => $e->errors(),
                'status_code' => 422
            ], 200);
        } catch (\Throwable $e) {
            \Log::error('=== ADMIN-SERVICE error ===', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all()
            ]);
            
            return response()->json([
                'error' => 'Server error',
                'message' => $e->getMessage() ?: 'Có lỗi xảy ra khi tạo mục tiêu',
                'status_code' => 500
            ], 200);
        }
    }


    // ====================== GET ==========================

    public function getYearlyTargets(Request $request)
    {
        $data = $request->validate([
            'tenant_id'   => 'nullable|string',
            'location_id' => 'nullable|string',
            'year'        => 'nullable|integer',
        ]);

        $query = YearlyRevenueTarget::query();

        if (!empty($data['tenant_id'])) {
            $query->where('tenant_id', $data['tenant_id']);
        }

        if (!empty($data['location_id'])) {
            $query->where('location_id', $data['location_id']);
        }

        if (!empty($data['year'])) {
            $query->where('year', $data['year']);
        }

        $targets = $query->orderBy('year', 'desc')->get();

        return response()->json([
            'yearly' => $targets
        ]);
    }

    // /api/targets/monthly?tenant_id=abc&location_id=loc_1&year=2025&quarter=2
    public function getMonthlyTargets(Request $request)
    {
        try {
            $data = $request->validate([
                'tenant_id'   => 'nullable|string',
                'location_id' => 'nullable|string',
                'year'        => 'nullable|integer',
                'quarter'     => 'nullable|integer|between:1,4',
            ]);

            $query = MonthlyRevenueTarget::query();

            if (!empty($data['tenant_id'])) {
                $query->where('tenant_id', $data['tenant_id']);
            }

            if (!empty($data['location_id'])) {
                $query->where('location_id', $data['location_id']);
            }

            if (!empty($data['year'])) {
                $query->where('year', $data['year']);
            }

            if (!empty($data['quarter'])) {
                $query->where('quarter', $data['quarter']);
            }

            $targets = $query->orderBy('month')->get();

            return response()->json(["monthly" => $targets]);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => $e->getMessage()
            ], 500);
        }
    }



    ///api/targets/weekly?tenant_id=abc&location_id=loc_1&year=2025&month=1
    public function getWeeklyTargets(Request $request)
    {
        $data = $request->validate([
            'tenant_id'   => 'nullable|string',
            'location_id' => 'nullable|string',
            'year'        => 'nullable|integer',
            'month'       => 'nullable|integer|between:1,12',
            'week_start'  => 'nullable|string|date',
            'week_end'    => 'nullable|string|date',
            'is_planner'  => 'nullable|in:true,false,0,1',
        ]);

        $query = WeeklyRevenueTarget::query();

        if (!empty($data['tenant_id'])) {
            $query->where('tenant_id', $data['tenant_id']);
        }

        if (!empty($data['location_id'])) {
            $query->where('location_id', $data['location_id']);
        }

        if (!empty($data['year'])) {
            $query->where('year', $data['year']);
        }

        if (!empty($data['month'])) {
            $query->where('month', $data['month']);
        }

        if (isset($data['is_planner']) && in_array($data['is_planner'], ['true', '1', true, 1], true)) {
            if (!empty($data['week_start']) && !empty($data['week_end'])) {
                // Convert week numbers to dates if needed
                if (is_numeric($data['week_start']) && is_numeric($data['week_end'])) {
                    // If week_start and week_end are provided as week numbers
                    $startDate = new \DateTime();
                    $startDate->setISODate($data['year'] ?? date('Y'), $data['week_start']);
                    
                    $endDate = new \DateTime();
                    $endDate->setISODate($data['year'] ?? date('Y'), $data['week_end'], 7); // 7 = Sunday
                    
                    $query->where(function($q) use ($startDate, $endDate) {
                        $q->where('week_start', '>=', $startDate->format('Y-m-d'))
                          ->where('week_end', '<=', $endDate->format('Y-m-d'));
                    });
                } else {
                    // If week_start and week_end are provided as date strings
                    $query->where(function($q) use ($data) {
                        $q->where('week_start', '>=', $data['week_start'])
                          ->where('week_end', '<=', $data['week_end']);
                    });
                }
            }
        }

        $targets = $query->orderBy('week_start')->get();
        
        return response()->json([
            'weekly' => $targets
        ]);
    }
    public function updateMonthlyTarget(Request $request)
    {
        try {
            $validated = $request->validate([
                'tenant_id'     => 'required|string',
                'location_id'   => 'required|string',
                'year'          => 'required|integer',
                'month'         => 'required|integer|between:1,12',
                'target_amount' => 'required|numeric|min:0',
            ]);

            // Kiểm tra xem đã tồn tại chưa
            $existingTarget = MonthlyRevenueTarget::where([
                'tenant_id'   => $validated['tenant_id'],
                'location_id' => $validated['location_id'],
                'year'        => $validated['year'],
                'month'       => $validated['month'],
            ])->first();

            if ($existingTarget) {
                // Nếu đã tồn tại thì update
                $target = app(RevenueTargetService::class)->updateMonthlyTargetWithBreakdown($validated);
                $message = 'Cập nhật mục tiêu tháng & các tuần thành công.';
            } else {
                // Nếu chưa tồn tại thì tạo mới
                $target = app(RevenueTargetService::class)->createMonthlyTargetWithBreakdown($validated);
                $message = 'Tạo mục tiêu tháng & các tuần thành công.';
            }

            return response()->json([
                'message' => $message,
                'target' => $target,
                'status_code' => 200
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::error('Validation failed in updateMonthlyTarget', [
                'errors' => $e->errors(),
                'request_data' => $request->all()
            ]);
            
            return response()->json([
                'error' => 'Validation failed',
                'message' => 'Dữ liệu không hợp lệ: ' . implode(', ', array_flatten($e->errors())),
                'validation_errors' => $e->errors(),
                'status_code' => 422
            ], 200);
        } catch (\Throwable $e) {
            \Log::error('Error in updateMonthlyTarget', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all()
            ]);
            
            return response()->json([
                'error' => 'Server error',
                'message' => $e->getMessage() ?: 'Có lỗi xảy ra khi cập nhật mục tiêu',
                'status_code' => 500
            ], 200);
        }
    }
}
