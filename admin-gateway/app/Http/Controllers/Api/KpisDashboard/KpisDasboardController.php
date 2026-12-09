<?php

namespace App\Http\Controllers\Api\KpisDashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Location\LocationRequest;
use Eds\EdsPackage\Http\Controllers\BaseController;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Http\Request;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Validation\ValidationException;
use Eds\EdsPackage\Services\UserService;
use Illuminate\Support\Facades\Log;

class KpisDasboardController extends Controller
{
    // Open booking value
    public function getBookingValue(Request $request)
    {
        $UserService = new UserService();
        $bookingValue = $UserService->getBookingValue($request);
        return response($bookingValue);
    }

    public function getBookingValueComparisonCustom(Request $request)
    {
        $UserService = new UserService();
        $bookingValue = $UserService->getBookingValueComparisonCustom($request);
        return response($bookingValue);
    }

    // Open booking count
    public function getBookingCount(Request $request)
    {
        $UserService = new UserService();
        $bookingCount = $UserService->getBookingCount($request);
        return response($bookingCount);
    }
    public function getBookingCountComparisonCustom(Request $request)
    {
        $UserService = new UserService();
        $bookingCount = $UserService->getBookingCountComparisonCustom($request);
        return response($bookingCount);
    }
    
    // Cancel booking value
    public function getCancelBookingValue(Request $request)
    {
        $UserService = new UserService();
        $bookingCancelValue = $UserService->getCancelBookingValue($request);
        return response($bookingCancelValue);
    }
    public function getCancelBookingValueComparisonCustom(Request $request)
    {
        $UserService = new UserService();
        $bookingCancelValue = $UserService->getCancelBookingValueComparisonCustom($request);
        return response($bookingCancelValue);
    }
    // Cancel count
    public function getCancelCount(Request $request)
    {
        $UserService = new UserService();
        $cancelCount = $UserService->getCancelCount($request);
        return response($cancelCount);
    }
    public function getCancelCountComparisonCustom(Request $request)
    {
        $UserService = new UserService();
        $cancelCount = $UserService->getCancelCountComparisonCustom($request);
        return response($cancelCount);
    }

    // Booking refund count
    public function getBookingRefundCount(Request $request)
    {
        $UserService = new UserService();
        $bookingRefundCount = $UserService->getBookingRefundCount($request);
        return response($bookingRefundCount);
    }
    public function getBookingRefundCountComparisonCustom(Request $request)
    {
        $UserService = new UserService();
        $bookingRefundCount = $UserService->getBookingRefundCountComparisonCustom($request);
        return response($bookingRefundCount);
    }
    
    // Booking refund value 
    public function getBookingRefundValue(Request $request)
    {
        $UserService = new UserService();
        $bookingRefundValue = $UserService->getBookingRefundValue($request);
        return response($bookingRefundValue);
    }
    public function getBookingRefundValueComparisonCustom(Request $request)
    {
        $UserService = new UserService();
        $bookingRefundValue = $UserService->getBookingRefundValueComparisonCustom($request);
        return response($bookingRefundValue);
    }
    

    // Booking deposit value
    public function getBookingDepositValue(Request $request)
    {
        $UserService = new UserService();
        $bookingDepositValue = $UserService->getBookingDepositValue($request);
        return response($bookingDepositValue);
    }
    public function getBookingDepositValueComparisonCustom(Request $request)
    {
        $UserService = new UserService();
        $bookingDepositValue = $UserService->getBookingDepositValueComparisonCustom($request);
        return response($bookingDepositValue);
    }

    // Booking revenue value
    public function getBookingRevenueValue(Request $request)
    {
        $UserService = new UserService();
        $bookingRevenueValue = $UserService->getBookingRevenueValue($request);
        return response($bookingRevenueValue);
    }
    public function getBookingRevenueValueComparisonCustom(Request $request)
    {
        $UserService = new UserService();
        $bookingRevenueValue = $UserService->getBookingRevenueValueComparisonCustom($request);
        return response($bookingRevenueValue);
    }

    // Booked revenue value
    public function getBookedRevenueValue(Request $request)
    {
        $UserService = new UserService();
        $bookedRevenueValue = $UserService->getBookedRevenueValue($request);
        return response($bookedRevenueValue);
    }

    // Booking remaining value
    public function getBookingRemainingValue(Request $request)
    {
        $UserService = new UserService();
        $bookingRemainingValue = $UserService->getBookingRemainingValue($request);
        return response($bookingRemainingValue);
    }
    public function getBookingRemainingValueComparisonCustom(Request $request)
    {
        $UserService = new UserService();
        $bookingRemainingValue = $UserService->getBookingRemainingValueComparisonCustom($request);
        return response($bookingRemainingValue);
    }

    public function getBookingStats(Request $request)
    {
        $UserService = new UserService();
        $bookingStats = $UserService->getBookingStats($request);
        return response($bookingStats);
    }

    //Completed KPI
    public function getCompletedKpi(Request $request)
    {
        $UserService = new UserService();
        $completedKpi = $UserService->getCompletedKpi($request);
        return response($completedKpi);
    }

    //Details
    public function getDashboardDetails(Request $request)
    {
        $UserService = new UserService();
        $dashboardDetails = $UserService->getDashboardDetails($request);
        return response($dashboardDetails);
    }

    /**
     * Get revenue by staff with pagination
     */
    public function getRevenueByStaff(Request $request)
    {
        $UserService = new UserService();
        $revenueByStaff = $UserService->getRevenueByStaff($request);
        return response($revenueByStaff);
    }

