<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\EmployeeProfile;
use App\Models\Location;
use App\Models\Role;
use App\Models\Admin;
use App\Models\RosterTherapistBookingView;
use App\Models\RosterTherapistBookingView2;
use App\Models\RosterWeekView;
use App\Models\Service;
use App\Models\ServiceBooking;
use App\Models\Role2;
use App\Models\TherapistBusyTime;
use App\Models\TherapistAvailability;
use App\Models\WeeklyRevenueTarget;
use App\Models\MonthlyRevenueTarget;
use App\Services\TherapistService;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Http\Request;
use Log;
use Illuminate\Database\Eloquent\Model;
use App\Scopes\TenantScope;
use Illuminate\Support\Facades\DB;
class Availability extends Model
{
    public const STATUS_APPROVE = 'approve';
    public const STATUS_CANCEL = 'cancel';
    public const STATUS_PENDING = 'pending';
    public const STATUS_WAITINGPAYMNET = 'WaitingPayment';
}


class RosterController extends Controller
{
    private string $roleTherapist = 'therapist';


  public function index(Request $request, TenantScope $scope)
{
    try {
        // Lấy các header và param cần thiết
   $perPage = (int) $request->query('per_page', 15);
        $page    = (int) $request->query('page', 1);
        $locationId = $request->location_id;
        $tenantId   = $request->header('X-Tenant-Id');
        $roleId     = $request->header('X-User-Role');
        $userId     = $request->header('X-User-Id');


        $date       = $request->date; // <-- Lấy ngày từ request
$start = $request->query('start_date');
$end   = $request->query('end_date');
 
        // 1. Xây dựng base query và filter theo location nếu có
    $baseQuery = RosterTherapistBookingView::query()
    ->where('tenant_id', $tenantId);
        if ($locationId) {
            $baseQuery->where('location_id', $locationId);
        }

        // 2. Đếm tổng số bản ghi trước khi áp role-filter
        $totalCount = $baseQuery->count();

        // 3. Clone để áp filter theo role (nếu role là therapist)
     // 3. Clone để áp filter theo role (nếu role là therapist)
$filteredQuery = clone $baseQuery;

// Role fallback logic (giữ lại đoạn này trong try block)
$roleName = null;

// 1. Nếu có sẵn roleId từ header thì dùng luôn
if (!empty($roleId)) {
    $roleName = Role::where('id', $roleId)
      //  ->where('tenant_id', $tenantId)
        ->value('name');
} else {
    // 2. Tìm trong employee_profiles
    $employee = EmployeeProfile::where('id', $userId)
      //  ->where('tenant_id', $tenantId)
        ->first();

    if ($employee && $employee->role_id) {
        $roleName = Role::where('id', $employee->role_id)
           // ->where('tenant_id', $tenantId)
            ->value('name');
    } else {
        // 3. Tìm trong admins nếu không có trong employee_profiles
        $admin = Admin::where('id', $userId)
           // ->where('tenant_id', $tenantId)
            ->first();

        if ($admin && $admin->role_id) {
            $roleName = Role::where('id', $admin->role_id)
               // ->where('tenant_id', $tenantId)
                ->value('name');
        }
    }
}
if ($roleName && strtolower($roleName) === 'therapist') {
    $filteredQuery->where('employee_id', $userId);
}


        // 4. Đếm số sau role-filter
        $filteredCount = $filteredQuery->count();

        // 5. Lấy data cuối cùng

       $paginator = $filteredQuery
            ->paginate($perPage, ['*'], 'page', $page);
        // Lấy collection để xử lý tiếp
        $items = $paginator->getCollection();

        // 6. Lấy thêm availability theo ngày nếu truyền vào
    $items->each(function ($item) use ($start, $end, $date) {
            $query = TherapistAvailability::where('therapist_id', $item->employee_id)
                ->where('location_id', $item->location_id);
 if (! empty($date)) {
        // nếu có date thì chỉ lấy đúng ngày đó
        $query->where('date', $date);
    } elseif ($start || $end) {
        // nếu không có date mà có start/end thì lọc theo khoảng
        if ($start && $end) {
            $query->whereBetween('date', [$start, $end]);
        } elseif ($start) {
            $query->where('date', '>=', $start);
        } else {
            $query->where('date', '<=', $end);
        }
    }

            $item->availability = $query->get();
        });

          $roleFilter = strtolower($request->query('rolename', ''));
$filterRoleId   = null;
            $empIds         = $adminIds = [];
            $empCreators    = collect();
            $adminCreators  = collect();
$allCreatorIds = collect($items)
    ->pluck('service_bookings')  // mảng mảng bookings
    ->flatten(1)                 // thành 1 mảng chiều
    ->pluck('created_by_employee_id')
    ->unique()
    ->filter()                   // loại null/empty
    ->values()
    ->all();

// 2) Query EmployeeProfile và Admin cho những ID đó
$empCreators = EmployeeProfile::withoutGlobalScopes()
    ->whereIn('id', $allCreatorIds)
    ->get(['id','first_name','last_name','email'])
    ->map(function($e) {
        return [
            'id'    => $e->id,
            'name'  => trim("{$e->first_name} {$e->last_name}"),
            'email' => $e->email,
        ];
    })
    ->keyBy('id');
  

$adminCreators = Admin::whereIn('id', $allCreatorIds)
    ->get(['id','name','email'])
    ->map(function($a) {
        return [
            'id'    => $a->id,
            'name'  => $a->name,
            'email' => $a->email,
        ];
    })
    ->keyBy('id');

// 3) Gộp hai collection lại
$allCreators = $empCreators->union($adminCreators);

// 4) Áp mapping creator cho mọi service_booking
$items->each(function($item) use ($allCreators) {
    $item->service_bookings = collect($item->service_bookings)
        ->map(function($b) use ($allCreators) {
            $cid = $b['created_by_employee_id'];
            $b['creator'] = $allCreators->get($cid) ?? null;
            return $b;
        })
        ->toArray();
    // cập nhật lại count nếu cần
    $item->service_booking_count = count($item->service_bookings);
});

 $saleId = $request->query('sale_id');
    if ($saleId) {
        $items->each(function ($item) use ($saleId) {
            $filtered = collect($item->service_bookings)
                ->filter(fn($b) => $b['created_by_employee_id'] === $saleId)
                ->values();

            $item->service_bookings       = $filtered->toArray();
            $item->service_booking_count = $filtered->count();
        });
    }

$items->each(function ($item) use ($tenantId) {
    $filtered = collect($item->service_bookings)
        ->filter(fn($b) => $b['tenant_id'] === $tenantId)
        ->values();

    $item->service_bookings      = $filtered->toArray();
    $item->service_booking_count = $filtered->count();
});

$items->each(function($item) use ($date, $start, $end) {
    $filtered = collect($item->service_bookings)
        ->filter(function($b) use ($date, $start, $end) {
            $from = Carbon::parse($b['from_time']);
            $to   = Carbon::parse($b['to_time']);

            if ($date) {
                $d = Carbon::parse($date);
                // có giao cắt với nguyên ngày $d
                return $from->toDateString() <= $d->toDateString()
                    && $to->toDateString()   >= $d->toDateString();
            }

            if ($start || $end) {
                // xác định mốc đầu/cuối của khoảng lọc
                $s = $start ? Carbon::parse($start)->startOfDay() : null;
                $e = $end   ? Carbon::parse($end)->endOfDay()   : null;

                // điều kiện giao cắt: booking bắt đầu trước hoặc đúng cuối lọc
                // và booking kết thúc sau hoặc đúng đầu lọc
                if ($s && $e) {
                    return $from <= $e && $to >= $s;
                } elseif ($s) {
                    return $to >= $s;
                } else { // chỉ có $end
                    return $from <= $e;
                }
            }

            // không truyền gì: giữ hết
            return true;
        })
        ->values()
        ->toArray();

    $item->service_bookings      = $filtered;
    $item->service_booking_count = count($filtered);
});

        // 5) Lấy danh sách therapist_id duy nhất
        $therapistIds = collect($items)
            ->pluck('service_bookings')      // lấy mảng bookings
            ->flatten(1)                     // thành 1 chiều
            ->pluck('therapist_id')          // lấy therapist_id
            ->unique()
            ->filter()                       // bỏ null/empty
            ->values()
            ->all();

        // 6) Query EmployeeProfile 1 lần duy nhất
        $therapists = EmployeeProfile::whereIn('id', $therapistIds)
            ->get(['id','first_name','last_name','email','avatar'])
            ->keyBy('id');

        // 7) Map therapist vào từng booking
        $items->each(function($item) use ($therapists) {
            $item->service_bookings = collect($item->service_bookings)
                ->map(function($b) use ($therapists) {
                    $t = $therapists->get($b['therapist_id']);
                    $b['therapist'] = $t ? [
                        'id'     => $t->id,
                        'name'   => trim("{$t->first_name} {$t->last_name}"),
                        'email'  => $t->email,
                        'avatar' => $t->avatar,
                    ] : null;
                    return $b;
                })
                ->toArray();
        });


$serviceBookings = ServiceBooking::query()
    ->with('booking')
    ->whereNotIn('status_request', ['Rejected', 'WaitingPayment'])
    ->whereHas('booking', function ($q) use ($tenantId, $locationId) {
        $q->where('tenant_id', $tenantId);
        if ($locationId) {
            $q->where('location_id', $locationId);
        }
    })
    ->get();

$items->each(function ($item) use ($tenantId) {
    $filtered = collect($item->service_bookings)
        ->filter(fn($b) => $b['tenant_id'] === $tenantId)
        ->values();

    $item->service_bookings = $filtered->toArray();
    $item->service_booking_count = $filtered->count();
});
//total_revenue
$items->each(function($item) {
    $sum = collect($item->service_bookings)
        ->filter(fn($b) => ! in_array($b['status_request'], ['Rejected','Misinformation','WaitingPayment','Undentified','Expired']))
        ->sum(fn($b) => (float) $b['subtotal_after_discount']);

    $item->setAttribute('therapist_revenue', round($sum, 2));
});

// 2. Tính tổng tất cả therapist_revenue
$totalTherapistRevenue = $items->sum('therapist_revenue');

// 3. Gán tổng chung vào mỗi item (tuỳ bạn có cần)
$items->each(function($item) use ($totalTherapistRevenue) {
    $item->setAttribute('total_revenue', round($totalTherapistRevenue, 2));
});
        // 7. Trả kết quả
   $paginator->setCollection($items);
  return response()->json([
            'total'         => $paginator->total(),
            'per_page'      => $paginator->perPage(),
            'current_page'  => $paginator->currentPage(),
            'last_page'     => $paginator->lastPage(),
            'from'          => $paginator->firstItem(),
            'to'            => $paginator->lastItem(),
            'data'          => $paginator->items(),
     ]);
    } catch (\Throwable $th) {
        Log::error('internal_server_error:', ['exception' => $th]);
        return response()->json([
            'error'   => 'Internal Server Error',
            'message' => $th->getMessage(),
        ], 500);
    }
}



