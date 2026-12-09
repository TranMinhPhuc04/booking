<?php

namespace App\Http\Controllers\Api;

use App\Models\ServiceBookingStatusChangeLog;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Auth;
use App\Http\Controllers\Controller;

class ServiceBookingLogController extends Controller
{
    public function index(Request $req)
    {
        $validated = $req->validate([
            'bookingId'        => 'nullable|string|size:36',
            'serviceBookingId' => 'nullable|string|size:36',
        
            'from'             => 'nullable|date|date_format:Y-m-d',
            'to'               => 'nullable|date|date_format:Y-m-d|after_or_equal:from',
        
            'toStatus'         => 'nullable|in:Pending,Approved,Undentified,Done,Rejected,AnyTherapist,WaitingPayment,Completed,InService,Expired,PartialPaid,Misinformation',
        
            'page'             => 'nullable|integer|min:1',
            'limit'            => 'nullable|integer|min:1|max:100',
        
            'sort'             => 'nullable|in:created_at,-created_at',
        ]);

        $tenantId = $validated['tenantId'] ?? $req->header('X-Tenant-Id');
        $tenantId = Auth::user()->tenant_id ?? $tenantId;

        $page  = max(1, (int)($validated['page']  ?? 1));
        $limit = min(100, max(1, (int)($validated['limit'] ?? 20)));
        $sort  = $validated['sort'] ?? '-created_at';

        $orderCol = ltrim($sort, '-');
        $orderDir = str_starts_with($sort, '-') ? 'desc' : 'asc';

        $qb = ServiceBookingStatusChangeLog::query()
            ->select([
                'id','tenant_id','booking_id','service_booking_id',
                'old_status_request','new_status_request',
                'changed_by_employee_id','created_at',
            ])
            ->when($tenantId, fn($q) => $q->where('tenant_id', $tenantId))
            ->when($validated['bookingId']        ?? null, fn($q,$v) => $q->where('booking_id', $v))
            ->when($validated['serviceBookingId'] ?? null, fn($q,$v) => $q->where('service_booking_id', $v))
            ->when($validated['from']             ?? null, fn($q,$v) => $q->where('created_at','>=',$v))
            ->when($validated['to']               ?? null, fn($q,$v) => $q->where('created_at','<=',$v))
            ->when($validated['toStatus']         ?? null, fn($q,$v) => $q->where('new_status_request',$v))
            ->orderBy($orderCol, $orderDir);

        $paginator = $qb->paginate($limit, ['*'], 'page', $page)->withQueryString();

        $tz = 'Asia/Ho_Chi_Minh';
        $items = $paginator->getCollection()->map(function (ServiceBookingStatusChangeLog $r) use ($tz) {
            return [
                'id'                => $r->id,
                'tenantId'          => $r->tenant_id,
                'bookingId'         => $r->booking_id,
                'serviceBookingId'  => $r->service_booking_id,
                'old'               => $r->old_status_request,
                'new'               => $r->new_status_request,
                'by'                => $r->changed_by_employee_id,
                'at'                => $r->created_at?->copy()->timezone($tz)->toIso8601String(),
            ];
        });

        return response()->json([
            'tenantId' => $tenantId,
            'range' => [
                'from' => $validated['from'] ?? null,
                'to'   => $validated['to'] ?? null
            ],
            'filters' => [
                'bookingId'        => $validated['bookingId']        ?? null,
                'serviceBookingId' => $validated['serviceBookingId'] ?? null,
                'toStatus'         => $validated['toStatus']         ?? null,
            ],
            'data' => $items,
            'meta' => [
                'page'       => $paginator->currentPage(),
                'limit'      => $paginator->perPage(),
                'total'      => method_exists($paginator,'total') ? $paginator->total() : null,
                'totalPages' => method_exists($paginator,'lastPage') ? $paginator->lastPage() : null,
                'sort'       => $sort,
            ]
        ]);
    }
}
