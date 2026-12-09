<?php

namespace Eds\EdsPackage\Services;

use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Exception\RequestException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;


class UserService extends BaseService
{

    public function __construct()
    {
        parent::__construct(config('eds-package.user_base_uri'));
    }

    // Kpis
    public function getKpis(Request $request)
    {
        $params = $request->all();
        $response = $this->get('kpis', $params);
        return [
            'data' => $response,
        ];
    }

    public function storeKpis($data): array
    {
        $response = $this->post('kpis', $data);
        return [
            'data' => $response,
            'code' => 0
        ];
    }
    public function storeKpisImport($data): array
    {
        $response = $this->post('kpis/import', $data);
        return [
            'data' => $response,
            'code' => 0
        ];
    }


    public function updateKpis(array $data, string $ad_Kpis)
    {
        $response = $this->put("kpis", $data, $ad_Kpis);
        return [
            'data' => $response,
        ];
    }

    public function getKpisById($id)
    {
        $response = $this->get('kpis/' . $id);
        return [
            'data' => $response,
        ];
    }

    /**
     * Check if a sale has any active KPI under current tenant
     */
    public function hasActiveKpiForSale(string $saleId): bool
    {
        $resp = $this->get('kpis', [
            'saleId'   => $saleId,
            'active'   => 1,
            'per_page' => 1,
        ]);

        // users-service may return { data: [...], assignedKpisCount, meta }
        if (isset($resp['data']) && is_array($resp['data']) && count($resp['data']) > 0) {
            return true;
        }
        if (isset($resp['assignedKpisCount']) && (int)$resp['assignedKpisCount'] > 0) {
            return true;
        }
        if (isset($resp['meta']['total']) && (int)$resp['meta']['total'] > 0) {
            return true;
        }
        return false;
    }

    /**
     * Check active KPI for a sale under a specific tenant (override header)
     */
    public function hasActiveKpiForSaleInTenant(string $saleId, string $tenantId): bool
    {
        $resp = $this->getForTenant('kpis', [
            'saleId'   => $saleId,
            'active'   => 1,
            'per_page' => 1,
        ], $tenantId);

        if (isset($resp['data']) && is_array($resp['data']) && count($resp['data']) > 0) {
            return true;
        }
        if (isset($resp['assignedKpisCount']) && (int)$resp['assignedKpisCount'] > 0) {
            return true;
        }
        if (isset($resp['meta']['total']) && (int)$resp['meta']['total'] > 0) {
            return true;
        }
        return false;
    }

    // Sales - change status
    public function changeSaleStatus(string $saleId, array $data)
    {
        // Users-service endpoint: PATCH /api/sales/{saleId}/status
        $response = $this->patch('sales/' . $saleId . '/status', $data);
        return [
            'data' => $response,
        ];
    }

    /**
     * Change KPI active status for all KPIs of a sale
     * Users-service endpoint: PATCH /api/kpis/status/by-sale?saleId=...
     */
    public function changeKpiStatusBySale(string $saleId, array $data)
    {
        $endpoint = 'kpis/status/by-sale?saleId=' . urlencode($saleId);
        $response = $this->patch($endpoint, $data);
        return [
            'data' => $response,
        ];
    }

    public function deleteKpis(string $ad_Kpis, $saleId = null, $locationId = null, $year = null)
    {
        // Build query params for filtering
        $params = [];
        if ($saleId) $params['saleId'] = $saleId;
        if ($locationId) $params['locationId'] = $locationId;
        if ($year) $params['year'] = $year;
        
        $response = $this->delete("kpis", $ad_Kpis, $params);
        return [
            'data' => $response,
        ];
    }

    public function deleteKpisBulk($saleId = null, $locationId = null, $year = null, $month = null, $months = null)
    {
        // Build query params for bulk delete filtering
        $params = [];
        if ($saleId) $params['saleId'] = $saleId;
        if ($locationId) $params['locationId'] = $locationId;
        if ($year) $params['year'] = $year;
        if ($month) $params['month'] = $month;
        if ($months) $params['months'] = is_array($months) ? implode(',', $months) : $months;
        
        $response = $this->delete("kpis/bulk", '', $params);
        return [
            'data' => $response,
        ];
    }
    public function getKpisTimeRemaining(Request $request)
    {
        $params = $request->all();
        Log::info('UserService getKpisTimeRemaining params:', $params);
        $response = $this->get('kpis/time-remaining', $params);
        Log::info('UserService getKpisTimeRemaining response:', $response);
        return [
            'data' => $response,
        ];
    }
    // dashboard
    //open booking value
    public function getBookingValue(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-value', $params);
        return [
            'data' => $response,
        ];
    }