  public function index2(Request $request, TenantScope $scope)
{
    try {
        // Lấy các header và param cần thiết
        $perPage = (int) $request->query('per_page', 15);
        $page = (int) $request->query('page', 1);
        $locationId = $request->location_id;
        $tenantId = $request->header('X-Tenant-Id');
        $roleId = $request->header('X-User-Role');
        $userId = $request->header('X-User-Id');
        $date = $request->date;
        $start = $request->query('start_date');
        $end = $request->query('end_date');
        $saleId = $request->query('sale_id');
 
        // 1. Xây dựng base query và filter theo location nếu có
        $baseQuery = RosterTherapistBookingView2::query()
            ->where('tenant_id', $tenantId);
        
        if ($locationId) {
            $baseQuery->where('location_id', $locationId);
        }

        // 2. Xử lý role filter một cách tối ưu
        $roleName = $this->getUserRole($roleId, $userId);
        if ($roleName && strtolower($roleName) === 'therapist') {
            $baseQuery->where('employee_id', $userId);
        }

        // 3. Lấy data với pagination
        $paginator = $baseQuery->paginate($perPage, ['*'], 'page', $page);
        $items = $paginator->getCollection();

        if ($items->isEmpty()) {
            return response()->json([
                'total' => 0,
                'per_page' => $perPage,
                'current_page' => $page,
                'last_page' => 1,
                'from' => null,
                'to' => null,
                'data' => [],
            ]);
        }

        // 4. Tối ưu hóa: Lấy tất cả data cần thiết trong một lần
        $this->optimizeDataProcessing($items, $tenantId, $date, $start, $end, $saleId);

        // 5. Trả kết quả
        $paginator->setCollection($items);
        return response()->json([
            'total' => $paginator->total(),
            'per_page' => $paginator->perPage(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
            'data' => $paginator->items(),
        ]);
    } catch (\Throwable $th) {
        Log::error('internal_server_error:', ['exception' => $th]);
        return response()->json([
            'error' => 'Internal Server Error',
            'message' => $th->getMessage(),
        ], 500);
    }
}

/**
 * Lấy role của user một cách tối ưu
 */
private function getUserRole($roleId, $userId)
{
    if (!empty($roleId)) {
        // Ưu tiên kiểm tra Role2 (roles_2) theo code
        $role2 = Role2::find($roleId);
        if ($role2 && $role2->isTherapist()) {
            return 'therapist';
        }
        return Role::where('id', $roleId)->value('name');
    }

    // Tìm trong employee_profiles
    $employee = EmployeeProfile::where('id', $userId)->first();
    if ($employee && $employee->role_id) {
        return Role::where('id', $employee->role_id)->value('name');
    }

    // Thử qua Role2 theo new_role_id
    if ($employee && $employee->new_role_id) {
        $r2 = Role2::find($employee->new_role_id);
        if ($r2 && $r2->isTherapist()) {
            return 'therapist';
        }
    }

    // Tìm trong admins
    $admin = Admin::where('id', $userId)->first();
    if ($admin && $admin->role_id) {
        return Role::where('id', $admin->role_id)->value('name');
    }

    return null;
}

/**
 * Tối ưu hóa xử lý data
 */
private function optimizeDataProcessing($items, $tenantId, $date, $start, $end, $saleId)
{
    // 1. Lấy tất cả IDs cần thiết
    $allServiceBookings = collect($items)->pluck('service_bookings')->flatten(1);
    
    $creatorIds = $allServiceBookings->pluck('created_by_employee_id')->unique()->filter()->values();
    $therapistIds = $allServiceBookings->pluck('therapist_id')->unique()->filter()->values();
    $employeeIds = $items->pluck('employee_id')->unique()->values();
    $locationIds = $items->pluck('location_id')->unique()->values();

    // 2. Batch load tất cả data cần thiết
    $creators = $this->loadCreators($creatorIds);
    $therapists = $this->loadTherapists($therapistIds);
    $availabilities = $this->loadAvailabilities($employeeIds, $locationIds, $date, $start, $end);

    // 3. Xử lý từng item một lần duy nhất
    $items->each(function ($item) use ($creators, $therapists, $availabilities, $tenantId, $date, $start, $end, $saleId) {
        // Filter service bookings theo các điều kiện
        $filteredBookings = $this->filterServiceBookings(
            $item->service_bookings, 
            $tenantId, 
            $date, 
            $start, 
            $end, 
            $saleId
        );

        // Add creators và therapists
        $filteredBookings = $this->enrichBookings($filteredBookings, $creators, $therapists);

        // Update item
        $item->service_bookings = $filteredBookings;
        $item->service_booking_count = count($filteredBookings);
        $item->availability = $availabilities->get($item->employee_id, collect());
        
        // Calculate revenue
        $item->therapist_revenue = $this->calculateRevenue($filteredBookings);
    });

    // 4. Calculate total revenue
    $totalRevenue = $items->sum('therapist_revenue');
    $items->each(function ($item) use ($totalRevenue) {
        $item->total_revenue = round($totalRevenue, 2);
    });
}

/**
 * Load creators data
 */
private function loadCreators($creatorIds)
{
    if ($creatorIds->isEmpty()) {
        return collect();
    }

    $empCreators = EmployeeProfile::withoutGlobalScopes()
        ->whereIn('id', $creatorIds)
        ->get(['id', 'first_name', 'last_name', 'email'])
        ->keyBy('id')
        ->map(function ($e) {
            return [
                'id' => $e->id,
                'name' => trim("{$e->first_name} {$e->last_name}"),
                'email' => $e->email,
            ];
        });

    $adminCreators = Admin::whereIn('id', $creatorIds)
        ->get(['id', 'name', 'email'])
        ->keyBy('id')
        ->map(function ($a) {
            return [
                'id' => $a->id,
                'name' => $a->name,
                'email' => $a->email,
            ];
        });

    return $empCreators->union($adminCreators);
}

/**
 * Load therapists data
 */
private function loadTherapists($therapistIds)
{
    if ($therapistIds->isEmpty()) {
        return collect();
    }

    return EmployeeProfile::whereIn('id', $therapistIds)
        ->get(['id', 'first_name', 'last_name', 'email', 'avatar'])
        ->keyBy('id')
        ->map(function ($t) {
            return [
                'id' => $t->id,
                'name' => trim("{$t->first_name} {$t->last_name}"),
                'email' => $t->email,
                'avatar' => $t->avatar,
            ];
        });
}

/**
 * Load availabilities data
 */
private function loadAvailabilities($employeeIds, $locationIds, $date, $start, $end)
{
    if ($employeeIds->isEmpty()) {
        return collect();
    }

    $query = TherapistAvailability::whereIn('therapist_id', $employeeIds)
        ->whereIn('location_id', $locationIds);

    if (!empty($date)) {
        $query->where('date', $date);
    } elseif ($start || $end) {
        if ($start && $end) {
            $query->whereBetween('date', [$start, $end]);
        } elseif ($start) {
            $query->where('date', '>=', $start);
        } else {
            $query->where('date', '<=', $end);
        }
    }

    return $query->get()->groupBy('therapist_id');
}

/**
 * Filter service bookings
 */
private function filterServiceBookings($serviceBookings, $tenantId, $date, $start, $end, $saleId)
{
    return collect($serviceBookings)
        ->filter(function ($b) use ($tenantId, $date, $start, $end, $saleId) {
            // Filter by tenant
            if ($b['tenant_id'] !== $tenantId) {
                return false;
            }

            // Filter by sale_id
            if ($saleId && $b['created_by_employee_id'] !== $saleId) {
                return false;
            }

            // Filter by date range
            if ($date || $start || $end) {
                $from = Carbon::parse($b['from_time']);
                $to = Carbon::parse($b['to_time']);

                if ($date) {
                    $d = Carbon::parse($date);
                    return $from->toDateString() <= $d->toDateString() 
                        && $to->toDateString() >= $d->toDateString();
                }

                if ($start || $end) {
                    $s = $start ? Carbon::parse($start)->startOfDay() : null;
                    $e = $end ? Carbon::parse($end)->endOfDay() : null;

                    if ($s && $e) {
                        return $from <= $e && $to >= $s;
                    } elseif ($s) {
                        return $to >= $s;
                    } else {
                        return $from <= $e;
                    }
                }
            }

            return true;
        })
        ->values()
        ->toArray();
}

/**
 * Enrich bookings with creator and therapist data
 */
private function enrichBookings($bookings, $creators, $therapists)
{
    return collect($bookings)->map(function ($b) use ($creators, $therapists) {
        $b['creator'] = $creators->get($b['created_by_employee_id']);
        $b['therapist'] = $therapists->get($b['therapist_id']);
        return $b;
    })->toArray();
}

/**
 * Calculate revenue
 */
private function calculateRevenue($bookings)
{
    return round(
        collect($bookings)
            ->filter(fn($b) => !in_array($b['status_request'], ['Rejected', 'WaitingPayment', 'Undentified', 'Expired']))
            ->sum(fn($b) => (float) $b['subtotal_after_discount']),
        2
    );
}


//--------------------------------------------
public function bookingId(Request $request)
{
    try {
        // Validate input
        $request->validate([
            'start_date'    => 'nullable|date_format:Y-m-d',
            'end_date'      => 'nullable|date_format:Y-m-d',
            'created_at_start' => 'nullable|date_format:Y-m-d',
            'created_at_end'   => 'nullable|date_format:Y-m-d',
            'location_id'   => 'nullable|uuid|exists:locations,id',
            'sale_id'       => 'nullable|string', // Changed from array to string for URL params
            'receptionist_id' => 'nullable|string', // Changed from array to string for URL params
            'therapist_id'  => 'nullable|string', // Changed from array to string for URL params
            'search'        => 'nullable|string',
            'status_request'=> 'nullable|string',
            'per_page'      => 'nullable|integer|min:1',
            // Cho phép filter theo created_by_employee_id (ví dụ: "Customer")
            'created_by' => 'nullable|string',
        ]);

        // Parse params
        $startDateRaw = $request->query('start_date');
        $endDateRaw   = $request->query('end_date');
        $startDate    = $startDateRaw ? Carbon::parse($startDateRaw)->startOfDay() : null;
        $endDate      = $endDateRaw ? Carbon::parse($endDateRaw)->endOfDay() : null;
        
        // Parse created_at date range
        $createdAtStartRaw = $request->query('created_at_start');
        $createdAtEndRaw   = $request->query('created_at_end');
        $createdAtStart    = $createdAtStartRaw ? Carbon::parse($createdAtStartRaw)->startOfDay() : null;
        $createdAtEnd      = $createdAtEndRaw ? Carbon::parse($createdAtEndRaw)->endOfDay() : null;
        $locationId   = $request->query('location_id');
        
        // Handle array parameters that might come as comma-separated strings
        $saleIds = $request->query('sale_id');
        $saleIds = $saleIds ? (is_array($saleIds) ? $saleIds : explode(',', $saleIds)) : [];
        $saleIds = array_filter(array_map('trim', $saleIds)); // Remove empty values and trim
        
        $receptionistIds = $request->query('receptionist_id');
        $receptionistIds = $receptionistIds ? (is_array($receptionistIds) ? $receptionistIds : explode(',', $receptionistIds)) : [];
        $receptionistIds = array_filter(array_map('trim', $receptionistIds)); // Remove empty values and trim
        
        $therapistIds = $request->query('therapist_id');
        $therapistIds = $therapistIds ? (is_array($therapistIds) ? $therapistIds : explode(',', $therapistIds)) : [];
        $therapistIds = array_filter(array_map('trim', $therapistIds)); // Remove empty values and trim
        $statusRequest= $request->query('status_request');
        $perPage      = (int) $request->query('per_page', 10);
        $search       = trim($request->query('search', ''));
        $createdById  = $request->query('created_by'); // ví dụ: Customer | other

        // Creator IDs nếu search theo tên
        $creatorIds = [];
        if ($search !== '') {
            $empIds = EmployeeProfile::withoutGlobalScopes()
                ->whereRaw("CONCAT(first_name,' ',last_name) LIKE ?", ["%{$search}%"])
                ->pluck('id')->toArray();
            $adminIds = Admin::where('name', 'like', "%{$search}%")
                ->pluck('id')->toArray();
            $creatorIds = array_merge($empIds, $adminIds);
        }

        // Base query booking_ids
        $sbBase = ServiceBooking::query()
            ->when($locationId, fn($q) =>
                $q->whereHas('booking', fn($b) =>
                    $b->where('location_id', $locationId)
                )
            )
            ->when($createdAtStart && $createdAtEnd, function ($q) use ($createdAtStart, $createdAtEnd) {
                $q->whereBetween('created_at', [$createdAtStart, $createdAtEnd]);
            })
            ->when(!empty($saleIds), function ($q) use ($saleIds) {
                $q->whereHas('booking', function ($b) use ($saleIds) {
                    $b->whereIn('created_by_employee_id', $saleIds);
                });
            })
            ->when(!empty($receptionistIds), function ($q) use ($receptionistIds) {
                $q->whereHas('booking', function ($b) use ($receptionistIds) {
                    $b->whereIn('created_by_employee_id', $receptionistIds);
                });
            })
            // Filter thêm theo created_by: hỗ trợ đặc biệt "Customer", "Receptionist", "Other"
            ->when($createdById, function ($q) use ($createdById) {
                // created_by = other => lấy các booking còn lại (không phải sale, therapist, receptionist, customer)
                if ($createdById === 'other') {
                    $roleNames = ['sale', 'receptionist'];
                    $excludeIds = EmployeeProfile::withoutGlobalScopes()
                        ->whereHas('role', function ($r) use ($roleNames) {
                            $r->whereIn('name', $roleNames);
                        })
                        ->pluck('id')
                        ->toArray();

                    $q->whereHas('booking', function ($b) use ($excludeIds) {
                        // loại customer (NULL), loại literal 'Customer', và các employee có role thuộc excludeIds
                        $b->whereNotNull('created_by_employee_id')
                          ->where('created_by_employee_id', '!=', 'Customer')
                          ->whereNotIn('created_by_employee_id', $excludeIds);
                    });
                } else {
                    // Mặc định: lọc theo đúng id truyền vào
                    $q->whereHas('booking', function ($b) use ($createdById) {
                        $b->where('created_by_employee_id', $createdById);
                    });
                }
            })
            ->when(!empty($therapistIds), fn($q) =>
                $q->whereIn('therapist_id', $therapistIds)
            )
            // Lọc theo khoảng ngày nếu có truyền, nếu không thì bỏ qua range
            ->when($startDate && $endDate, function ($q) use ($startDate, $endDate, $statusRequest) {
                $q->where(function($qq) use ($startDate, $endDate, $statusRequest) {
                    // Chỉ bao gồm "Undentified" nếu có truyền status_request=Undentified
                    if ($statusRequest === 'Undentified') {
                        $qq->where('status_request', 'Undentified');
                    }
                    
                    $qq->orWhere(function($q2) use ($startDate, $endDate) {
                        $q2->betweenDates($startDate, $endDate);
                    });
                });
            })
            // Mặc định loại bỏ booking "Undentified" nếu không truyền status_request
            ->when(!$statusRequest && (!$startDate || !$endDate), function ($q) {
                $q->where('status_request', '!=', 'Undentified');
            })
            // Search theo booking/therapist
            ->when($search !== '', function($q) use ($search, $creatorIds) {
                $q->where(function($q2) use ($search, $creatorIds) {
                    $q2->whereHas('booking', function($b) use ($search, $creatorIds) {
                        $b->where(function($bb) use ($search) {
                            $bb->where('booking_code','like', "%{$search}%")
                               ->orWhere('first_name','like', "%{$search}%")
                               ->orWhere('last_name','like', "%{$search}%")
                               ->orWhere('phone','like', "%{$search}%")
                               ->orWhere('email','like', "%{$search}%")
                               ->orWhereRaw("CONCAT(first_name,' ',last_name) LIKE ?", ["%{$search}%"]);
                        })
                        ->orWhereIn('created_by_employee_id', $creatorIds);
                    });
                });
            });

        // Lấy booking_ids
        $bookingIds = $sbBase->distinct()->pluck('booking_id')->toArray();

        if (empty($bookingIds)) {
            return response()->json([
                'message' => 'service_bookings_fetch_success',
                'data'    => [
                    'service_bookings' => [],
                    'pagination'       => [
                        'total' => 0, 'per_page' => $perPage,
                        'current_page' => 1, 'last_page' => 0,
                        'next_page_url' => null, 'prev_page_url' => null,
                    ],
                ],
            ]);
        }

        // Query chính
        $serviceQuery = ServiceBooking::with([
            'booking.location', 'therapist', 'service'
        ])
        ->whereIn('booking_id', $bookingIds)
        ->when(!empty($therapistIds), fn($q) =>
            $q->whereIn('therapist_id', $therapistIds)
        )
        ->when($statusRequest, fn($q) =>
            $q->where('status_request', $statusRequest)
        )
        // Mặc định loại bỏ booking "Undentified" nếu không truyền status_request
        ->when(!$statusRequest, fn($q) =>
            $q->where('status_request', '!=', 'Undentified')
        )
        ->when($startDate && $endDate, function ($q) use ($startDate, $endDate, $statusRequest) {
            $q->where(function($qq) use ($startDate, $endDate, $statusRequest) {
                $qq->whereNull('from_time'); // luôn lấy nếu from_time NULL
                
                // Chỉ bao gồm "Undentified" nếu có truyền status_request=Undentified
                if ($statusRequest === 'Undentified') {
                    $qq->orWhere('status_request', 'Undentified');
                }
                
                $qq->orWhere(function($q2) use ($startDate, $endDate) {
                    $q2->betweenDates($startDate, $endDate);
                });
            });
        })
        ->when($createdAtStart && $createdAtEnd, function ($q) use ($createdAtStart, $createdAtEnd) {
            $q->whereBetween('created_at', [$createdAtStart, $createdAtEnd]);
        })
        ->orderByRaw('CASE WHEN from_time IS NULL THEN 1 ELSE 0 END, from_time DESC');

        // Paginate
        $paginator = $serviceQuery->paginate($perPage);
        $items     = $paginator->getCollection();

        // Lấy creator info
        $allCreatorIds = $items->pluck('booking.created_by_employee_id')->filter()->unique()->values()->all();
        
        // Lọc ra các ID thực sự (không phải "Customer")
        $realIds = array_filter($allCreatorIds, function($id) {
            return $id !== 'Customer' && !is_null($id);
        });
        
        $empCreators = collect();
        $adminCreators = collect();
        
        if (!empty($realIds)) {
            $empCreators = EmployeeProfile::withoutGlobalScopes()
                ->whereIn('id', $realIds)
                ->get(['id','first_name','last_name','email'])
                ->mapWithKeys(fn($e) => [$e->id => [
                    'id' => $e->id,
                    'name' => trim("{$e->first_name} {$e->last_name}"),
                    'email' => $e->email,
                ]]);
            $adminCreators = Admin::withoutGlobalScopes()
                ->whereIn('id', $realIds)
                ->get(['id','name','email'])
                ->mapWithKeys(fn($a) => [$a->id => [
                    'id' => $a->id,
                    'name' => $a->name,
                    'email' => $a->email,
                ]]);
        }
        
        $allCreators = $empCreators->union($adminCreators);

        // Format data
        $formatted = $items->map(function($sb) use ($allCreators) {
            $data = $sb->toArray();
            $cid  = $sb->booking->created_by_employee_id;
            
            // Xử lý trường hợp "Customer"
            if ($cid === 'Customer') {
                $data['creator'] = [
                    'id' => 'Customer',
                    'name' => 'Customer',
                    'email' => null,
                ];
            } else {
                $data['creator'] = $allCreators->get($cid);
            }
            
            return $data;
        });
        $paginator->setCollection($formatted);

        return response()->json([
            'message' => 'service_bookings_fetch_success',
            'data'    => [
                'service_bookings' => $paginator->items(),
                'pagination'       => [
                    'total' => $paginator->total(),
                    'per_page' => $paginator->perPage(),
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'next_page_url' => $paginator->nextPageUrl(),
                    'prev_page_url' => $paginator->previousPageUrl(),
                ],
            ],
        ]);

    } catch (\Exception $e) {
        Log::error('ServiceBooking_list_error', [
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString(),
        ]);
        return response()->json([
            'message'     => 'ServiceBooking_list_error',
            'status_code' => 500,
            'error'       => $e->getMessage(),
        ], 500);
    }
}



//------------------------------------------
public function getWeekView(Request $request, TherapistService $therapistService)
{
    try {
        $locationId = $request->location_id;
        $tenantId   = $request->header('X-Tenant-ID');
        $startDate  = $request->input('start_date');
        $endDate    = $request->input('end_date');

        if (! $tenantId) {
            return response()->json(['error' => 'Tenant identification required'], 200);
        }

        // Phí cố định cho dịch vụ complementary (mặc định 250 nếu chưa cấu hình)
        $surcharge =  250;

        $locations = Location::where('tenant_id', $tenantId)
            ->when($locationId, fn($q) => $q->where('id', $locationId))
            ->get();

        $allWeekDates      = collect();
        $responseLocations = [];
        $allBusyTimes      = collect();

        foreach ($locations as $location) {
            // 1) Lấy therapists phù hợp
            $therapists = $therapistService->getFilteredTherapists(
                tenantId:   $tenantId,
                request:    $request,
                locationId: $location->id
            );

            // 2) Lấy availability gốc và availability ở các location khác
            $availabilities      = TherapistAvailability::where('location_id', $location->id)->get();
            $allTherapistIds     = $therapists->pluck('id')->toArray();
            $otherAvailabilities = TherapistAvailability::whereIn('therapist_id', $allTherapistIds)
                ->whereBetween('date', [$startDate, $endDate])
                ->get();

            $groupedByTherapist = $availabilities->groupBy('therapist_id');

            // 3) Lấy service bookings đã filter trạng thái & group theo ngày
            $serviceBookings = ServiceBooking::whereIn('therapist_id', $allTherapistIds)
                ->whereBetween('from_time', ["{$startDate} 00:00:00", "{$endDate} 23:59:59"])
                ->whereHas('booking', fn($q) => $q->where('location_id', $location->id))
                ->whereNotIn('status_request', [
                    'Rejected',
                    'WaitingPayment',
                    'Undentified',
                    'Expired',
                ])
                ->get()
                ->groupBy(fn($b) =>
                    $b->therapist_id . '_' . Carbon::parse($b->from_time)->format('Y-m-d')
                );

            // 4) Eager‑load Service và Booking info
            $serviceIds   = $serviceBookings->pluck('service_id')->unique()->toArray();
            $bookingIds   = $serviceBookings->pluck('booking_id')->unique()->toArray();
            $services     = Service::whereIn('id', $serviceIds)->get()->keyBy('id');
            $bookingInfos = Booking::whereIn('id', $bookingIds)->get()->keyBy('id');

            // 5) Map từng therapist
            $therapistData = $therapists->map(function ($therapist) use (
                $groupedByTherapist,
                &$allWeekDates,
                $startDate,
                $endDate,
                $serviceBookings,
                $services,
                $bookingInfos,
                $otherAvailabilities,
                $allBusyTimes,
                $location,
                $surcharge
            ) {
                $therapistId = $therapist->id;
                $records     = $groupedByTherapist->get($therapistId, collect());

                $dateList = collect(CarbonPeriod::create($startDate, $endDate))
                    ->map(fn($d) => $d->format('Y-m-d'));

                $allWeekDates = $allWeekDates->merge($dateList);

                $totalEarning = 0;

                $schedules = $dateList->map(function ($date) use (
                    $records,
                    $serviceBookings,
                    $therapistId,
                    $therapist,
                    $services,
                    $bookingInfos,
                    $otherAvailabilities,
                    $location,
                    &$totalEarning,
                    $surcharge
                ) {
                    $record      = $records->firstWhere('date', $date);
                    $dayBookings = $serviceBookings->get("{$therapistId}_{$date}", collect());

                    // Map chi tiết booking, safe‑get Collection và tính price
                    $mappedBookings = $dayBookings->map(function ($b) use (
                        $services,
                        $bookingInfos,
                        &$totalEarning,
                        $surcharge
                    ) {
                        $service     = $services->get($b->service_id);
                        $bookingInfo = $bookingInfos->get($b->booking_id);

                        // Nếu là complementary, override thành surcharge
                        if ($service && $service->is_complementary) {
                            $price = $surcharge;
                        } else {
                            $price = (float) $b->price;
                        }

                        $totalEarning += $price;

                        return [
                            'booking_id'         => $b->booking_id,
                            'service_booking_id' => $b->id,
                            'service_id'         => $b->service_id,
                            'from_time'          => $b->from_time,
                            'to_time'            => $b->to_time,
                            'status'             => $b->status,
              'status_request'             => $b->status_request,
                            'price'              => $price,
          'subtotal_after_discount' => $b->subtotal_after_discount ?? null,


                            'service'            => $service
                                                     ? ['name' => $service->name]
                                                     : null,
                            'booking'            => $bookingInfo
                                ? [
                                    'customer_name'  => $bookingInfo->first_name . ' ' . $bookingInfo->last_name,
                                    'customer_phone' => $bookingInfo->phone,
                                    'customer_email' => $bookingInfo->email,
                                ]
                                : null,
                        ];
                    })->values()->all();

                    // Kiểm tra giờ parttime ở location khác
                    $hasOtherActive = $therapist->working_type === 'parttime'
                        && $otherAvailabilities
                            ->where('therapist_id', $therapistId)
                            ->where('date', $date)
                            ->filter(fn($a) =>
                                $a->location_id !== $location->id
                                && collect($a->hours ?? [])->contains('status', 'on')
                            )
                            ->isNotEmpty();

                    // Xác định trạng thái ngày, safe‑get business_hours
                    $dayName   = Carbon::parse($date)->format('l');
                    $dayStatus = data_get($location, "business_hours.{$dayName}.status", 'off');

                    if ($dayStatus === 'off') {
                        $status = Availability::STATUS_CANCEL;
                        $hours  = [];
                    } elseif ($record) {
                        $hours      = $record->hours ?? [];
                        $activeHour = collect($hours)->contains('status', 'on');
                        $status     = $activeHour
                            ? Availability::STATUS_APPROVE
                            : Availability::STATUS_CANCEL;

                        if ($therapist->working_type === 'parttime'
                            && $activeHour
                            && $hasOtherActive
                        ) {
                            $status = Availability::STATUS_CANCEL;
                        }
                    } else {
                        $status = $therapist->working_type === 'fulltime'
                            ? Availability::STATUS_APPROVE
                            : Availability::STATUS_PENDING;
                        $hours  = [];

                        if ($therapist->working_type === 'parttime' && $hasOtherActive) {
                            $status = Availability::STATUS_CANCEL;
                        }
                    }

                    return [
                        'day'              => $dayName,
                        'date'             => $date,
                        'service_bookings' => $mappedBookings,
                        'status'           => $status,
                        'hours'            => $hours,
                    ];
                });

                // Gộp busy times
                $busyTimes = $otherAvailabilities
                    ->where('therapist_id', $therapistId)
                    ->map(fn($a) => [
                        'location_id'  => $a->location_id,
                        'therapist_id' => $a->therapist_id,
                        'date'         => $a->date,
                        'hours'        => collect($a->hours ?? [])
                                             ->filter(fn($h) => $h['status'] === 'off')
                                             ->values()
                                             ->all(),
                    ])
                    ->filter(fn($i) => count($i['hours']) > 0);

                $allBusyTimes = $allBusyTimes->merge($busyTimes);

                return [
                    'therapist_id'   => $therapistId,
                    'therapist_name' => trim("{$therapist->first_name} {$therapist->last_name}"),
                    'color'          => $therapist->color,
                    'working_type'   => $therapist->working_type ?? 'fulltime',
                    'rate_per_hour'  => $therapist->rate_per_hour  ?? 0.0,
                    'total_earning'  => round($totalEarning, 2),
                    'schedules'      => $schedules,
                ];
            });

            // Tổng doanh thu mỗi location
            $totalEarningByLocation = round($therapistData->sum('total_earning'), 2);
            $responseLocations[]    = [
                'location_id'   => $location->id,
                'location_name' => $location->name,
                'total_earning' => $totalEarningByLocation,
                'therapists'    => $therapistData,
            ];
        }

        // Tổng doanh thu toàn hệ thống
        $grandTotal = round(collect($responseLocations)->sum('total_earning'), 2);

        return response()->json([
            'start_date'          => $startDate,
            'end_date'            => $endDate,
            'locations'           => $responseLocations,
            'busy_time'           => $allBusyTimes->values(),
            'grand_total_earning' => $grandTotal,
        ], 200);

    } catch (\Throwable $th) {
        Log::error('internal_server_error:', ['exception' => $th]);
        return response()->json([
            'message'       => 'internal_server_error',
            'code'          => 9,
            'messageObject' => $th->getMessage(),
        ], 200);
    }
}

  public function rosterSummary(Request $request)
    {
        // Header/params chuẩn hoá
        $tenantId   = $this->tenantIdFrom($request);
        $locationId = $request->query('location_id');                 // có thể null
        $perPage    = (int) $request->query('per_page', 15);
        $page       = (int) $request->query('page', 1);

        $date       = $request->query('date');
        $start      = $request->query('start_date');
        $end        = $request->query('end_date');

        // Khoảng thời gian [s, e] (Carbon|null)
        [$s, $e] = $this->normalizeRange($date, $start, $end);

        // Query tổng hợp
        $q = DB::table('komo_admin_product.employee_profiles as emp')
            ->join('komo_admin_product.employee_locations as el', function ($j) {
                $j->on('el.therapist_id', '=', 'emp.id')
                  ->whereNull('el.deleted_at');
            })
            ->join('komo_admin_product.locations as loc', 'loc.id', '=', 'el.location_id')
            ->leftJoin('komo_booking_product.service_bookings as sb', function ($j) use ($tenantId, $s, $e) {
                $j->on('sb.therapist_id', '=', 'emp.id');
                $j->where('sb.tenant_id', '=', $tenantId);
                if ($s) { $j->where('sb.to_time', '>=', $s); }      // giao cắt
                if ($e) { $j->where('sb.from_time', '<=', $e); }
            })
            ->leftJoin('komo_booking_product.bookings as bk', function ($j) use ($locationId) {
                $j->on('bk.id', '=', 'sb.booking_id');
                if ($locationId) {
                    $j->where('bk.location_id', '=', $locationId); // <-- đúng cột location
                }
            })
            ->whereNull('emp.deleted_at')
            ->where('emp.status', '=', 'ACTIVE')
            ->where('emp.role_id', '=', 1) // therapist
            // Nếu muốn therapist phải thuộc location đang chọn, giữ điều kiện dưới:
            ->when($locationId, fn($qq) => $qq->where('loc.id', $locationId))
            ->groupBy('emp.id', 'emp.first_name', 'emp.last_name', 'emp.avatar', 'loc.id', 'loc.name')
            ->selectRaw("
                loc.name as location_name,
                loc.id   as location_id,
                emp.id   as employee_id,
                emp.first_name, emp.last_name, emp.avatar,
                CAST(SUM(CASE WHEN sb.status_request = 'Approved' THEN sb.price ELSE 0 END) AS SIGNED) AS therapist_revenue,
                COUNT(sb.id) AS service_booking_count,
                MAX(sb.created_at) AS latest_created_at,
                MAX(bk.booking_code) AS latest_booking_code
            ");

        // Paginate thủ công cho query có GROUP BY
        $total = DB::query()->fromSub($q, 'x')->count();   // đếm sau group
        $rows  = $q->forPage($page, $perPage)->get();

        return response()->json([
            'total'        => $total,
            'per_page'     => $perPage,
            'current_page' => $page,
            'last_page'    => (int) ceil($total / $perPage),
            'data'         => $rows->map(fn($r) => [
                'location_id'          => $r->location_id,
                'location_name'        => $r->location_name,
                'employee_id'          => $r->employee_id,
                'name'                 => trim(($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                'avatar'               => $r->avatar,
                'service_booking_count'=> (int) $r->service_booking_count,
                'therapist_revenue'    => (float) $r->therapist_revenue,
                'latest_created_at'    => $r->latest_created_at,
                'latest_booking_code'  => $r->latest_booking_code,
            ]),
        ]);
    }

    /**
     * GET /api/v2/rosters/details
     * Chi tiết theo list therapist_ids (UUID), filter ngày/location/sale
     */
    public function rosterDetails(Request $request)
    {
        $tenantId      = $this->tenantIdFrom($request);
        $therapistIds  = array_values((array) $request->input('therapist_ids', [])); // UUID
        $saleId        = $request->query('sale_id');
        $locationId    = $request->query('location_id');

        [$s, $e] = $this->normalizeRange($request->date, $request->start_date, $request->end_date);

        if (empty($therapistIds)) {
            return response()->json(['data' => [], 'message' => 'therapist_ids required'], 400);
        }

        // 1) Bookings
        $bookings = DB::table('komo_booking_product.service_bookings as sb')
            ->join('komo_booking_product.bookings as bk', 'bk.id', '=', 'sb.booking_id')
            ->whereIn('sb.therapist_id', $therapistIds)
            ->where('sb.tenant_id', $tenantId)
            ->when($locationId, fn($q) => $q->where('bk.location_id', $locationId))
            ->when($saleId, fn($q) => $q->where('sb.created_by_employee_id', $saleId))
            ->when($s, fn($q) => $q->where('sb.to_time',   '>=', $s))
            ->when($e, fn($q) => $q->where('sb.from_time', '<=', $e))
            ->select([
                'sb.id','sb.therapist_id','sb.status_request','sb.price',
                'sb.subtotal_after_discount','sb.from_time','sb.to_time',
                'sb.created_by_employee_id','sb.tenant_id',
                'bk.booking_code','bk.location_id',
            ])
            ->get();

        // 2) Availability (đọc JSON `hours`)
        //  - Bảng: komo_admin_product.therapist_availabilities
        //  - Cột chính: therapist_id, location_id, date, hours (JSON), is_holiday, working_type
        $rawAvail = DB::table('komo_admin_product.therapist_availabilities as ta')
            ->whereIn('ta.therapist_id', $therapistIds)
            ->when($locationId, fn($q) => $q->where('ta.location_id', $locationId))
            ->when($s, fn($q) => $q->where('ta.date', '>=', $s->toDateString()))
            ->when($e, fn($q) => $q->where('ta.date', '<=', $e->toDateString()))
            ->select([
                'ta.therapist_id',
                'ta.location_id',
                'ta.date',
                'ta.hours',         // JSON: [{"from":"2025-07-09 09:00:00","to":"2025-07-09 18:00:00","status":"on"}]
                'ta.is_holiday',
                'ta.working_type',
            ])
            ->get();

        // Parse JSON hours an toàn (support chuỗi bị escape)
        $availability = $rawAvail->map(function ($row) {
            $hours = $row->hours;

            // Nếu cột là JSON native -> đã là array/object sau khi ->get()? (tùy driver)
            // Bảo thủ: luôn decode.
            $decoded = null;

            if (is_string($hours)) {
                // Một số hàng example có chuỗi JSON bị double-quote + escaped.
                // Thử decode trực tiếp:
                $decoded = json_decode($hours, true);
                if (json_last_error() !== JSON_ERROR_NONE) {
                    // Thử strip slashes rồi decode lại
                    $decoded = json_decode(stripslashes($hours), true);
                }
            } elseif (is_array($hours) || is_object($hours)) {
                $decoded = json_decode(json_encode($hours), true);
            }

            if (!is_array($decoded)) {
                $decoded = []; // fallback
            }

            // Giữ lại các slot có status 'on', chuẩn hóa key
            $slots = collect($decoded)
                ->filter(fn($s) => isset($s['status']) ? strtolower($s['status']) === 'on' : true)
                ->map(function ($s) {
                    return [
                        'from_time' => $s['from'] ?? null,
                        'to_time'   => $s['to']   ?? null,
                        'status'    => $s['status'] ?? 'on',
                    ];
                })
                ->values()
                ->all();

            return [
                'therapist_id' => $row->therapist_id,
                'location_id'  => $row->location_id,
                'date'         => $row->date,
                'working_type' => $row->working_type,
                'is_holiday'   => (int) $row->is_holiday,
                'slots'        => $slots, // mảng slot theo ngày
            ];
        });

        $byTherapistAvail = $availability->groupBy('therapist_id')->map(fn($rows) => $rows->values());

        // 3) Creator mapping (UNION ALL 1 lần)
        $creatorIds = $bookings->pluck('created_by_employee_id')->filter()->unique()->values();
        $creators = DB::table(DB::raw("
            (
               SELECT id, CONCAT(COALESCE(first_name,''),' ',COALESCE(last_name,'')) AS name, email
               FROM komo_admin_product.employee_profiles
               UNION ALL
               SELECT id, name, email
               FROM komo_admin_product.admins
            ) c
        "))
        ->whereIn('c.id', $creatorIds)
        ->get()
        ->keyBy('id');

        // 4) Map bookings theo therapist
        $byTherapistBookings = $bookings->groupBy('therapist_id')->map(function ($rows) use ($creators) {
            return $rows->map(function ($b) use ($creators) {
                $creator = $creators->get($b->created_by_employee_id);
                return [
                    'id'        => $b->id,
                    'status_request'    => $b->status_request,
                    'price'     => (float) $b->price,
                    'subtotal_after_discount' => (float) $b->subtotal_after_discount,
                    'from_time' => $b->from_time,
                    'to_time'   => $b->to_time,
                    'booking_code' => $b->booking_code,
                    'creator'   => $creator ? [
                        'id'    => $creator->id ?? null,
                        'name'  => $creator->name ?? null,
                        'email' => $creator->email ?? null,
                    ] : null,
                ];
            })->values();
        });

        // 5) Revenue từng therapist + tổng
        $revenueByTherapist = $bookings
            ->filter(fn($b) => !in_array($b->status_request, ['Rejected','WaitingPayment','Undentified','Expired']))
            ->groupBy('therapist_id')
            ->map(fn($rows) => round($rows->sum('subtotal_after_discount'), 2));

        $totalRevenue = round($revenueByTherapist->sum(), 2);

        // 6) Build payload theo danh sách yêu cầu
        $payload = collect($therapistIds)->map(function ($tid) use ($byTherapistBookings, $byTherapistAvail, $revenueByTherapist, $totalRevenue) {
            $listBookings = $byTherapistBookings->get($tid, collect());
            $listAvail    = $byTherapistAvail->get($tid, collect());

            return [
                'therapist_id'          => $tid,
                'service_bookings'      => $listBookings,
                'service_booking_count' => $listBookings->count(),
                // availability trả theo ngày: [{date, working_type, is_holiday, slots:[{from_time,to_time,status}]}]
                'availability'          => $listAvail,
                'therapist_revenue'     => (float) $revenueByTherapist->get($tid, 0.0),
                'total_revenue'         => (float) $totalRevenue,
            ];
        });

        return response()->json(['data' => $payload]);
    }

    /**
     * GET /api/v2/rosters/therapists-available
     * Trả danh sách therapist có availability "on" theo date (và location optional)
     * Query: date (Y-m-d, required), location_id (uuid, optional)
     */
    public function therapistsAvailableByDate(Request $request)
    {
        $tenantId   = $this->tenantIdFrom($request);
        $date       = $request->query('date');
        $locationId = $request->query('location_id');
        // Role-based restriction: if current user is therapist, only return their data
        $userId     = $request->header('X-User-Id');
        $roleId     = $request->header('X-User-Role');
        $roleName   = $this->getUserRole($roleId, $userId);
        $isTherapistUser = $roleName && strtolower($roleName) === 'therapist' && !empty($userId);

        if (!$date) {
            return response()->json(['message' => 'date is required'], 422);
        }

        // Get therapist role_id from roles_2 table
        $therapistRoleId = DB::table('roles_2')
            ->where('tenant_id', $tenantId)
            ->where('code', 'therapist')
            ->value('id');

        if (!$therapistRoleId) {
            return response()->json([
                'message' => 'therapist_role_not_configured',
                'code'    => 404,
                'data'    => [],
            ], 404);
        }

        $records = TherapistAvailability::query()
            ->whereDate('date', $date)
            ->when($locationId, fn($q) => $q->where('location_id', $locationId))
            ->when($isTherapistUser, fn($q) => $q->where('therapist_id', $userId))
            ->get();

        // Parse hours JSON và gom slots theo therapist
        $slotsByTherapist = $records->map(function ($r) {
            $hours = $r->hours ?? [];
            if (is_string($hours)) {
                $hours = json_decode($hours, true) ?: [];
            }
            $slots = collect($hours)
                ->filter(fn($h) => ($h['status'] ?? '') === 'on')
                ->map(function ($h) use ($r) {
                    return [
                        'from_time'   => $h['from'] ?? null,
                        'to_time'     => $h['to'] ?? null,
                        'status'      => $h['status'] ?? 'on',
                        'location_id' => $r->location_id,
                    ];
                })
                ->values();
            return [
                'therapist_id' => $r->therapist_id,
                'slots'        => $slots,
            ];
        })
        ->groupBy('therapist_id')
        ->map(fn($rows) => $rows->flatMap(fn($x) => $x['slots'])->values());

        $available = $records->filter(function ($r) {
            $hours = $r->hours ?? [];
            if (is_string($hours)) {
                $hours = json_decode($hours, true) ?: [];
            }
            return collect($hours)->contains(fn($h) => ($h['status'] ?? '') === 'on');
        });

        $therapistIds = $available->pluck('therapist_id')->unique()->values();

        $therapists = EmployeeProfile::query()
            ->whereIn('id', $therapistIds)
            ->where('new_role_id', $therapistRoleId)
            ->where('status', 'ACTIVE')
            ->when($isTherapistUser, fn($q) => $q->where('id', $userId))
            ->get(['id','first_name','last_name','avatar','color','working_type','rate_per_hour']);

        return response()->json([
            'date'       => $date,
            'locationId' => $locationId,
            'count'      => $therapists->count(),
            'data'       => $therapists->map(fn($t) => [
                'id'            => $t->id,
                'name'          => trim(($t->first_name ?? '') . ' ' . ($t->last_name ?? '')),
                'avatar'        => $t->avatar,
                'color'         => $t->color,
                'working_type'  => $t->working_type,
                'rate_per_hour' => (float) ($t->rate_per_hour ?? 0),
                'available_therapistslot' => ($slotsByTherapist[$t->id] ?? collect())->map(function ($s) {
                    return [
                        'from_time'   => $s['from_time'],
                        'to_time'     => $s['to_time'],
                        'status'      => $s['status'],
                        'location_id' => $s['location_id'],
                    ];
                })->values(),
            ])->values(),
        ]);
    }

    /**
     * GET /api/v2/rosters/service-bookings-by-therapists
     * Query: date (Y-m-d), therapist_ids[] (UUID[]), location_id (uuid)
     * Trả danh sách service bookings trong ngày + tổng theo từng therapist
     */
    public function serviceBookingsByTherapists(Request $request)
    {
        try {
            $tenantId      = $this->tenantIdFrom($request);
            $date          = $request->query('date');
            $therapistIds  = (array) $request->query('therapist_ids', []);
            $locationId    = $request->query('location_id');
            // Role-based restriction: if current user is therapist, force therapistIds to current user
            $userId        = $request->header('X-User-Id');
            $roleId        = $request->header('X-User-Role');
            $roleName      = $this->getUserRole($roleId, $userId);
            $isTherapistUser = $roleName && strtolower($roleName) === 'therapist' && !empty($userId);

            if (!$date) {
                return response()->json(['message' => 'date is required'], 422);
            }
            if (!$locationId && empty($therapistIds)) {
                return response()->json(['message' => 'Either therapist_ids or location_id is required'], 422);
            }

            // Parse date một lần để tái sử dụng
            $start = Carbon::parse($date)->startOfDay();
            $end   = Carbon::parse($date)->endOfDay();

            // Nếu user là therapist: chỉ lấy chính user đó
            if ($isTherapistUser) {
                $therapistIds = [$userId];
            } else {
                // Nếu không truyền therapist_ids, tự động lấy danh sách theo employee_locations của location
                if (empty($therapistIds) && $locationId) {
                    // Lấy therapist từ employee_locations
                    $therapistIdsFromLocation = \App\Models\EmployeeLocation::where('location_id', $locationId)
                        ->pluck('therapist_id')
                        ->filter()
                        ->unique()
                        ->values()
                        ->all();
                    
                    // Lấy thêm các therapist có booking trong ngày tại location này
                    // (để bao gồm cả therapist mới được assign nhưng chưa có trong employee_locations)
                    $therapistIdsFromBookings = ServiceBooking::query()
                        ->whereBetween('from_time', [$start, $end])
                        ->whereNotIn('status_request', ['Rejected', 'Cancel', 'Cancelled'])
                        ->whereHas('booking', function($q) use ($tenantId, $locationId){
                            $q->where('tenant_id', $tenantId);
                            $q->where('location_id', $locationId);
                        })
                        ->whereNotNull('therapist_id')
                        ->distinct()
                        ->pluck('therapist_id')
                        ->filter()
                        ->unique()
                        ->values()
                        ->all();
                    
                    // Merge và unique để có danh sách đầy đủ
                    $therapistIds = array_values(array_unique(array_merge($therapistIdsFromLocation, $therapistIdsFromBookings)));
                }
            }

            if (empty($therapistIds)) {
                return response()->json([
                    'date' => $date,
                    'locationId' => $locationId,
                    'totals' => [],
                    'bookings' => [],
                ]);
            }

            $rows = ServiceBooking::query()
                ->with([
                    'booking:id,booking_code,location_id,first_name,last_name,deposit_amount,total_bill,booking_note',
                    'therapist:id,first_name,last_name',
                    'service:id,name',
                    // chọn đúng tên cột khóa ngoại theo schema hiện tại: booking_id
                    'paymentHistories:id,booking_id,amount'
                ])
                ->whereBetween('from_time', [$start, $end])
                ->whereIn('therapist_id', $therapistIds)
                ->whereNotIn('status_request', ['Rejected', 'Cancel', 'Cancelled'])
                ->whereHas('booking', function($q) use ($tenantId, $locationId){
                    $q->where('tenant_id', $tenantId);
                    if ($locationId) { $q->where('location_id', $locationId); }
                })
                ->get();

            // Busy times: map thành service_booking giả với status_request = 'BusyTime'
            $busyTimes = TherapistBusyTime::query()
                ->whereIn('therapist_id', $therapistIds)
                ->whereBetween('from_time', [$start, $end])
                ->get()
                ->map(function($bt){
                    // from_time và to_time đã là datetime rồi, chỉ cần format
                    return [
                        'id'              => 'busy_'.$bt->id,
                        'therapist_id'    => $bt->therapist_id,
                        'service_id'      => null,
                        'status_request'  => 'BusyTime',
                        'price'           => 0,
                        // Trả dạng full datetime như yêu cầu: YYYY-MM-DD HH:mm:ss
                        'from_time'       => Carbon::parse($bt->from_time)->format('Y-m-d H:i:s'),
                        'to_time'         => Carbon::parse($bt->to_time)->format('Y-m-d H:i:s'),
                        'description'     => $bt->description,
                        'prevent_online_booking' => $bt->prevent_online_booking ?? false,
                        'status_payment'  => false,
                        'status_booking_note' => false,
                        'booking'         => null,
                        'service'         => null,
                    ];
                });

            $byTherapist = $rows->groupBy('therapist_id');

            $mapped = $rows->map(function($b){
                // Tính toán status_payment: true nếu đã thanh toán đầy đủ (payfull), false nếu là deposit_amount
                // Logic: deposit_amount (từ Booking) + payment_history = total_bill thì là payfull
                
                // Lấy total_bill: ưu tiên total_bill từ Booking, nếu không có thì dùng subtotal_after_discount hoặc price từ ServiceBooking
                $totalBill = (float) ($b->booking->total_bill ?? $b->subtotal_after_discount ?? $b->price ?? 0);
                
                // Lấy deposit_amount từ Booking
                $deposit_amount = (float) ($b->booking->deposit_amount ?? 0);
                
                // Tính tổng payment history
                $totalPaymentHistory = 0;
                if ($b->paymentHistories && $b->paymentHistories->isNotEmpty()) {
                    $totalPaymentHistory = $b->paymentHistories->sum(function($ph) {
                        return (float) ($ph->amount ?? 0);
                    });
                }
                
                // Tính tổng đã thanh toán: deposit_amount + payment_history
                $totalPaid = $deposit_amount + $totalPaymentHistory;
                
                // Xác định status_payment
                // true = full payment (payfull), false = deposit_amount (chưa đủ)
                // Nếu deposit_amount + payment_history >= total_bill thì là payfull
                $statusPayment = $totalPaid >= $totalBill;
                
                // Tính toán status_booking_note: true nếu có note từ Booking
                $statusBookingNote = !empty($b->booking->booking_note);

                return [
                    'id'           => $b->id,
                    'therapist_id' => $b->therapist_id,
                    'service_id'   => $b->service_id,
                    'status_request' => $b->status_request,
                    'price'        => $totalBill,
                    'from_time'    => Carbon::parse($b->from_time)->format('Y-m-d H:i:s'),
                    'to_time'      => Carbon::parse($b->to_time)->format('Y-m-d H:i:s'),
                    'status_payment' => $statusPayment,
                    'status_booking_note' => $statusBookingNote,
                    'booking'      => [
                        'id'           => $b->booking->id ?? null,
                        'booking_code' => $b->booking->booking_code ?? null,
                        'location_id'  => $b->booking->location_id ?? null,
                        'customer'     => trim(($b->booking->first_name ?? '') . ' ' . ($b->booking->last_name ?? '')),
                    ],
                    'service'      => [
                        'id' => $b->service->id ?? null,
                        'name' => $b->service->name ?? null,
                    ],
                ];
            });

            // Gộp bookings thật với busy times
            $combined = $mapped->concat($busyTimes);

            $totals = $combined->groupBy('therapist_id')->map(fn($g) => [
                'count' => $g->count(),
            ]);

            return response()->json([
                'date'        => $date,
                'locationId'  => $locationId,
                'totals'      => $totals,
                'bookings'    => $combined,
            ]);
        } catch (\Throwable $th) {
            \Log::error('serviceBookingsByTherapists_error', [
                'message' => $th->getMessage(),
                'trace'   => $th->getTraceAsString(),
            ]);
            return response()->json([
                'message' => 'internal_server_error',
                'error'   => $th->getMessage(),
            ], 500);
        }
    }

    /**
     * GET /api/v2/rosters/revenue-by-date
     * Tổng doanh thu trong ngày theo danh sách therapist tại 1 location (optional),
     * loại trừ các trạng thái huỷ/từ chối.
     */
    public function totalRevenueByDate(Request $request)
    {
        $tenantId      = $this->tenantIdFrom($request);
        $date          = $request->query('date');
        $therapistIds  = (array) $request->query('therapist_ids', []);
        $locationId    = $request->query('location_id');

        if (!$date) {
            return response()->json(['message' => 'date is required'], 422);
        }
        if (!$locationId && empty($therapistIds)) {
            return response()->json(['message' => 'Either therapist_ids or location_id is required'], 422);
        }

        // Nếu không truyền therapist_ids, tự động lấy theo location
        if (empty($therapistIds) && $locationId) {
            $therapistIds = \App\Models\EmployeeLocation::where('location_id', $locationId)
                ->pluck('therapist_id')
                ->filter()
                ->unique()
                ->values()
                ->all();
        }

        if (empty($therapistIds)) {
            return response()->json([
                'date' => $date,
                'locationId' => $locationId,
                'total' => 0,
                'byTherapist' => [],
                'plannedDailyRevenue' => 0,
                'percentage' => 0,
            ]);
        }

        $start = Carbon::parse($date)->startOfDay();
        $end   = Carbon::parse($date)->endOfDay();

        $excludeStatuses = ['Rejected','Cancel','Cancelled','WaitingPayment','Undentified','Expired'];

        Log::info('RevenueByDate: Starting calculation', [
            'tenant_id' => $tenantId,
            'location_id' => $locationId,
            'date' => $date,
            'therapist_ids' => $therapistIds,
            'start' => $start->format('Y-m-d H:i:s'),
            'end' => $end->format('Y-m-d H:i:s'),
            'exclude_statuses' => $excludeStatuses
        ]);

        $rows = ServiceBooking::query()
            ->whereBetween('from_time', [$start, $end])
            ->whereIn('therapist_id', $therapistIds)
            ->whereNotIn('status_request', $excludeStatuses)
            ->whereHas('booking', function($q) use ($tenantId, $locationId){
                $q->where('tenant_id', $tenantId);
                if ($locationId) { $q->where('location_id', $locationId); }
            })
            ->get(['id','therapist_id','price','subtotal_after_discount','status_request']);

        Log::info('RevenueByDate: Service bookings found', [
            'total_bookings' => $rows->count(),
            'bookings' => $rows->map(function($r) {
                return [
                    'id' => $r->id,
                    'therapist_id' => $r->therapist_id,
                    'price' => $r->price,
                    'subtotal_after_discount' => $r->subtotal_after_discount,
                    'status_request' => $r->status_request
                ];
            })->toArray()
        ]);

        $byTherapist = $rows->groupBy('therapist_id')->map(function($g) use ($date) {
            $therapistId = $g->first()->therapist_id;
            $bookings = $g->map(function($r) {
                // Chỉ tính theo subtotal_after_discount, không dùng price
                $amount = 0;
                if (isset($r->subtotal_after_discount) && $r->subtotal_after_discount !== null) {
                    $amount = (float)$r->subtotal_after_discount;
                }
                // Nếu subtotal_after_discount = NULL hoặc không có, tính 0
                return [
                    'id' => $r->id,
                    'amount' => $amount,
                    'price' => $r->price,
                    'subtotal_after_discount' => $r->subtotal_after_discount,
                    'status_request' => $r->status_request
                ];
            });

            $total = round($bookings->sum('amount'), 2);

            Log::info("RevenueByDate: Therapist revenue calculation", [
                'therapist_id' => $therapistId,
                'date' => $date,
                'bookings_count' => $bookings->count(),
                'bookings_detail' => $bookings->toArray(),
                'total_revenue' => $total
            ]);

            return $total;
        });

        $total = round($byTherapist->sum(), 2);

        // Lấy target amount từ planner (WeeklyRevenueTarget) cho ngày đó
        $currentDate = Carbon::parse($date);
        $dateString = $currentDate->format('Y-m-d');
        
        $plannedDailyRevenue = 0;
        $percentage = 0;
        
        // Tìm weekly target mà ngày đó thuộc về (week_start <= date <= week_end)
        $weeklyTarget = WeeklyRevenueTarget::where('tenant_id', $tenantId)
            ->when($locationId, function($q) use ($locationId) {
                $q->where('location_id', $locationId);
            })
            ->where('week_start', '<=', $dateString)
            ->where('week_end', '>=', $dateString)
            ->first();
        
        if ($weeklyTarget && $weeklyTarget->target_amount > 0) {
            // Tính số ngày trong tuần (từ week_start đến week_end)
            $weekStart = Carbon::parse($weeklyTarget->week_start);
            $weekEnd = Carbon::parse($weeklyTarget->week_end);
            $daysInWeek = $weekStart->diffInDays($weekEnd) + 1; // +1 để tính cả ngày đầu và ngày cuối
            
            // Tính target amount cho ngày = weekly_target / số_ngày_trong_tuần
            $plannedDailyRevenue = round($weeklyTarget->target_amount / $daysInWeek, 2);
            
            // Tính phần trăm: (số tiền trong ngày / target amount từ planner) * 100
            if ($plannedDailyRevenue > 0) {
                $percentage = round(($total / $plannedDailyRevenue) * 100, 2);
            } else {
                $percentage = 0;
            }
            
            Log::info('RevenueByDate: Weekly target found from planner', [
                'date' => $date,
                'location_id' => $locationId,
                'weekly_target_id' => $weeklyTarget->id,
                'week_start' => $weeklyTarget->week_start,
                'week_end' => $weeklyTarget->week_end,
                'weekly_target_amount' => $weeklyTarget->target_amount,
                'days_in_week' => $daysInWeek,
                'planned_daily_revenue' => $plannedDailyRevenue,
                'actual_revenue' => $total,
                'percentage' => $percentage
            ]);
        } else {
            // Nếu không tìm thấy weekly target, thử lấy từ monthly target
            $monthlyTarget = MonthlyRevenueTarget::where('tenant_id', $tenantId)
                ->when($locationId, function($q) use ($locationId) {
                    $q->where('location_id', $locationId);
                })
                ->where('year', $currentDate->year)
                ->where('month', $currentDate->month)
                ->first();
            
            if ($monthlyTarget && $monthlyTarget->target_amount > 0) {
                // Tính số ngày trong tháng
                $daysInMonth = $currentDate->daysInMonth;
                
                // Tính target amount cho ngày = monthly_target / số_ngày_trong_tháng
                $plannedDailyRevenue = round($monthlyTarget->target_amount / $daysInMonth, 2);
                
                // Tính phần trăm: (số tiền trong ngày / target amount từ planner) * 100
                if ($plannedDailyRevenue > 0) {
                    $percentage = round(($total / $plannedDailyRevenue) * 100, 2);
                } else {
                    $percentage = 0;
                }
                
                Log::info('RevenueByDate: Monthly target found from planner', [
                    'date' => $date,
                    'location_id' => $locationId,
                    'monthly_target_id' => $monthlyTarget->id,
                    'monthly_target_amount' => $monthlyTarget->target_amount,
                    'days_in_month' => $daysInMonth,
                    'planned_daily_revenue' => $plannedDailyRevenue,
                    'actual_revenue' => $total,
                    'percentage' => $percentage
                ]);
            } else {
                // Nếu không tìm thấy target từ planner, set 0
                $plannedDailyRevenue = 0;
                $percentage = 0;
                
                Log::info('RevenueByDate: No target found from planner', [
                    'date' => $date,
                    'location_id' => $locationId,
                    'tenant_id' => $tenantId
                ]);
            }
        }

        Log::info('RevenueByDate: Final calculation', [
            'date' => $date,
            'location_id' => $locationId,
            'by_therapist' => $byTherapist->toArray(),
            'total' => $total,
            'planned_daily_revenue' => $plannedDailyRevenue,
            'percentage' => $percentage
        ]);

        return response()->json([
            'date'          => $date,
            'locationId'    => $locationId,
            'total'         => $total,
            'byTherapist'   => $byTherapist,
            'plannedDailyRevenue' => $plannedDailyRevenue,
            'percentage'   => $percentage,
        ]);
    }


    // -------------------- Private helpers --------------------

    /** Đọc tenant id từ header, hỗ trợ cả X-Tenant-Id / X-Tenant-ID */
    private function tenantIdFrom(Request $request): ?string
    {
        return $request->header('X-Tenant-Id') ?? $request->header('X-Tenant-ID');
    }

    /** Chuẩn hoá mốc thời gian lọc */
    private function normalizeRange(?string $date, ?string $start, ?string $end): array
    {
        if ($date) {
            $d = Carbon::parse($date);
            return [$d->startOfDay(), $d->endOfDay()];
        }
        $s = $start ? Carbon::parse($start)->startOfDay() : null;
        $e = $end   ? Carbon::parse($end)->endOfDay()   : null;
        return [$s, $e];
    }
}