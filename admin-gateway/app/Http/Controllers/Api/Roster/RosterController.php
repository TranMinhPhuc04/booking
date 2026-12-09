<?php

namespace App\Http\Controllers\Api\Roster;

use Eds\EdsPackage\Http\Controllers\BaseController;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use App\Services\ExcelExportUploadService;
use App\Models\EmployeeProfile;
use App\Models\Admin;
use App\Models\ServiceBooking;
use Carbon\Carbon;

use Illuminate\Support\Arr;
class RosterController extends BaseController
{
const BOOKING_STATUS_MAP = [
    'Pending' => 'Awaiting',
    'Approved' => 'Confirmed',
    'Rejected' => 'Cancelled',
    'InService' => 'InService',
    'Completed' => 'Completed',
    'Expired' => 'Expired',
    'AnyTherapist' => 'AnyTherapist',
    'Done' => 'Done',
    'WaitingPayment' => 'Pending',
    'Undentified' => 'Unscheduled',
    'PartialPaid' => 'Partially Paid',
];


    public function index(Request $request)
    {


        $adminService = new AdminService();
        $roster = $adminService->getAllRosters($request);

        // Return a JSON response
        return response()->json($roster);
    }
 public function index2(Request $request)
    {

        $adminService = new AdminService();
        $roster = $adminService->getAllRosters2($request);

        // Return a JSON response
        return response()->json($roster);
    }
 public function getAllRostersSummary(Request $request)
    {

        $adminService = new AdminService();
        $roster = $adminService->getAllRostersSummary($request);

        // Return a JSON response
        return response()->json($roster);
    }
public function getAllRostersDetails(Request $request)
    {

        $adminService = new AdminService();
        $roster = $adminService->getAllRostersDetails($request);

        // Return a JSON response
        return response()->json($roster);
    }
    public function bookingId(Request $request)
    {

        $adminService = new AdminService();
        $roster = $adminService->bookingId($request);

        // Return a JSON response
        return response()->json($roster);
    }
    public function getRosterWeekView(Request $request)
    {
        $adminService = new AdminService();
        Log::info('Admin gateway Go to adminService');
        $roster = $adminService->getRosterWeekView($request);

        // Return a JSON response
        return response()->json($roster);
    }
    
    public function therapistsAvailableByDate(Request $request)
    {
        $adminService = new AdminService();
        $res = $adminService->getTherapistsAvailableByDate($request);
        return response()->json($res);
    }

    public function serviceBookingsByTherapists(Request $request)
    {
        $adminService = new AdminService();
        $res = $adminService->getServiceBookingsByTherapists($request);
        return response()->json($res);
    }