    public function getBookingValueComparisonCustom(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-value/compare', $params);
        return [
            'data' => $response,
        ];
    }

    //booking count
    public function getBookingCount(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-count', $params);
        return [
            'data' => $response,
        ];
    }


    //cancel booking value
    public function getCancelBookingValue(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/cancel-booking-value', $params);
        return [
            'data' => $response,
        ];
    }

    // cancel count
    public function getCancelCount(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/cancel-count', $params);
        return [
            'data' => $response,
        ];
    }

    //booking refund count
    public function getBookingRefundCount(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-refund-count', $params);
        return [
            'data' => $response,
        ];
    }

    //booking refund value
    public function getBookingRefundValue(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-refund-value', $params);
        return [
            'data' => $response,
        ];
    }


    //booking deposit value
    public function getBookingDepositValue(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-deposit-value', $params);
        return [
            'data' => $response,
        ];
    }


    //booking revenue value
    public function getBookingRevenueValue(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-revenue-value', $params);
        return [
            'data' => $response,
        ];
    }

    //booked revenue value
    public function getBookedRevenueValue(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booked-revenue-value', $params);
        return [
            'data' => $response,
        ];
    }


    //booking remaining value
    public function getBookingRemainingValue(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-remaining-value', $params);
        return [
            'data' => $response,
        ];
    }

    public function getUnscheduledSummary(Request $request)
    {
        $params = $request->all();

        
        $response = $this->get('dashboard/overview/unscheduled-summary', $params);
        return [
            'data' => $response,
        ];
    }

    public function getUnscheduledValue(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/unscheduled-value', $params);
        return [
            'data' => $response,
        ];
    }

    public function getUnscheduledCount(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/unscheduled-count', $params);
        return [
            'data' => $response,
        ];
    }

    //completed kpi
    public function getCompletedKpi(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/completed-kpi', $params);
        return [
            'data' => $response,
        ];
    }



    public function getBookingStats(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-stats', $params);
        return [
            'data' => $response,
        ];
    }    
    //Details

    public function getDashboardDetails(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/details', $params);
        return [
            'data' => $response,
        ];
    }

    /**
     * Get revenue by staff with pagination
     */
    public function getRevenueByStaff(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/details/revenue-by-staff', $params);
        return [
            'data' => $response,
        ];
    }

    /**
     * Get staff performance with pagination
     */
    public function getStaffPerformance(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/details/staff-performance', $params);
        return [
            'data' => $response,
        ];
    }

    /**
     * Get location performance with pagination
     */
    public function getLocationPerformance(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/details/location-performance', $params);
        return [
            'data' => $response,
        ];
    }

    /**
     * Get top trending services with pagination
     */
    public function getTopTrendingServices(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/details/top-trending-services', $params);
        return [
            'data' => $response,
        ];
    }

    /**
     * Get details comparison
     */
    public function getDetailsComparison(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/details/compare', $params);
        return [
            'data' => $response,
        ];
    }

    /**
     * Export details to Excel
     */
    public function exportDetailsToExcel(Request $request)
    {
        $params = $request->all();
        
        // Add Authorization header manually if present
        $headers = [];
        if ($token = $request->bearerToken()) {
            $headers['Authorization'] = "Bearer {$token}";
        }
        
        // Add X-Tenant-Id header if present
        if ($tenantId = $request->header('X-Tenant-Id')) {
            $headers['X-Tenant-Id'] = $tenantId;
        }
        
        try {
            $response = $this->postForExcel('dashboard/details/export/excel', $params, $headers);
            return $response;
        } catch (\Exception $e) {
            Log::error("Export Details Excel failed: " . $e->getMessage());
            return [
                'error' => 'Export failed',
                'message' => $e->getMessage(),
            ];
        }
    }

    public function getAllSalesByStatus(string $status)
    {
        $response = $this->get('sales/' . $status);
        return [
            'data' => $response,
        ];
    }
    
    // Add missing comparison methods
    public function getCancelBookingValueComparisonCustom(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/cancel-booking-value/compare', $params);
        return ['data' => $response];
    }

    public function getCancelCountComparisonCustom(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/cancel-count/compare', $params);
        return ['data' => $response];
    }

    public function getBookingRefundCountComparisonCustom(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-refund-count/compare', $params);
        return ['data' => $response];
    }

    public function getBookingRefundValueComparisonCustom(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-refund-value/compare', $params);
        return ['data' => $response];
    }

    public function getBookingDepositValueComparisonCustom(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-deposit-value/compare', $params);
        return ['data' => $response];
    }

    public function getBookingRevenueValueComparisonCustom(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-revenue-value/compare', $params);
        return ['data' => $response];
    }