    /**
     * Get staff performance with pagination
     */
    public function getStaffPerformance(Request $request)
    {
        $UserService = new UserService();
        $staffPerformance = $UserService->getStaffPerformance($request);
        return response($staffPerformance);
    }

    /**
     * Get location performance with pagination
     */
    public function getLocationPerformance(Request $request)
    {
        $UserService = new UserService();
        $locationPerformance = $UserService->getLocationPerformance($request);
        return response($locationPerformance);
    }

    /**
     * Get top trending services with pagination
     */
    public function getTopTrendingServices(Request $request)
    {
        $UserService = new UserService();
        $topTrendingServices = $UserService->getTopTrendingServices($request);
        return response($topTrendingServices);
    }

    /**
     * Get details comparison
     */
    public function getDetailsComparison(Request $request)
    {
        $UserService = new UserService();
        $detailsComparison = $UserService->getDetailsComparison($request);
        return response($detailsComparison);
    }

    public function exportTopTrendingServices(Request $request, \App\Services\ExcelExportUploadService $exporter)
    {
        $keyword = $request->input('keyword');
        $req = $request->duplicate();
        if (!$keyword) {
            // giữ nguyên keyword nếu không truyền, không ép cứng
            $keyword = null;
        }

        $UserService = new UserService();
        $response = $UserService->getDashboardDetails($req);

        $payload = $response['data'] ?? [];
        $list = [];
        if ($keyword && isset($payload['data'][$keyword]['data'])) {
            $list = $payload['data'][$keyword]['data'];
        } else {
            // nếu không có keyword, cố gắng tìm mảng .data đầu tiên trong payload['data']
            if (!empty($payload['data']) && is_array($payload['data'])) {
                foreach ($payload['data'] as $block) {
                    if (is_array($block) && isset($block['data']) && is_array($block['data'])) {
                        $list = $block['data'];
                        break;
                    }
                }
            }
        }

        if (empty($list)) {
            return response()->json([
                'message' => 'Không có dữ liệu để export',
                'url' => null,
            ], 200);
        }

        $rows = collect($list)->map(function ($item, $index) {
            // ghép cột no + giữ nguyên các trường động từ API
            if ($item instanceof \stdClass) {
                $item = (array) $item;
            }
            if (!is_array($item)) {
                $item = ['value' => $item];
            }
            // Loại bỏ các khoá saleId/sale_id khỏi dữ liệu export
            unset($item['saleId']);
            unset($item['sale_id']);
            // Loại bỏ thêm serviceId/service_id nếu có
            unset($item['serviceId']);
            unset($item['service_id']);
            return array_merge(['no' => $index + 1], $item);
        })->toArray();

        $folder = 'dashboard_exports';
        if ($keyword) {
            $folder = rtrim($folder, '/') . '/' . $keyword;
        }
        $url = $exporter->exportAndUpload($rows, $folder);

        return response()->json([
            'message' => 'Export thành công',
            'url' => $url,
        ]);
    }

    public function getDoneBookingValue(Request $request)
    {
        $UserService = new UserService();
        $doneBookingValue = $UserService->getDoneBookingValue($request);
        return response($doneBookingValue);
    }
    
    public function getDoneBookingCount(Request $request)
    {
        $UserService = new UserService();
        $doneBookingCount = $UserService->getDoneBookingCount($request);
        return response($doneBookingCount);
    }

    public function getUnscheduledSummary(Request $request)
    {
        $UserService = new UserService();
        $summary = $UserService->getUnscheduledSummary($request);
        return response($summary);
    }

    public function getUnscheduledValue(Request $request)
    {
        $UserService = new UserService();
        $value = $UserService->getUnscheduledValue($request);
        return response($value);
    }

    public function getUnscheduledCount(Request $request)
    {
        $UserService = new UserService();
        $count = $UserService->getUnscheduledCount($request);
        return response($count);
    }


    public function exportDashboardDetailsToExcel(Request $request)
    {
        // Force timeout settings - multiple approaches
        @set_time_limit(0); // Unlimited
        @ini_set('max_execution_time', 0); // Unlimited
        @ini_set('memory_limit', '1024M'); // 1GB memory
        @ini_set('max_input_time', 0); // Unlimited input time
        
        // Also try to disable time limit
        if (function_exists('ignore_user_abort')) {
            @ignore_user_abort(true);
        }
        
        try {
            $UserService = new UserService();
            
            // Get Excel data from users-service - this should return binary data
            $response = $UserService->getExportDashboardDetails($request);
            
            // Check if response is valid
            if (!isset($response['data']) || empty($response['data'])) {
                return response()->json([
                    'error' => 'No data available for export',
                    'message' => 'Export failed - no data received from service'
                ], 500);
            }
            
            // Generate filename
            $type = $request->input('type', 'export');
            $from = $request->input('from', date('Y-m-d'));
            $to = $request->input('to', date('Y-m-d'));
            $filename = "dashboard_{$type}_{$from}_to_{$to}.xlsx";
            
            // Return Excel file as download
            return response($response['data'])
                ->header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
                ->header('Content-Disposition', 'attachment; filename="' . $filename . '"')
                ->header('Content-Length', strlen($response['data']))
                ->header('Cache-Control', 'no-cache, no-store, must-revalidate')
                ->header('Pragma', 'no-cache')
                ->header('Expires', '0');
                
        } catch (\Exception $e) {
            Log::error('Excel Export Error: ' . $e->getMessage(), [
                'exception' => $e,
                'request_params' => $request->all()
            ]);
            
            return response()->json([
                'error' => 'Export failed',
                'message' => $e->getMessage(),
                'trace' => config('app.debug') ? $e->getTraceAsString() : null
            ], 500);
        }
    }
}