    public function totalRevenueByDate(Request $request)
    {
        $adminService = new AdminService();
        $res = $adminService->getTotalRevenueByDate($request);
        return response()->json($res);
    }
    
public function exportBooking(Request $request, ExcelExportUploadService $excelExporter)
{
    $data = [
        ['id' => 1, 'name' => 'Nguyễn Văn A', 'phone' => '0909xxxxxx'],
        ['id' => 2, 'name' => 'Trần Thị B', 'phone' => '0918xxxxxx'],
    ];

    $url = $excelExporter->exportAndUpload($data, 'exports');

    return response()->json([
        'message' => 'Export thành công',
        'url' => $url,
    ]);
}
public function exportBookingIds(Request $request, ExcelExportUploadService $exporter)
{
    $adminService = new AdminService();
    
    // Fetch first page to get total count
    $response = $adminService->bookingId($request);
    
    if (!isset($response['data']['data']['service_bookings']) || empty($response['data']['data']['service_bookings'])) {
        return response()->json([
            'message' => 'Không có dữ liệu để export',
            'url' => null,
        ], 200);
    }

    $total = $response['data']['data']['pagination']['total'];
    
    // Set per_page to total to fetch all bookings in one request
    $req = $request->duplicate();
    $req->merge(['per_page' => $total]);
    $req->query->remove('page');
    
    $response = $adminService->bookingId($req);
    
    if (!isset($response['data']['data']['service_bookings']) || empty($response['data']['data']['service_bookings'])) {
        return response()->json([
            'message' => 'Không có dữ liệu để export',
            'url' => null,
        ], 200);
    }
    
    $bookings = collect($response['data']['data']['service_bookings']);
    
    // Filter theo status nếu có
    $statusFilter = $request->input('status_request');
    if ($statusFilter) {
        $bookings = $bookings->filter(function ($booking) use ($statusFilter) {
            return $booking['status_request'] === $statusFilter;
        })->values();
    }
    
    // Trường hợp sau filter không còn dữ liệu
    if ($bookings->isEmpty()) {
        return response()->json([
            'message' => 'Không có booking nào với trạng thái: ' . ($statusFilter ?? 'Tất cả'),
            'url' => null,
        ], 200);
    }
    
    // Track processed booking_ids and their best service booking for balance/payment history
    $processedBookingIds = [];
    $bestServiceBookings = [];
    
    // First pass: find the best service booking for each booking_id (non-cancelled priority)
    $bookingsByBookingId = $bookings->groupBy('booking_id');
    foreach ($bookingsByBookingId as $bookingId => $serviceBookings) {
        $bestBooking = null;
        
        // Find non-cancelled service booking first
        foreach ($serviceBookings as $serviceBooking) {
            $status = $serviceBooking['status_request'] ?? '';
            if ($status !== 'Rejected' && $status !== 'Cancelled' && 
                (self::BOOKING_STATUS_MAP[$status] ?? '') !== 'Cancelled') {
                $bestBooking = $serviceBooking;
                break;
            }
        }
        
        // If no non-cancelled found, use the first one
        if (!$bestBooking) {
            $bestBooking = $serviceBookings->first();
        }
        
        $bestServiceBookings[$bookingId] = $bestBooking;
    }
    
    // Format
    $data = $bookings->map(function ($booking) use (&$processedBookingIds, $bestServiceBookings) {
        $from = Carbon::parse($booking['from_time']);
        $bookingId = $booking['booking_id'];
        
        // Get payment history total amount (numeric) if treatment is done
        $paymentTotal = 0;
        

        // Only get payment history and balance for the best service booking of each booking_id
        $balance = 0;
        if (!in_array($bookingId, $processedBookingIds) && 
            $bestServiceBookings[$bookingId]['id'] === $booking['id']) {
            // Get balance for best service booking
            $balance = $booking['booking']['balance'] ?? 0;
            
           
            if (($booking['status_request'] ?? '') === 'Done' || 
                (self::BOOKING_STATUS_MAP[$booking['status_request']] ?? '') === 'Done') {
                
                try {
                    // Query payment history from booking-service via AdminService
                    $adminService = new AdminService();
                    $paymentResponse = $adminService->getPaymentHistory($bookingId);
                    
                    if (isset($paymentResponse['success']) && $paymentResponse['success'] && 
                        isset($paymentResponse['data']) && is_array($paymentResponse['data'])) {
                        $paymentTotal = collect($paymentResponse['data'])
                            ->sum(function($payment) {
                                return (float) ($payment['amount'] ?? 0);
                            });
                    }
                } catch (\Exception $e) {
                    Log::warning('Failed to fetch payment history for booking: ' . $bookingId, [
                        'error' => $e->getMessage()
                    ]);
                    $paymentTotal = 0;
                }
            }
            
            // Mark this booking_id as processed
            $processedBookingIds[] = $bookingId;
        }
        
        // Tính total_bill cho booking, và chỉ set cho service booking "tốt nhất" (không Cancelled/Rejected) để tránh duplicate
        $isBestForBooking = ($bestServiceBookings[$bookingId]['id'] ?? null) === ($booking['id'] ?? null);
        $status = $booking['status_request'] ?? '';
        $isStatusValid = $status !== 'Rejected' && $status !== 'Cancelled' &&
            ((self::BOOKING_STATUS_MAP[$status] ?? '') !== 'Cancelled');
        $rawTotalBill = $booking['booking']['total_bill']
            ?? $booking['total_bill']
            ?? $booking['subtotal_after_discount']
            ?? $booking['price']
            ?? 0;
        $totalForRow = ($isBestForBooking && $isStatusValid) ? $rawTotalBill : 0;

        $mappedData = [
            'booking_code' => $booking['booking']['booking_code'] ?? 'N/A',
            'created_at' => Carbon::parse($booking['created_at'])->format('Y-m-d H:i:s'),
            'appointment_date' => $from->format('Y-m-d'),
            'appointment_time' => $from->format('H:i'),
            'customer_name' => trim(($booking['booking']['first_name'] ?? '') . ' ' . ($booking['booking']['last_name'] ?? '')),
            'location' => $booking['booking']['location']['name'] ?? 'N/A',
            'service_name' => $booking['service']['name'] ?? 'N/A',
            'therapist' => trim(($booking['therapist']['first_name'] ?? '') . ' ' . ($booking['therapist']['last_name'] ?? '')) ?: 'N/A',
            'subtotal' => $booking['price'] ?? 0,
            'discount' => $booking['discount_amount'] ?? 0,
            'total' => $totalForRow,
            'deposit_streatment' =>$booking['deposit_amount'] ?? 0, 
            'remaining' => $balance,
            'payment_method' => $booking['booking']['payment_method'] ?? 'N/A',
            'status' => self::BOOKING_STATUS_MAP[$booking['status_request']] ?? $booking['status_request'] ?? 'N/A',
            'created_by' => $booking['creator']['name'] ?? 'N/A',
            'payment_history' => $paymentTotal, // numeric total amount of payments
            'cancel_reason' => $booking['booking']['cancel_reason']
                ?? $booking['cancel_reason']
                ?? ($booking['booking']['status_history']['cancel_reason'] ?? null)
                ?? 'N/A',
        ];
        
        // Log để debug
        Log::info('Mapped booking data:', [
            'original_booking_id' => $booking['id'] ?? 'N/A',
            'mapped_data' => $mappedData,
            'mapped_keys' => array_keys($mappedData),
            'payment_total' => $paymentTotal,
            'original_data_sample' => [
                'booking_code' => $booking['booking']['booking_code'] ?? 'N/A',
                'created_at' => $booking['created_at'] ?? 'N/A',
                'from_time' => $booking['from_time'] ?? 'N/A',
                'first_name' => $booking['booking']['first_name'] ?? 'N/A',
                'last_name' => $booking['booking']['last_name'] ?? 'N/A',
                'location_name' => $booking['booking']['location']['name'] ?? 'N/A',
                'service_name' => $booking['service']['name'] ?? 'N/A',
                'status_request' => $booking['status_request'] ?? 'N/A',
            ]
        ]);
        
        return $mappedData;
    })->toArray();
    
    // Log tổng quan trước khi export
    Log::info('Data prepared for export:', [
        'total_rows' => count($data),
        'sample_row' => !empty($data) ? $data[0] : 'No data',
        'all_keys' => !empty($data) ? array_keys($data[0]) : []
    ]);
    
    // Export
    $url = $exporter->exportAndUpload($data, 'roster_exports');
    return response()->json([
        'message' => 'Export thành công',
        'url' => $url,
    ]);
}

}
