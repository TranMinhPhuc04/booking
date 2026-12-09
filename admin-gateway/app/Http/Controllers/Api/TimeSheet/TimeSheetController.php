<?php

namespace App\Http\Controllers\Api\TimeSheet;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Eds\EdsPackage\Services\UserService;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Support\Facades\Log;

class TimeSheetController extends Controller
{
    /**
     * GET /api/timesheet
     * Proxy to users-service timesheet list (requires X-Tenant-Id header on gateway)
     */
    public function index(Request $request)
    {
        // Ensure X-Tenant-Id header is set
        if (!$request->hasHeader('X-Tenant-Id') && !$request->hasHeader('X-Tenant-ID')) {
            $tenant = Tenant::current();
            if ($tenant) {
                $request->headers->set('X-Tenant-Id', $tenant->id);
            } else {
                // Fallback to user tenant_id from JWT (already set by middleware)
                $user = $request->attributes->get('jwt_user');
                if ($user && $user->tenant_id) {
                    $request->headers->set('X-Tenant-Id', $user->tenant_id);
                }
            }
        }

        // Debug log incoming and prepared headers
        Log::info('Gateway TimeSheetController.index headers', [
            'incoming_X-Tenant-Id' => $request->header('X-Tenant-Id'),
            'incoming_X-Tenant-ID' => $request->header('X-Tenant-ID'),
            'resolved_current_tenant' => optional(Tenant::current())->id,
            'query' => $request->all(),
        ]);
        
        $service = new UserService();
        $resp = $service->getTimesheet($request);
        return response($resp);
    }
    /**
     * Get timesheet monthly
     * Proxy to users-service timesheet monthly list (requires X-Tenant-Id header on gateway)
     */
    public function monthly(Request $request)
    {
        // Ensure X-Tenant-Id header is set
        if (!$request->hasHeader('X-Tenant-Id') && !$request->hasHeader('X-Tenant-ID')) {
            $tenant = Tenant::current();
            if ($tenant) {
                $request->headers->set('X-Tenant-Id', $tenant->id);
            } else {
                // Fallback to user tenant_id from JWT (already set by middleware)
                $user = $request->attributes->get('jwt_user');
                if ($user && $user->tenant_id) {
                    $request->headers->set('X-Tenant-Id', $user->tenant_id);
                }
            }
        }
        Log::info('Gateway TimeSheetController.monthly headers', [
            'incoming_X-Tenant-Id' => $request->header('X-Tenant-Id'),
            'incoming_X-Tenant-ID' => $request->header('X-Tenant-ID'),
            'resolved_current_tenant' => optional(Tenant::current())->id,
            'query' => $request->all(),
        ]);
        
        $service = new UserService();
        $resp = $service->getTimesheetMonthly($request);
        return response($resp);
    }

    /**
     * POST /api/timesheet/checkin
     */
    public function postTimesheetCheckin(Request $request)
    {
        $service = new UserService();
        $resp = $service->postTimesheetCheckin($request);
        return response($resp);
    }

    /**
     * POST /api/timesheet/checkout
     */
    public function postTimesheetCheckout(Request $request)
    {
        $service = new UserService();
        $resp = $service->postTimesheetCheckout($request);
        return response($resp);
    }
    /**
     * DELETE /api/timesheet/{id}
     */
    public function destroy(Request $request, string $id)
    {
        $request->merge(['id' => $id]);
        $service = new UserService();
        $resp = $service->deleteTimesheet($request);
        return response($resp);
    }

    /**
     * PUT /api/timesheet/{id}
     */
    public function update(Request $request, string $id)
    {
        $request->merge(['id' => $id]);
        $service = new UserService();
        $resp = $service->updateTimesheet($request);
        return response($resp);
    }
    /**Export excel timesheet*/
    public function exportExcel(Request $request)
    {
        $service = new UserService();
        $resp = $service->exportExcel($request);
        
        // Check if response contains binary Excel data
        if (isset($resp['is_binary']) && $resp['is_binary'] === true) {
            $filename = $resp['filename'] ?? 'timesheet-export.xlsx';
            $contentType = $resp['content_type'] ?? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
            
            return response($resp['data'])
                ->header('Content-Type', $contentType)
                ->header('Content-Disposition', 'attachment; filename="' . $filename . '"')
                ->header('Cache-Control', 'no-cache, no-store, must-revalidate')
                ->header('Pragma', 'no-cache')
                ->header('Expires', '0');
        }
        
        return response($resp);
    }
}


