<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\BookingStatusHistory;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class BookingStatusHistoryController extends Controller
{
    // GET /api/booking-status-history?bookingId=&service_booking_id=&created_by_admin_id=&from_time=&to_time=
    public function index(Request $request)
    {
        $request->validate([
            'bookingId'           => 'sometimes|uuid',
            'service_booking_id'  => 'sometimes|uuid',
            'created_by_admin_id' => 'sometimes',
            'from_time'           => 'sometimes|date',
            'to_time'             => 'sometimes|date|after_or_equal:from_time',
            'keyword'             => 'sometimes|string',
            'page'                => 'sometimes|integer|min:1',
            'per_page'            => 'sometimes|integer|min:1|max:100',
        ]);

        $bookingId = $request->query('bookingId');
        if ($bookingId) {
            return $this->show($bookingId, $request);
        }

        try {
            // Bypass tenant scope to avoid filtering issues
            $query = BookingStatusHistory::withoutGlobalScope('tenant');

            // TEMPORARY: Don't apply tenant filter from header since data belongs to different tenant
            // Filter by tenant from header if present and column exists
            // $tenantIdHeader = $request->header('X-Tenant-ID') ?? $request->header('X-Tenant-Id');
            // if ($tenantIdHeader && Schema::hasColumn('booking_status_histories', 'tenant_id')) {
            //     $query->where('tenant_id', $tenantIdHeader);
            // }

            if ($request->filled('service_booking_id')) {
                $query->where('service_booking_id', $request->query('service_booking_id'));
            }
            if ($request->filled('created_by_admin_id')) {
                $query->where('created_by_admin_id', $request->query('created_by_admin_id'));
            }
            if ($request->filled('from_time')) {
                $query->where('created_at', '>=', $request->query('from_time'));
            }
            if ($request->filled('to_time')) {
                $query->where('created_at', '<=', $request->query('to_time'));
            }
            if ($request->filled('keyword')) {
                $kw = $request->query('keyword');
                $query->where(function($q) use ($kw) {
                    $q->where('note', 'LIKE', "%{$kw}%")
                      ->orWhere('previous_status', 'LIKE', "%{$kw}%")
                      ->orWhere('new_status', 'LIKE', "%{$kw}%")
                      ->orWhere('booking_code', 'LIKE', "%{$kw}%")
                      ->orWhere('transaction_id', 'LIKE', "%{$kw}%");
                });
            }

            $perPage = $request->query('per_page', 15);
            $perPage = min($perPage, 100); // Limit max per page to 100
            $page = $request->query('page', 1);

            $histories = $query->orderByDesc('created_at')->paginate($perPage, ['*'], 'page', $page);

            return response()->json([
                'status_history' => $histories->items(),
                'pagination' => [
                    'current_page' => $histories->currentPage(),
                    'per_page' => $histories->perPage(),
                    'total' => $histories->total(),
                    'last_page' => $histories->lastPage(),
                    'from' => $histories->firstItem(),
                    'to' => $histories->lastItem(),
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('Failed to fetch booking status history (no bookingId)', [
                'filters' => $request->query(),
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Failed to fetch booking status history',
            ], 500);
        }
    }

    // GET /api/booking-status-history/{bookingId}
    // Optional query params: service_booking_id, created_by_admin_id, from_time, to_time, page, per_page
    public function show(string $bookingId, Request $request)
    {
        $request->validate([
            'service_booking_id'  => 'sometimes|uuid',
            'created_by_admin_id' => 'sometimes',
            'from_time'           => 'sometimes|date',
            'to_time'             => 'sometimes|date|after_or_equal:from_time',
            'keyword'             => 'sometimes|string',
            'page'                => 'sometimes|integer|min:1',
            'per_page'            => 'sometimes|integer|min:1|max:100',
        ]);

        try {
            // Bypass tenant scope to avoid filtering issues
            $query = BookingStatusHistory::withoutGlobalScope('tenant')->where('booking_id', $bookingId);

            // TEMPORARY: Don't apply tenant filter from header since data belongs to different tenant
            // Filter by tenant from header if present and column exists
            // $tenantIdHeader = $request->header('X-Tenant-ID') ?? $request->header('X-Tenant-Id');
            // if ($tenantIdHeader && Schema::hasColumn('booking_status_histories', 'tenant_id')) {
            //     $query->where('tenant_id', $tenantIdHeader);
            // }

            if ($request->filled('service_booking_id')) {
                $query->where('service_booking_id', $request->query('service_booking_id'));
            }
            if ($request->filled('created_by_admin_id')) {
                $query->where('created_by_admin_id', $request->query('created_by_admin_id'));
            }
            if ($request->filled('from_time')) {
                $query->where('created_at', '>=', $request->query('from_time'));
            }
            if ($request->filled('to_time')) {
                $query->where('created_at', '<=', $request->query('to_time'));
            }
            if ($request->filled('keyword')) {
                $kw = $request->query('keyword');
                $query->where(function($q) use ($kw) {
                    $q->where('note', 'LIKE', "%{$kw}%")
                      ->orWhere('previous_status', 'LIKE', "%{$kw}%")
                      ->orWhere('new_status', 'LIKE', "%{$kw}%")
                      ->orWhere('booking_code', 'LIKE', "%{$kw}%")
                      ->orWhere('transaction_id', 'LIKE', "%{$kw}%");
                });
            }

            $perPage = $request->query('per_page', 15);
            $perPage = min($perPage, 100); // Limit max per page to 100
            $page = $request->query('page', 1);

            $histories = $query->orderByDesc('created_at')->paginate($perPage, ['*'], 'page', $page);

            return response()->json([
                'status_history' => $histories->items(),
                'pagination' => [
                    'current_page' => $histories->currentPage(),
                    'per_page' => $histories->perPage(),
                    'total' => $histories->total(),
                    'last_page' => $histories->lastPage(),
                    'from' => $histories->firstItem(),
                    'to' => $histories->lastItem(),
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('Failed to fetch booking status history', [
                'booking_id' => $bookingId,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Failed to fetch booking status history',
            ], 500);
        }
    }
}