    public function getBookingRemainingValueComparisonCustom(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/booking-remaining-value/compare', $params);
        return ['data' => $response];
    }

    /**
     * Delete all KPIs by saleId, locationId and tenantId
     */
    public function removeKpisBySale(Request $request)
    {
        $params = $request->query();
        
        Log::info('EDS Package - removeKpisBySale called with params:', $params);
        
        $response = $this->deleteWithParams('kpis/by-sale', $params);
        return [
            'data' => $response,
        ];
    }

    public function getDoneBookingValue(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/done-booking-value', $params);
        return [
            'data' => $response,
        ];
    }

    public function getDoneBookingCount(Request $request)
    {
        $params = $request->all();
        $response = $this->get('dashboard/overview/done-booking-count', $params);
        return [
            'data' => $response,
        ];
    }

    public function getExportDashboardDetails(Request $request)
    {
        $params = $request->all();
        $binaryData = $this->getBinary('api/dashboard/details/export/excel', $params);
        return ['data' => $binaryData];
    }

    /**
     * Reset popup tracking - clear all popup states
     */
    public function resetPopupTracking()
    {
        $response = $this->post('kpis/reset-popup', []);
        return [
            'data' => $response,
        ];
    }

    /**
     * Get timesheet
     */
    public function getTimesheet(Request $request)
    {
        $params = $request->all();
        $response = $this->get('timesheet', $params);
        return [
            'data' => $response,
        ];
    }

    /**
     * Get timesheet monthly
     */
    public function getTimesheetMonthly(Request $request)
    {
        $params = $request->all();
        $response = $this->get('timesheet/monthly', $params);
        return [
            'data' => $response,
        ];
    }
    /**
     * Post timesheet checkin
     */
    public function postTimesheetCheckin(Request $request)
    {
        $params = $request->all();
        
        // Add Authorization header manually if present
        $headers = [];
        if ($token = $request->bearerToken()) {
            $headers['Authorization'] = "Bearer {$token}";
        }
        
        // Add X-Tenant-Id header if present
        if ($tenantId = $request->header('X-Tenant-Id')) {
            $headers['X-Tenant-Id'] = $tenantId;
        }
        
        $response = $this->postWithHeaders('timesheet/checkin', $params, $headers);
        return [
            'data' => $response,
        ];
    }
    /**
     * Post timesheet checkout
     */
    public function postTimesheetCheckout(Request $request)
    {
        $params = $request->all();
        
        // Add Authorization header manually if present
        $headers = [];
        if ($token = $request->bearerToken()) {
            $headers['Authorization'] = "Bearer {$token}";
        }
        
        // Add X-Tenant-Id header if present
        if ($tenantId = $request->header('X-Tenant-Id')) {
            $headers['X-Tenant-Id'] = $tenantId;
        }
        
        $response = $this->postWithHeaders('timesheet/checkout', $params, $headers);
        return [
            'data' => $response,
        ];
    }
    /**
     * Delete timesheet
     */
    public function deleteTimesheet(Request $request)
    {
        $params = $request->all();
        $id = $params['id'] ?? ($params['timesheet_id'] ?? '');
        
        // Use deleteWithParams which already handles Authorization and Tenant headers
        $response = $this->deleteWithParams('timesheet/' . $id, $params);
        
        return [
            'data' => $response,
        ];
    }
    /**
     * Update timesheet
     */
    public function updateTimesheet(Request $request)
    {
        $params = $request->all();
        $id = $params['id'] ?? ($params['timesheet_id'] ?? '');
        $response = $this->put('timesheet', $params, $id);
        return [
            'data' => $response,
        ];
    }
    /*Export Excel timesheet*/
    public function exportExcel(Request $request)
    {
        // Tách query params và body params
        $queryParams = $request->query(); // Lấy query params (month, year, from, to)
        $bodyParams = $request->except(array_keys($queryParams)); // Lấy body params (loại bỏ query params)
        
        // Add Authorization header manually if present
        $headers = [];
        if ($token = $request->bearerToken()) {
            $headers['Authorization'] = "Bearer {$token}";
        }
        
        // Add X-Tenant-Id header if present
        if ($tenantId = $request->header('X-Tenant-Id')) {
            $headers['X-Tenant-Id'] = $tenantId;
        }
        
        try {
            // Truyền query params vào URL, body params vào body
            $response = $this->postForExcel('timesheet/export/excel', $bodyParams, $headers, $queryParams);
            return $response;
        } catch (\Exception $e) {
            Log::error("Export Excel failed: " . $e->getMessage());
            return [
                'error' => 'Export failed',
                'message' => $e->getMessage(),
            ];
        }
    }
}
