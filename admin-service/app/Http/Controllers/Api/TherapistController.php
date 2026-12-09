<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ImportTherapistsRequest;
use App\Http\Requests\Therapist\TherapistIndexRequest;
use App\Models\EmployeeLocation;
use App\Models\EmployeeProfile;
use App\Models\EmployeeService;
use App\Models\Location;
use App\Models\Role;
use App\Models\Admin;
use App\Models\Roster;
use App\Models\Service;
use App\Models\ServiceBooking;
use App\Models\TherapistServicesView;
use App\Models\TherapistServicesView2;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use App\Models\Therapist;
use App\Models\TherapistAvailability;
use Carbon\Carbon;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Support\Facades\DB;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use App\Models\Role2;
use App\Models\UserPermission2;

class TherapistController extends Controller
{
    private string $roleTherapist = 'therapist';
    private function timeToTimestamp($date, $time)
    {
        return Carbon::parse($date . ' ' . $time)->format('Y-m-d H:i:s');
    }

    private function parseAvailabilityHours($hours, $date)
    {

        if (is_array($hours)) {
            $hoursArray = $hours;
        } else {

            $hoursArray = json_decode($hours, true) ?? [];
        }

        $parsedHours = [];

        foreach ($hoursArray as $hour) {
            try {

                $from = $hour['from'] ?? $hour[0] ?? null;
                $to = $hour['to'] ?? $hour[1] ?? null;

                if (!$from || !$to) {
                    continue;
                }


                if (preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/', $from)) {
                    $startTime = Carbon::parse($from);
                    $endTime = Carbon::parse($to);
                } else {
                    $startTime = Carbon::createFromFormat('Y-m-d H:i:s', $date . ' ' . $from);
                    $endTime = Carbon::createFromFormat('Y-m-d H:i:s', $date . ' ' . $to);
                }

                $parsedHours[] = [
                    'from' => $startTime->format('Y-m-d H:i:s'),
                    'to' => $endTime->format('Y-m-d H:i:s'),
                    'status' => $hour['status'] ?? 'on'
                ];
            } catch (\Exception $e) {

                Log::error("Failed to parse availability hour: " . $e->getMessage());
                continue;
            }
        }

        return $parsedHours;
    }
    private function getSaleData($tenantId)
    {
        // Get sale role from roles_2 table
        $saleRoleId = DB::table('roles_2')
            ->where('tenant_id', $tenantId)
            ->where('code', 'sale')
            ->value('id');
        
        if (!$saleRoleId) {
            return ['sales' => collect()];
        }
        
        $sales = EmployeeProfile::where('tenant_id', $tenantId)
            ->where('new_role_id', $saleRoleId)
            ->where('status', 'ACTIVE')
            ->whereNull('deleted_at')
            ->get();

        return [
            'sales' => $sales
        ];
    }
    public function index(Request $request)
    {
        try {
            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                return response()->json([
                    'error' => 'Tenant identification required',
                    'message' => 'Tenant header is missing'
                ], 400);
            }
            $serviceGroupId = $request->input('service_group_id');
            $locationId = $request->input('location_id');
            $serviceId = $request->input('service_id'); // new service_id filter
            $serviceName = $request->input('service_name'); // new service_name search filter
            $type = $request->input('type'); // "therapist" or "sale"
            $type = $request->query('type', 'therapist'); // default to therapist
            $onlyPublic = $request->boolean('only_public_services', true);
            $date = $request->query('date'); // filter by date
            $therapistId = $request->query('therapist_id'); // new therapist_id filter

            // If type is SALE, return sales list
            if ($type === 'sale') {
                // Get sale role from roles_2 table
                $saleRoleId = DB::table('roles_2')
                    ->where('tenant_id', $tenantId)
                    ->where('code', 'sale')
                    ->value('id');
                
                if (!$saleRoleId) {
                    return response()->json([]);
                }
                
                $sales = EmployeeProfile::where('tenant_id', $tenantId)
                    ->where('new_role_id', $saleRoleId)
                    ->where('status', 'ACTIVE')
                    ->whereNull('deleted_at')
                    ->get()
                    ->makeHidden(['password']); // hide password field
                return response()->json($sales);
            }

            $query = TherapistServicesView::where('tenant_id', $tenantId);

            // Add therapist_id filter if provided
            if (!empty($therapistId)) {
                $query->where('id', $therapistId);
            }

            $isActiveRaw = $request->query('isactive');
            if (!in_array($isActiveRaw, ['false', false, '0', 0], true)) {
                $query->where('status', 'ACTIVE');
            }

            if (!empty($serviceGroupId)) {
                $query->whereJsonContains('services', [['service_group_id' => $serviceGroupId]]);
            }

            if (!empty($locationId)) {
                $query->whereJsonContains('locations', $locationId);
            }

            // ✅ Filter theo service_id (giống index2) – chỉ nhận service ACTIVE
            if (!empty($serviceId)) {
                $isActiveService = Service::where('id', $serviceId)
                    ->where('tenant_id', $tenantId)
                    ->where('status', 'ACTIVE')
                    ->whereNull('deleted_at')
                    ->exists();

                if (!$isActiveService) {
                    return response()->json(collect());
                }

                // Therapist có kỹ năng service
                $therapistsWithSkill = EmployeeService::where('service_id', $serviceId)
                    ->where('brand_id', $tenantId)
                    ->whereNull('deleted_at')
                    ->pluck('employee_artist_profile_id');

                if ($therapistsWithSkill->isEmpty()) {
                    return response()->json(collect());
                }

                $query->whereIn('id', $therapistsWithSkill);
            }

            // ✅ Filter theo service_name (search theo tên service) – chỉ lấy service ACTIVE
            if (!empty($serviceName)) {
                // Tìm service_id theo tên service
                $serviceIds = Service::where('tenant_id', $tenantId)
                    ->where('status', 'ACTIVE')
                    ->where('name', 'LIKE', '%' . $serviceName . '%')
                    ->whereNull('deleted_at')
                    ->pluck('id');

                if ($serviceIds->isEmpty()) {
                    return response()->json(collect());
                }

                // Tìm therapist có kỹ năng các service này
                $therapistsWithServiceName = EmployeeService::whereIn('service_id', $serviceIds)
                    ->where('brand_id', $tenantId)
                    ->whereNull('deleted_at')
                    ->pluck('employee_artist_profile_id');

                if ($therapistsWithServiceName->isEmpty()) {
                    return response()->json(collect());
                }

                $query->whereIn('id', $therapistsWithServiceName);
            }

            if ($onlyPublic) {
                // Filter public services using JSON_SEARCH
                $query->whereRaw(
                    "JSON_SEARCH(JSON_EXTRACT(services, '$[*].visibility'), 'one', ?) IS NOT NULL",
                    ['public']
                );
            }

            $therapists = $query->get()->map(function ($t) use ($onlyPublic) {
                $services = collect($t->services);
                // Filter out deleted services (deleted_at is not null)
                $services = $services->filter(function ($s) {
                    return !isset($s['deleted_at']) || $s['deleted_at'] === null;
                });
                if ($onlyPublic) {
                    $services = $services->filter(function ($s) {
                        return isset($s['visibility']) && $s['visibility'] === 'public';
                    });
                }
                // Remove duplicate services by service id
                $services = $services->unique('id');
                $t->services = $services->values()->all();
                return $t;
            });

            $therapists->transform(function ($therapist) use ($serviceGroupId, $locationId, $date) {
                $therapist->services = collect($therapist->services ?? [])
                    ->filter(function ($service) use ($serviceGroupId) {
                        if (isset($service['deleted_at']) && $service['deleted_at'] !== null) {
                            return false;
                        }
                        return !$serviceGroupId || ($service['service_group_id'] ?? null) == $serviceGroupId;
                    })
                    ->values();

                $therapist->availability = TherapistAvailability::where('therapist_id', $therapist->id)
                    ->when(!empty($locationId), function ($query) use ($locationId) {
                        return $query->where('location_id', $locationId);
                    })
                    ->when($date, function ($query) use ($date) {
                        return $query->whereDate('date', $date);
                    })
                    ->select('location_id', 'location_name', 'rate_per_hour', 'date', 'hours', 'working_type')
                    ->get()
                    ->map(function ($availability) {
                        $location = Location::find($availability->location_id);
                        $workingHours = $location->business_hours ?? [];
                        $dayOfWeek = Carbon::parse($availability->date)->format('l');
                        $dayConfig = $workingHours[$dayOfWeek] ?? null;

                        if (!$dayConfig || $dayConfig['status'] !== 'on' || empty($dayConfig['hours'])) {
                            $availability->hours = [];
                            return $availability;
                        }

                        [$open, $close] = array_map('trim', explode('-', $dayConfig['hours']));
                        try {
                            $closeTime = Carbon::parse($close)->format('H:i');
                            $closeLimit = Carbon::parse($availability->date . ' ' . $closeTime)->subMinutes(120);
                        } catch (\Exception $e) {
                            $availability->hours = [];
                            return $availability;
                        }

                        $parsedHours = $this->parseAvailabilityHours($availability->hours, $availability->date);
                        $availability->hours = collect($parsedHours)
                            ->map(function ($hour) use ($closeLimit) {
                                $from = Carbon::parse($hour['from']);
                                $to = Carbon::parse($hour['to']);
                                if ($to->lte($closeLimit)) {
                                    return $hour;
                                }
                                if ($from->gte($closeLimit)) {
                                    return null;
                                }
                                $hour['to'] = $closeLimit->format('Y-m-d H:i:s');
                                return $hour;
                            })
                            ->filter()
                            ->values()
                            ->all();

                        return $availability;
                    });

                return $therapist;
            });

            return response()->json($therapists);
        } catch (QueryException $e) {
            Log::error('Therapist index query error', [
                'error' => $e->getMessage(),
                
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'message' => 'internal_server_error',
                'code' => 9,
                'error' => 'Database query error',
                'details' => substr($e->getMessage(), 0, 200),
            ], 500);
        } catch (\Exception $e) {
            Log::error('Therapist index error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'code' => 9,
                'error' => 'Something went wrong',
                'message' => substr($e->getMessage(), 0, 200),
            ], 500);
        }
    }

    public function index2(Request $request)
    {
        try {
            $tenantId = $request->header('X-Tenant-ID');

            if (!$tenantId) {
                return response()->json([
                    'error' => 'Tenant identification required',
                    'message' => 'Tenant header is missing'
                ], 400);
            }

            $serviceGroupId = $request->input('service_group_id');
            $locationId = $request->input('location_id');

            // Cờ bật chế độ lọc theo service + date + location
            $filterByServiceDate = $request->boolean('filter_by_service_date', false);
            $serviceId = $request->input('service_id');
            $date = $request->input('date'); // YYYY-MM-DD

            // Base query
            $query = TherapistServicesView2::where('tenant_id', $tenantId);

            $isActiveRaw = $request->query('isactive');
            if (!in_array($isActiveRaw, ['false', false, '0', 0], true)) {
                $query->where('status', 'ACTIVE');
            }

            if (!empty($serviceGroupId)) {
                $query->whereJsonContains('services', [['service_group_id' => $serviceGroupId]]);
            }

            if (!empty($locationId)) {
                $query->whereJsonContains('locations', $locationId);
            }

            // ✅ Filter theo service_id (không cần filter_by_service_date) – chỉ nhận service ACTIVE
            if (!empty($serviceId)) {
                // Validate service ACTIVE in current tenant
                $isActiveService = Service::where('id', $serviceId)
                    ->where('tenant_id', $tenantId)
                    ->where('status', 'ACTIVE')
                    ->whereNull('deleted_at')
                    ->exists();

                if (!$isActiveService) {
                    return response()->json(collect());
                }

                // Therapist có kỹ năng service
                $therapistsWithSkill = EmployeeService::where('service_id', $serviceId)
                    ->where('brand_id', $tenantId)
                    ->whereNull('deleted_at')
                    ->pluck('employee_artist_profile_id');

                if ($therapistsWithSkill->isEmpty()) {
                    return response()->json(collect());
                }

                $query->whereIn('id', $therapistsWithSkill);
            }

            // Nếu bật flag và đủ tham số thì lọc therapist theo điều kiện service/location/date
            if ($filterByServiceDate) {
                if (empty($serviceId) || empty($locationId) || empty($date)) {
                    return response()->json([
                        'message' => 'Missing parameters for filter_by_service_date',
                        'required' => ['service_id', 'location_id', 'date']
                    ], 400);
                }

                // Thuộc location
                $therapistsAtLocation = EmployeeLocation::where('location_id', $locationId)
                    ->where('brand_id', $tenantId)
                    ->whereIn('therapist_id', $therapistsWithSkill ?? [])
                    ->pluck('therapist_id');

                if ($therapistsAtLocation->isEmpty()) {
                    return response()->json(collect());
                }

                // Có availability trong ngày
                $therapistsAvailableThatDay = TherapistAvailability::whereIn('therapist_id', $therapistsAtLocation)
                    ->where('location_id', $locationId)
                    ->where('date', $date)
                    ->pluck('therapist_id')
                    ->unique()
                    ->values();

                if ($therapistsAvailableThatDay->isEmpty()) {
                    return response()->json(collect());
                }

                $query->whereIn('id', $therapistsAvailableThatDay);
            }

            // ✅ Chỉ lấy và loại bỏ field không mong muốn
            $therapists = $query->get()->each(function ($t) {
                $t->services_count = is_array($t->services) ? count($t->services) : 0;
                unset($t->services);
                unset($t->availability);
            });

            return response()->json($therapists);
        } catch (QueryException $e) {
            return response()->json([
                'message' => 'internal_server_error',
                'code' => 9,
                'details' => 'Database query error: ' . $e->getMessage(),
            ], 500);
        } catch (\Exception $e) {
            return response()->json([
                'code' => 9,
                'error' => 'Something went wrong',
                'message' => $e->getMessage(),
            ], 500);
        }
    }



    public function getListTherapistsPaginated(Request $request)
    {
        try {
            $tenantId = $request->header('X-Tenant-Id');
            if (!$tenantId) {
                return response()->json([
                    'error' => 'Tenant identification required',
                    'message' => 'Tenant header is missing'
                ], 400);
            }

            $serviceGroupId = $request->input('service_group_id');
            $locationId = $request->input('location_id');
            $serviceId = $request->input('service_id');
            $serviceName = $request->input('service_name');
            $type = $request->query('type', 'therapist');
            $onlyPublic = $request->boolean('only_public_services', true);
            $date = $request->query('date');
            $therapistId = $request->query('therapist_id');
            $searchQuery = trim($request->query('q', '')); // Search theo tên therapist

            // pagination
            $perPage = (int) $request->query('per_page', 6);
            if ($perPage <= 0) {
                $perPage = 6;
            }
            // Giới hạn tối đa để tránh truy vấn quá lớn
            $perPage = min($perPage, 100);
            
            // Đọc page number từ request
            $page = (int) $request->query('page', 1);
            if ($page < 1) {
                $page = 1;
            }

            if ($type === 'sale') {
                // Get sale role from roles_2 table with tenant_id
                $saleRoleId = DB::table('roles_2')
                    ->where('tenant_id', $tenantId)
                    ->where('code', 'sale')
                    ->value('id');
                
                if (!$saleRoleId) {
                    return response()->json([
                        'items' => [],
                        'pagination' => [
                            'current_page' => 1,
                            'per_page' => $perPage,
                            'total' => 0,
                            'last_page' => 1,
                            'from' => null,
                            'to' => null,
                        ],
                    ]);
                }
                
                $saleQuery = EmployeeProfile::where('tenant_id', $tenantId)
                    ->where('new_role_id', $saleRoleId)
                    ->where('status', 'ACTIVE')
                    ->whereNull('deleted_at');
                
                // Search theo tên nếu có param q
                if (!empty($searchQuery)) {
                    $saleQuery->where(function ($q) use ($searchQuery) {
                        $q->where('first_name', 'LIKE', '%' . $searchQuery . '%')
                          ->orWhere('last_name', 'LIKE', '%' . $searchQuery . '%')
                          ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ['%' . $searchQuery . '%']);
                    });
                }
                
                $paginator = $saleQuery->paginate($perPage, ['*'], 'page', $page);

                $mappedSales = collect($paginator->items())->each(function ($item) {
                    $item->makeHidden(['password']);
                })->values();

                return response()->json([
                    'items' => $mappedSales->all(),
                    'pagination' => [
                        'current_page' => $paginator->currentPage(),
                        'per_page' => $perPage,
                        'total' => $paginator->total(),
                        'last_page' => $paginator->lastPage(),
                        'from' => $paginator->firstItem(),
                        'to' => $paginator->lastItem(),
                    ],
                ]);
            }

            $query = TherapistServicesView::where('tenant_id', $tenantId);

            if (!empty($therapistId)) {
                $query->where('id', $therapistId);
            }

            // Search theo tên therapist nếu có param q
            if (!empty($searchQuery)) {
                $query->where(function ($q) use ($searchQuery) {
                    $q->where('first_name', 'LIKE', '%' . $searchQuery . '%')
                      ->orWhere('last_name', 'LIKE', '%' . $searchQuery . '%')
                      ->orWhereRaw("CONCAT(first_name, ' ', COALESCE(last_name, '')) LIKE ?", ['%' . $searchQuery . '%']);
                });
            }

            $isActiveRaw = $request->query('isactive');
            if (!in_array($isActiveRaw, ['false', false, '0', 0], true)) {
                $query->where('status', 'ACTIVE');
            }

            if (!empty($serviceGroupId)) {
                $query->whereJsonContains('services', [['service_group_id' => $serviceGroupId]]);
            }

            if (!empty($locationId)) {
                $query->whereJsonContains('locations', $locationId);
            }

            if (!empty($serviceId)) {
                $isActiveService = Service::where('id', $serviceId)
                    ->where('tenant_id', $tenantId)
                    ->where('status', 'ACTIVE')
                    ->whereNull('deleted_at')
                    ->exists();

                if (!$isActiveService) {
                    return response()->json([
                        'items' => [],
                        'pagination' => [
                            'current_page' => 1,
                            'per_page' => $perPage,
                            'total' => 0,
                            'last_page' => 1,
                            'from' => null,
                            'to' => null,
                        ],
                    ]);
                }

                $therapistsWithSkill = EmployeeService::where('service_id', $serviceId)
                    ->where('brand_id', $tenantId)
                    ->whereNull('deleted_at')
                    ->pluck('employee_artist_profile_id');

                if ($therapistsWithSkill->isEmpty()) {
                    return response()->json([
                        'items' => [],
                        'pagination' => [
                            'current_page' => 1,
                            'per_page' => $perPage,
                            'total' => 0,
                            'last_page' => 1,
                            'from' => null,
                            'to' => null,
                        ],
                    ]);
                }

                $query->whereIn('id', $therapistsWithSkill);
            }

            if (!empty($serviceName)) {
                $serviceIds = Service::where('tenant_id', $tenantId)
                    ->where('status', 'ACTIVE')
                    ->where('name', 'LIKE', '%' . $serviceName . '%')
                    ->whereNull('deleted_at')
                    ->pluck('id');

                if ($serviceIds->isEmpty()) {
                    return response()->json([
                        'items' => [],
                        'pagination' => [
                            'current_page' => 1,
                            'per_page' => $perPage,
                            'total' => 0,
                            'last_page' => 1,
                            'from' => null,
                            'to' => null,
                        ],
                    ]);
                }

                $therapistsWithServiceName = EmployeeService::whereIn('service_id', $serviceIds)
                    ->where('brand_id', $tenantId)
                    ->whereNull('deleted_at')
                    ->pluck('employee_artist_profile_id');

                if ($therapistsWithServiceName->isEmpty()) {
                    return response()->json([
                        'items' => [],
                        'pagination' => [
                            'current_page' => 1,
                            'per_page' => $perPage,
                            'total' => 0,
                            'last_page' => 1,
                            'from' => null,
                            'to' => null,
                        ],
                    ]);
                }

                $query->whereIn('id', $therapistsWithServiceName);
            }

            if ($onlyPublic) {
                $query->whereRaw(
                    "JSON_SEARCH(JSON_EXTRACT(services, '$[*].visibility'), 'one', ?) IS NOT NULL",
                    ['public']
                );
            }

            // Ép paginate dùng đúng per_page và page từ query để tránh fallback mặc định
            $paginator = $query->paginate($perPage, ['*'], 'page', $page);

            // Collect all unique location IDs for eager loading
            $therapists = $paginator->items();
            $therapistIds = collect($therapists)->pluck('id')->toArray();
            
            // Pre-fetch all availabilities for these therapists
            $availabilitiesQuery = TherapistAvailability::whereIn('therapist_id', $therapistIds)
                ->when(!empty($locationId), function ($q) use ($locationId) {
                    return $q->where('location_id', $locationId);
                })
                ->when($date, function ($q) use ($date) {
                    return $q->whereDate('date', $date);
                })
                ->select('therapist_id', 'location_id', 'location_name', 'rate_per_hour', 'date', 'hours', 'working_type')
                ->get()
                ->groupBy('therapist_id');
            
            // Pre-fetch all locations to avoid N+1
            $locationIds = $availabilitiesQuery->flatten(1)->pluck('location_id')->unique()->toArray();
            $locations = Location::whereIn('id', $locationIds)->get()->keyBy('id');

            $mapped = collect($therapists)->map(function ($t) use ($onlyPublic, $serviceGroupId, $availabilitiesQuery, $locations) {
                // Filter services (combine duplicate logic)
                $t->services = collect($t->services ?? [])
                    ->filter(function ($service) use ($onlyPublic, $serviceGroupId) {
                        // Filter deleted services
                        if (isset($service['deleted_at']) && $service['deleted_at'] !== null) {
                            return false;
                        }
                        // Filter by visibility
                        if ($onlyPublic && (!isset($service['visibility']) || $service['visibility'] !== 'public')) {
                            return false;
                        }
                        // Filter by service_group_id
                        if ($serviceGroupId && ($service['service_group_id'] ?? null) != $serviceGroupId) {
                            return false;
                        }
                        return true;
                    })
                    ->values()
                    ->all();

                // Get pre-fetched availabilities
                $therapistAvailabilities = $availabilitiesQuery->get($t->id, collect());
                
                $t->availability = $therapistAvailabilities->map(function ($availability) use ($locations) {
                    $location = $locations->get($availability->location_id);
                    if (!$location) {
                        $availability->hours = [];
                        return $availability;
                    }
                    
                    $workingHours = $location->business_hours ?? [];
                    $dayOfWeek = Carbon::parse($availability->date)->format('l');
                    $dayConfig = $workingHours[$dayOfWeek] ?? null;

                    if (!$dayConfig || $dayConfig['status'] !== 'on' || empty($dayConfig['hours'])) {
                        $availability->hours = [];
                        return $availability;
                    }

                    [$open, $close] = array_map('trim', explode('-', $dayConfig['hours']));
                    try {
                        $closeTime = Carbon::parse($close)->format('H:i');
                        $closeLimit = Carbon::parse($availability->date . ' ' . $closeTime)->subMinutes(120);
                    } catch (\Exception $e) {
                        $availability->hours = [];
                        return $availability;
                    }

                    $parsedHours = $this->parseAvailabilityHours($availability->hours, $availability->date);
                    $availability->hours = collect($parsedHours)
                        ->map(function ($hour) use ($closeLimit) {
                            $from = Carbon::parse($hour['from']);
                            $to = Carbon::parse($hour['to']);
                            if ($to->lte($closeLimit)) {
                                return $hour;
                            }
                            if ($from->gte($closeLimit)) {
                                return null;
                            }
                            $hour['to'] = $closeLimit->format('Y-m-d H:i:s');
                            return $hour;
                        })
                        ->filter()
                        ->values()
                        ->all();

                    return $availability;
                });

                return $t;
            });

            $paginator->setCollection($mapped);
            return response()->json([
                'items' => $paginator->items(),
                'pagination' => [
                    'current_page' => $paginator->currentPage(),
                    'per_page' => $perPage,
                    'total' => $paginator->total(),
                    'last_page' => $paginator->lastPage(),
                    'from' => $paginator->firstItem(),
                    'to' => $paginator->lastItem(),
                ],
            ]);
        } catch (QueryException $e) {
            return response()->json([
                'message' => 'internal_server_error',
                'code' => 9,
                'details' => 'Database query error: ' . $e->getMessage(),
            ], 500);
        } catch (\Exception $e) {
            return response()->json([
                'code' => 9,
                'error' => 'Something went wrong',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    public function getTenantByDomain(Request $request)
    {

        $tenantId = $request->header('X-Tenant-ID');

        if ($tenantId) {
            $tenant = \Eds\EdsPackage\Models\Tenant::where('id', $tenantId)
                ->whereNull('deleted_at')
                ->first();

            if ($tenant) {
                return response()->json([
                    'id' => $tenant->id,
                    'name' => $tenant->name,
                    'address' => $tenant->address,
                    'logo' => $tenant->logo,
                    'phone_number' => $tenant->phone_number,
                    'email' => $tenant->email,
                    'website' => $tenant->website,
                    'domain' => $tenant->domain,
                    'stripekey' => $tenant->stripekey,
                    'status' => $tenant->status,
                    'description' => $tenant->description,
                    'fb_page' => $tenant->fb_page,
                    'toc' => $tenant->toc,
                    'pac' => $tenant->pac,
                    'image_qr' => $tenant->image_qr,
                    'qr_payment ' => $tenant->qr_payment,
                    'bank_info' => $tenant->bank_info,
                    'currency' => $tenant->currency
                ]);
            }
        }


        $tenant = \Eds\EdsPackage\Models\Tenant::current();

        if ($tenant) {
            return response()->json([
                'id' => $tenant->id,
                'name' => $tenant->name,
                'address' => $tenant->address,
                'logo' => $tenant->logo,
                'phone_number' => $tenant->phone_number,
                'email' => $tenant->email,
                'website' => $tenant->website,
                'domain' => $tenant->domain,
                'fb_page' => $tenant->fb_page,
                'stripekey' => $tenant->stripekey,
                'status' => $tenant->status,
                'description' => $tenant->description,
                'toc' => $tenant->toc,
                'pac' => $tenant->pac,
            ]);
        }


        return response()->json(['error' => 'Tenant not found'], 404);
    }
    // PUT /tenant/update-by-domain
    public function updateTenantByDomain(Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');

        if (!$tenantId) {
            return response()->json(['error' => 'Tenant ID header missing'], 400);
        }

        $tenant = \Eds\EdsPackage\Models\Tenant::where('id', $tenantId)
            ->whereNull('deleted_at')
            ->first();

        if (!$tenant) {
            return response()->json(['error' => 'Tenant not found'], 404);
        }

        // Chỉ update những field được phép
        $fieldsToUpdate = [
            'name',
            'address',
            'logo',
            'phone_number',
            'email',
            'website',
            'domain',
            'status',
            'description',
            'fb_page',
            'stripekey',
            'toc',
            'poc',
        ];

        $updateData = $request->only($fieldsToUpdate);

        if (!empty($updateData)) {
            $tenant->fill($updateData);
            $tenant->save();
        }

        return response()->json([
            'message' => 'Tenant updated successfully',
            'tenant' => $tenant
        ]);
    }

    public function availableTherapists(Request $request)
    {
        $validated = $request->validate([
            'from_time' => 'required|date_format:Y-m-d H:i:s',
            'to_time' => 'required|date_format:Y-m-d H:i:s|after:from_time',
        ]);

        $from_time = $validated['from_time'];
        $to_time = $validated['to_time'];

        $busyTherapists = DB::connection('booking_db')->table('service_bookings')
            ->where(function ($query) use ($from_time, $to_time) {
                $query->whereBetween('from_time', [$from_time, $to_time])
                    ->orWhereBetween('to_time', [$from_time, $to_time])
                    ->orWhere(function ($query) use ($from_time, $to_time) {
                        $query->where('from_time', '<', $from_time)
                            ->where('to_time', '>', $to_time);
                    });
            })
            ->pluck('therapist_id');

        $availableTherapists = EmployeeProfile::whereNotIn('id', $busyTherapists)->get();

        return response()->json(['available_therapists' => $availableTherapists]);
    }

    private function attachServices($therapist, $serviceIds, $data)
    {
        Log::info("🧩 Syncing therapist services", [
            'therapist_id' => $therapist->id,
            'input_service_ids' => $serviceIds
        ]);

        // Xóa HẾT TẤT CẢ services cũ của therapist này (hard delete để dọn dẹp database)
        // withTrashed() để xóa cả những records đã bị soft delete trước đó
        $deletedCount = EmployeeService::withTrashed()
            ->where('employee_artist_profile_id', $therapist->id)
            ->forceDelete();
        Log::info("🗑️ Force deleted {$deletedCount} old service records for therapist");

        // Nếu không truyền gì (null hoặc empty array) thì chỉ cần xoá hết rồi return
        if (!is_array($serviceIds) || empty($serviceIds)) {
            Log::warning("⚠️ No service IDs provided. All services removed.");
            return;
        }

        // Lọc các ID hợp lệ trong DB
        $validServiceIds = Service::whereIn('id', $serviceIds)->pluck('id')->toArray();

        // Nếu có serviceId không hợp lệ → throw lỗi
        if (count($validServiceIds) !== count($serviceIds)) {
            $invalidIds = array_diff($serviceIds, $validServiceIds);
            Log::error("❌ Invalid service IDs: ", $invalidIds);
            throw new \Exception("Invalid service IDs: " . implode(', ', $invalidIds));
        }

        // Remove duplicates from input (chỉ giữ unique service IDs)
        $uniqueServiceIds = array_unique($validServiceIds);

        // Tạo mới TẤT CẢ services (không dùng firstOrCreate nữa để tránh race condition)
        $newRecords = [];
        foreach ($uniqueServiceIds as $serviceId) {
            $newRecords[] = [
                'id' => (string) Str::uuid(),
                'employee_artist_profile_id' => $therapist->id,
                'service_id' => $serviceId,
                'brand_id' => $therapist->tenant_id,
                'created_by_admin_id' => $data['created_by_admin_id'] ?? null,
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }

        // Bulk insert all records at once (faster and no duplicates)
        if (!empty($newRecords)) {
            EmployeeService::insert($newRecords);
            Log::info("✅ Inserted " . count($newRecords) . " new service records for therapist");
        }

        Log::info("✅ Therapist services synced successfully for therapist_id: " . $therapist->id);
    }





    private function attachLocations($therapist, $locationIds, $data)
    {
        try {
            if (!is_array($locationIds)) {
                $locationIds = []; // Cho phép truyền mảng rỗng để unassign tất cả
            }

            $validLocationIds = Location::whereIn('id', $locationIds)->pluck('id')->toArray();

            if (count($validLocationIds) !== count($locationIds)) {
                $invalidIds = array_diff($locationIds, $validLocationIds);
                return [
                    'status_code' => 500,
                    'message' => "Invalid location IDs: " . implode(',', $invalidIds),
                ];
            }

            $workingType = $data['working_type'] ?? null;

            // Với fulltime → chỉ giữ 1 location, xóa hết trước
            $finalLocationIds = $validLocationIds;
            if ($workingType === 'fulltime') {
                $finalLocationIds = [reset($validLocationIds)];
                EmployeeLocation::where('therapist_id', $therapist->id)->delete();
            } else {
                // Nếu là parttime → xóa những location không còn được gửi lên
                EmployeeLocation::where('therapist_id', $therapist->id)
                    ->whereNotIn('location_id', $finalLocationIds)
                    ->delete();
            }

            $existingLocationIds = EmployeeLocation::where('therapist_id', $therapist->id)
                ->pluck('location_id')
                ->toArray();

            $newLocationIds = array_diff($finalLocationIds, $existingLocationIds);

            $employeeLocations = [];
            foreach ($newLocationIds as $locationId) {
                $employeeLocations[] = [
                    'id' => Str::uuid(),
                    'brand_id' => $therapist->tenant_id,
                    'location_id' => $locationId,
                    'therapist_id' => $therapist->id,
                    'created_by_admin_id' => $data['created_by_admin_id'] ?? null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }

            if (!empty($employeeLocations)) {
                EmployeeLocation::insert($employeeLocations);
            }

            return $finalLocationIds;
        } catch (\Exception $e) {
            return [
                'status_code' => 500,
                'message' => $e->getMessage(),
            ];
        }
    }






    private function attachRosters($therapist, $validLocationIds, $data)
    {
        $availability = $data['availability'] ?? [];

        // Lấy danh sách ngày (7 ngày), hoặc dùng keys từ availability nếu có
        $days = !empty($availability)
            ? array_keys($availability)
            : collect(range(0, 6))->map(fn($d) => now()->startOfWeek()->addDays($d)->format('Y-m-d'))->toArray();

        $rosters = [];

        foreach ($validLocationIds as $locationId) {
            $work_hours = [];
            $break_time = [];
            $days_off = [];

            foreach ($days as $day) {
                $info = $availability[$day] ?? [];
                $hours = $info['hours'] ?? [];

                $work_hours[$day] = $hours;

                $daily_breaks = [];
                foreach ($hours as $hour) {
                    if (!empty($hour['break_time'])) {
                        $daily_breaks = array_merge($daily_breaks, $hour['break_time']);
                    }
                }
                $break_time[$day] = $daily_breaks;

                if (empty($hours)) {
                    $days_off[$day] = 'off';
                }
            }

            $rosters[] = [
                'id' => Str::uuid(),
                'therapist_id' => $therapist->id,
                'location_id' => $locationId,
                'tenant_id' => $therapist->tenant_id,
                'work_hours' => json_encode($work_hours),
                'break_time' => json_encode($break_time),
                'days_off' => json_encode($days_off),
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }

        Log::info("Final Roster Insert Data:", $rosters);

        Roster::insert($rosters);
    }

    /**
     * Generate a bright random hex color without the # symbol using HSB.
     * Hue: 0-360 (optionally spaced by index), Saturation: 20-40, Brightness: 90-100
     *
     * @param int|null $index Optional index to space hues evenly across therapists
     * @param int $total Optional total number of distinct colors to distribute
     * @return string
     */
    private function generateRandomBrightColor(int $index = null, int $total = 12): string
    {
        // Determine hue: evenly spread if index provided, else fully random
        $hue = $index !== null ? intval(($index % $total) * (360 / $total)) : rand(0, 360);
        $saturation = rand(20, 40) / 100;
        $brightness = rand(90, 100) / 100;

        $c = $brightness * $saturation;
        $x = $c * (1 - abs(fmod($hue / 60.0, 2) - 1));
        $m = $brightness - $c;

        // Determine RGB from HSB
        if ($hue < 60) {
            [$r, $g, $b] = [$c, $x, 0];
        } elseif ($hue < 120) {
            [$r, $g, $b] = [$x, $c, 0];
        } elseif ($hue < 180) {
            [$r, $g, $b] = [0, $c, $x];
        } elseif ($hue < 240) {
            [$r, $g, $b] = [0, $x, $c];
        } elseif ($hue < 300) {
            [$r, $g, $b] = [$x, 0, $c];
        } else {
            [$r, $g, $b] = [$c, 0, $x];
        }

        // Convert to 0-255 RGB
        $r = intval(($r + $m) * 255);
        $g = intval(($g + $m) * 255);
        $b = intval(($b + $m) * 255);

        return sprintf('%02X%02X%02X', $r, $g, $b); // HEX without #
    }


    public function store(Request $request)
    {
        DB::beginTransaction();
        try {

            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Tenant identification required',
                    'errors' => ['tenant_id' => 'X-Tenant-ID header is missing']
                ], 400);
            }


            $validatedData = $request->validate([
                'first_name' => 'required|string|max:255',
                'last_name' => 'nullable|string|max:255',
                'color' => 'nullable|string|max:7',
                'gender' => 'nullable|in:MALE,FEMALE,OTHER',
                'date_of_birth' => 'nullable|date',
                'email' => 'nullable|email',
                'contact.phone_number' => 'nullable|string',
                'contact.email' => 'nullable|email',
                'contact' => 'nullable|array',
                'skills' => 'nullable|array',

                'specialty' => 'nullable|string|max:255',
                'certification_details' => 'nullable|string',
                'years_of_experience' => 'nullable|integer|min:0',
                'payment_method' => 'nullable|string|max:255',
                'account_number' => 'nullable|string|max:255',
                'bank_name' => 'nullable|string|max:255',
                'swift_code' => 'nullable|string|max:255',

                'services' => 'required|array',
                'services.*' => 'uuid',

                'locations' => 'nullable|array',
                'locations.*' => 'uuid|exists:locations,id',
                'availability' => 'nullable|array',
                'working_type' => 'nullable|in:fulltime,parttime',
                'rate_per_hour' => 'nullable|numeric|min:0',
            ]);



            $role = Role::where('name', $this->roleTherapist)->first();
            if (!$role) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Therapist role not found',
                    'errors' => ['role' => 'Therapist role does not exist']
                ], 400);
            }

            // Search by 'code' field in Role2 table since the name is "Therapist/Artist"
            $role2 = Role2::where('code', $this->roleTherapist)
                ->where('tenant_id', $tenantId)
                ->first();
            if (!$role2) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Therapist role not found in this tenant',
                    'errors' => ['role' => 'Therapist role does not exist in this tenant']
                ], 400);
            }

            // Extract email from contact if not provided directly
            $email = $validatedData['email'] ?? $validatedData['contact']['email'] ?? $validatedData['contact']['Email'] ?? null;
            
            $data = array_merge($validatedData, [
                'role_id' => $role->id,
                'new_role_id' => $role2->id,
                'tenant_id' => $tenantId,
                'id' => Str::uuid(),
                'color' => $this->generateRandomBrightColor(),
                'email' => $email
            ]);


            $therapist = EmployeeProfile::create($data);


            $this->attachServices($therapist, $request->input('services'), $data);
            $locationResult = $this->attachLocations($therapist, $request->input('locations'), $data);

            // Handle potential error from attachLocations
            if (is_array($locationResult) && isset($locationResult['status_code'])) {
                return response()->json([
                    'status' => 'error',
                    'message' => $locationResult['message']
                ], $locationResult['status_code']);
            }

            $finalLocationIds = $locationResult;


            // Attach rosters using the FINAL location IDs
            $this->attachRosters($therapist, $finalLocationIds, $data);

            // Clone role_permissions_2 -> user_permissions_2 for the new therapist
            try {
                $permissionIds = DB::table('role_permissions_2')
                    ->where('role_id', $therapist->new_role_id)
                    ->pluck('permission_id')
                    ->toArray();

                if (!empty($permissionIds)) {
                    $rows = array_map(function ($pid) use ($therapist) {
                        return [
                            'user_id' => $therapist->id,
                            'permission_id' => $pid,
                            'granted_by' => null,
                            // ✅ Bảng user_permissions_2 không có created_at, updated_at, tenant_id
                        ];
                    }, $permissionIds);

                    // ✅ Log rows trước khi insert
                    Log::info('Rows to insert into user_permissions_2', ['rows' => $rows]);

                    // ✅ Thay insertOrIgnore() bằng insert() để catch được lỗi
                    $inserted = DB::table('user_permissions_2')->insert($rows);
                    
                    // ✅ Log kết quả
                    Log::info('Insert result', ['inserted' => $inserted, 'therapist_id' => $therapist->id]);
                } else {
                    Log::warning('No permission IDs found for role', [
                        'role2_id' => $therapist->new_role_id,
                        'therapist_id' => $therapist->id,
                    ]);
                }
            } catch (\Throwable $e) {
                // ✅ Log chi tiết hơn
                Log::error('Failed cloning role permissions to user permissions for therapist', [
                    'therapist_id' => $therapist->id,
                    'role2_id' => $therapist->new_role_id,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString(),
                ]);
                // ✅ Optional: Throw lại exception nếu muốn rollback transaction
                // throw $e;
            }

            // Create record in tenant_user table
            try {
                $now = now();
                DB::table('tenant_user')->insertOrIgnore([
                    'user_id' => $therapist->id,
                    'tenant_id' => $tenantId,
                    'role' => $this->roleTherapist, // 'therapist'
                    'kpi_status' => 1,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            } catch (\Throwable $e) {
                Log::warning('Failed creating tenant_user record for therapist', [
                    'therapist_id' => $therapist->id,
                    'tenant_id' => $tenantId,
                    'error' => $e->getMessage(),
                ]);
            }


            if (isset($validatedData['availability']) && is_array($validatedData['availability'])) {
                $locationIds = $request->input('locations', []);

                foreach ($validatedData['availability'] as $date => $day) {
                    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                        return response()->json([
                            'status' => 'error',
                            'message' => 'Invalid date format in availability',
                            'errors' => ['availability' => "Date $date is not in YYYY-MM-DD format"]
                        ], 400);
                    }


                    if (isset($day['hours'])) {
                        $day['hours'] = $this->parseAvailabilityHours($day['hours'], $date);
                    }

                    foreach ($locationIds as $locationId) {
                        $location = DB::table('locations')->where('id', $locationId)->first();
                        $locationName = $location ? $location->name : null;

                        $availabilityData = [
                            'id' => Str::uuid(),
                            'therapist_id' => $therapist->id,
                            'therapist_name' => $therapist->first_name . ' ' . $therapist->last_name,
                            'location_id' => $locationId,
                            'location_name' => $locationName,
                            'rate_per_hour' => $validatedData['rate_per_hour'] ?? 0.00,
                            'date' => $date,
                            'hours' => isset($day['hours']) ? json_encode($day['hours']) : null,
                            'working_type' => $validatedData['working_type'] ?? null,
                            'created_at' => now(),
                            'updated_at' => now(),
                        ];

                        $existingAvailability = DB::table('therapist_availabilities')
                            ->where('therapist_id', $therapist->id)
                            ->where('date', $date)
                            ->where('location_id', $locationId)
                            ->first();

                        if ($existingAvailability) {
                            DB::table('therapist_availabilities')
                                ->where('id', $existingAvailability->id)
                                ->update(array_merge(
                                    $availabilityData,
                                    ['updated_at' => now()]
                                ));
                        } else {
                            DB::table('therapist_availabilities')->insert($availabilityData);
                        }
                    }
                }
            }


            DB::commit();

            $locations = DB::table('locations')
                ->whereIn('id', $request->input('locations', []))
                ->select('id as location_id', 'name as location_name')
                ->get();

            return response()->json([
                'status' => 'success',
                'message' => 'Therapist created successfully',
                'data' => $therapist,
                'locations' => $locations,
            ], 201);
        } catch (ValidationException $e) {
            DB::rollBack();
            Log::error('Failed to create therapist: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'payload' => $request->all(), // ✅ Debug payload luôn
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to create therapist: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create therapist',
                'error' => $e->getMessage()
            ], 200);
        }
    }

    public function show($therapistId)
    {
        try {
            $tenantId = \Eds\EdsPackage\Models\Tenant::current()->id ?? null;

            $therapist = EmployeeProfile::where('id', $therapistId)
                ->where('tenant_id', $tenantId)
                ->firstOrFail();

            if (!$therapist) {
                return response()->json([
                    'message' => 'Therapist not found in the current tenant.'
                ], 404);
            }


            $locations = EmployeeLocation::with([
                'location' => function ($query) {
                    $query->select('id', 'name', 'brand_id', 'address', 'contact', 'business_hours', 'status');
                }
            ])
                ->where('therapist_id', $therapistId)
                ->get()
                ->pluck('location')
                ->filter()
                ->values()
                ->each(function ($location) {
                    $location->makeHidden(['created_at', 'updated_at']);
                });


            $services = EmployeeService::with([
                'service' => function ($query) {
                    $query->select('id', 'name', 'service_group_id', 'duration', 'price')
                          ->where('status', 'ACTIVE');
                }
            ])
                ->where('employee_artist_profile_id', $therapistId)
                ->get()
                ->pluck('service')
                ->filter()  // Remove null services
                ->unique('id')  // Remove duplicate services
                ->values();


            $availabilities = DB::table('therapist_availabilities')
                ->where('therapist_id', $therapistId)
                ->select('date', 'location_id', 'location_name', 'rate_per_hour', 'hours', 'working_type')
                ->get()
                ->mapWithKeys(function ($availability) {
                    return [
                        $availability->date => [
                            'location_id' => $availability->location_id,
                            'location_name' => $availability->location_name,
                            'rate_per_hour' => $availability->rate_per_hour,
                            'hours' => json_decode($availability->hours, true) ?? [],
                            'working_type' => $availability->working_type
                        ]
                    ];
                });
            $futureBookings = ServiceBooking::where('therapist_id', $therapistId)
                ->where('from_time', '>=', Carbon::now())
                ->whereNotIn('status_request', ['Rejected', 'WaitingPayment', 'Undentified', 'Expired'])
                ->with([
                    'booking:id,booking_code,first_name,last_name,email,phone,location_id',
                    'service:id,name,is_complementary'
                ])
                ->orderBy('from_time')
                ->get()
                ->map(function ($booking) {
                    return [
                        'id' => $booking->id,
                        'from_time' => $booking->from_time,
                        'to_time' => $booking->to_time,
                        'status_request' => $booking->status_request,
                        'subtotal_after_discount' => $booking->subtotal_after_discount,
                        'booking' => $booking->booking,
                        'service' => $booking->service,
                    ];
                });
            return response()->json([
                'message' => 'Successfully fetched therapist detail',
                'therapist' => array_merge(
                    $therapist->makeVisible([
                        'bank_name',
                        'certification_details',
                        'specialty',
                        'swift_code',
                        'working_type',
                        'years_of_experience',
                        'rate_per_hour',
                        'payment_method',
                    ])->toArray(),
                    [
                        'locations' => $locations->toArray(),
                        'services' => $services->toArray(),
                        'availability' => $availabilities->toArray(),
                        'future_bookings' => $futureBookings
                    ]
                )
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Server Error',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function getByType(Request $request, $type)
    {
        try {

            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                return response()->json([
                    'error' => 'Tenant identification required',
                    'message' => 'Tenant header is missing'
                ], 400);
            }


            if (!in_array($type, ['fulltime', 'parttime'])) {
                return response()->json([
                    'error' => 'Invalid type',
                    'message' => 'Type must be either fulltime or parttime'
                ], 400);
            }


            $therapists = EmployeeProfile::where('tenant_id', $tenantId)
                ->where('working_type', $type)
                ->get();

            return response()->json([
                'status' => 'success',
                'message' => 'Fetched therapists by type successfully',
                'data' => $therapists
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Server Error',
                'message' => $e->getMessage()
            ], 500);
        }
    }
    //////////////////////////////////////////////////
    public function update(Request $request, $id)
    {
        DB::beginTransaction();
        try {

            $therapist = EmployeeProfile::findOrFail($id);


            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Tenant identification required',
                    'errors' => ['tenant_id' => 'X-Tenant-ID header is missing']
                ], 400);
            }


            $validatedData = $request->validate([
                'first_name' => 'required|string|max:255',
                'last_name' => 'nullable|string|max:255',
                'gender' => 'nullable|in:MALE,FEMALE,OTHER',
                'date_of_birth' => 'nullable|date',
                'email' => 'nullable|email',
                'contact.phone_number' => 'nullable|string',
                'contact.email' => 'nullable|email',
                'services' => 'nullable|array',
                'services.*' => 'uuid',
                'locations' => 'nullable|array',
                'locations.*' => 'uuid|exists:locations,id',
                'availability' => 'nullable|array',
                'working_type' => 'nullable|string',
                'rate_per_hour' => 'nullable|numeric|min:0',
                'status' => 'nullable|in:ACTIVE,INACTIVE',
                'bank_name' => 'nullable|string|max:255',
                'account_number' => 'nullable|string|max:255',
                'swift_code' => 'nullable|string|max:255',
                'years_of_experience' => 'nullable|integer|min:0',
                'specialty' => 'nullable|string|max:255',
                'certification_details' => 'nullable|string|max:255',
                'payment_method' => 'nullable|string|max:255',
            ]);


            // Extract email from contact if not provided directly
            $email = $validatedData['email'] ?? $validatedData['contact']['email'] ?? $validatedData['contact']['Email'] ?? null;
            
            $data = array_merge($validatedData, [
                'tenant_id' => $tenantId,
                'updated_at' => now(),
                'email' => $email
            ]);
            $locationIds = $request->input('locations', []);


            if (($validatedData['status'] ?? null) === 'INACTIVE') {
                $hasFutureBookings = ServiceBooking::where('therapist_id', $therapist->id)
                    ->where('from_time', '>', Carbon::now())
                    ->exists();

                if ($hasFutureBookings) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Therapist has future bookings and cannot be set to INACTIVE',
                        'errors' => ['status' => 'Cannot deactivate therapist with future bookings']
                    ], 200);
                }
            }
            $therapist->update($data);


            if ($request->has('services')) {
                $this->attachServices($therapist, $request->input('services'), $data);
            }

            if ($request->has('locations')) {
                $validLocationIds = $this->attachLocations($therapist, $request->input('locations'), $data);
            }


            if (($validatedData['working_type'] ?? null) === 'fulltime' && isset($validLocationIds[0])) {
                $newLocationId = $validLocationIds[0];
                $newLocation = DB::table('locations')->where('id', $newLocationId)->first();

                if ($newLocation) {

                    DB::table('therapist_availabilities')
                        ->where('therapist_id', $therapist->id)
                        ->update([
                            'location_id' => $newLocationId,
                            'location_name' => $newLocation->name,
                            'updated_at' => now()
                        ]);
                }
            }

            if ($request->has('availability')) {
                // Mình đã gọi attachRosters nếu cần
                $this->attachRosters($therapist, $validLocationIds ?? [], $data);

                foreach ($validatedData['availability'] as $date => $day) {
                    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                        return response()->json([
                            'status' => 'error',
                            'message' => "Invalid date format in availability: $date",
                            'errors'  => ['availability' => "Date $date không đúng Y-m-d"]
                        ], 400);
                    }

                    if (isset($day['hours'])) {
                        $day['hours'] = $this->parseAvailabilityHours($day['hours'], $date);
                    }

                    foreach ($locationIds as $locationId) {
                        $location = Location::find($locationId);
                        $locationName = $location ? $location->name : null;

                        $payload = [
                            'therapist_name' => $therapist->first_name . ' ' . $therapist->last_name,
                            'location_name'  => $locationName,
                            'rate_per_hour'  => $validatedData['rate_per_hour'] ?? 0.00,
                            'hours'          => isset($day['hours']) ? json_encode($day['hours']) : null,
                            'working_type'   => $validatedData['working_type'] ?? null,
                            'updated_at'     => now(),
                        ];

                        TherapistAvailability::updateOrCreate(
                            [
                                'therapist_id' => $therapist->id,
                                'date'         => $date,
                                'location_id'  => $locationId,
                            ],
                            array_merge(
                                $payload,
                                [
                                    'id'         => Str::uuid(),
                                    'created_at' => now(),
                                ]
                            )
                        );
                    }
                }
            }


            DB::commit();

            return response()->json([
                'message' => 'Updated therapist successfully',
                'data' => $therapist,
            ], 200);
        } catch (ValidationException $e) {
            DB::rollBack();
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to update therapist: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update therapist',
                'error' => $e->getMessage()
            ], 200);
        }
    }



    public function destroy($id)
    {
        try {
            $therapist = EmployeeProfile::findOrFail($id);
            $therapist->delete();
            return response()->json([
                'message' => 'Therapist deleted successfully',
                'status_code' => 200
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Therapist not found',
                'message' => $e->getMessage(),
                'status_code' => 200
            ], 200);
        }
    }


    public function setAvailabilityTime(Request $request, $id)
    {
        Log::info("setAvailabilityTime");
        try {
            $therapist = EmployeeProfile::findOrFail($id);

            $data = $request->validate([
                'availability' => 'required|array',
            ]);

            foreach ($data['availability'] as $date => $day) {
                if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                    return response()->json([
                        'error' => 'Invalid date format',
                        'message' => "Date $date is not in YYYY-MM-DD format",
                        'status_code' => 400
                    ], 400);
                }

                if (!isset($day['hours']) || !is_array($day['hours'])) {
                    return response()->json([
                        'error' => 'Invalid hours format',
                        'message' => "Hours for $date must be an array",
                        'status_code' => 400
                    ], 400);
                }


                $day['hours'] = $this->parseAvailabilityHours($day['hours'], $date);

                foreach ($day['hours'] as $hour) {
                    if (!isset($hour['from'], $hour['to'], $hour['status'])) {
                        return response()->json([
                            'error' => 'Invalid time range format',
                            'message' => "Each time slot must have 'from', 'to', and 'status'",
                            'status_code' => 400
                        ], 400);
                    }
                }


                $existing = DB::table('therapist_availabilities')
                    ->where('therapist_id', $therapist->id)
                    ->where('date', $date)
                    ->first();


                DB::table('therapist_availabilities')
                    ->where('therapist_id', $therapist->id)
                    ->where('date', $date)
                    ->delete();


                DB::table('therapist_availabilities')->insert([
                    'id' => Str::uuid(),
                    'therapist_id' => $therapist->id,
                    'therapist_name' => $therapist->first_name . ' ' . $therapist->last_name,
                    'location_id' => $day['location_id'] ?? $existing?->location_id ?? '',
                    'location_name' => $day['location_name'] ?? $existing?->location_name ?? '',
                    'rate_per_hour' => $day['rate_per_hour'] ?? $existing?->rate_per_hour ?? 0.00,
                    'date' => $date,
                    'hours' => json_encode($day['hours']),
                    'working_type' => $day['working_type'] ?? $existing?->working_type ?? null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            return response()->json([
                'message' => 'Updated booking time availability successfully',
                'status_code' => 200
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Server Error',
                'message' => $e->getMessage(),
                'status_code' => 500
            ], 500);
        }
    }
    public function getAvailabilityTime($id)
    {
        Log::info("getAvailabilityTime");
        try {
            $therapist = EmployeeProfile::findOrFail($id);

            $availability = DB::table('therapist_availabilities')
                ->where('therapist_id', $therapist->id)
                ->select('date', 'location_id', 'location_name', 'rate_per_hour', 'hours', 'working_type')
                ->get()
                ->mapWithKeys(function ($availability) {

                    $hours = $availability->hours;
                    if (is_string($hours)) {

                        $hours = json_decode($hours, true);
                    }


                    if (!is_array($hours)) {
                        $hours = [];
                    }


                    $hours = $this->parseAvailabilityHours($hours, $availability->date);


                    return [
                        $availability->date => [
                            'location_id' => $availability->location_id,
                            'location_name' => $availability->location_name,
                            'rate_per_hour' => $availability->rate_per_hour,
                            'hours' => array_values($hours),
                            'working_type' => $availability->working_type
                        ]
                    ];
                });

            return response()->json([
                'message' => 'Fetched booking time availability successfully',
                'data' => $availability
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Server Error',
                'message' => $e->getMessage(),
                'status_code' => 500
            ], 500);
        }
    }



    public function setAvailabilityTimeByDate(Request $request, $id)
    {
        Log::info("setAvailabilityTimeByDate");

        try {
            $therapist = EmployeeProfile::findOrFail($id);

            $data = $request->validate([
                'date'           => 'required|date_format:Y-m-d',
                'hours'          => 'nullable|array',
                'location_id'    => 'nullable|string',
                'location_name'  => 'nullable|string',
                'rate_per_hour'  => 'nullable|numeric',
                'working_type'   => 'nullable|string',
            ]);

            // Chuẩn hoá giờ
            $data['hours'] = $this->parseAvailabilityHours($data['hours'], $data['date']);

            // Validate mỗi giờ
            foreach ($data['hours'] as $hour) {
                if (!isset($hour['from'], $hour['to'], $hour['status'])) {
                    return response()->json([
                        'error' => 'Invalid time slot',
                        'message' => "Each time slot must have 'from', 'to', and 'status'",
                        'status_code' => 400,
                    ], 200);
                }
            }

            // Sử dụng updateOrCreate thay vì thủ công
            $availability = TherapistAvailability::updateOrCreate(
                [
                    'therapist_id' => $therapist->id,
                    'date'         => $data['date'],
                ],
                [
                    'therapist_name' => $therapist->first_name . ' ' . $therapist->last_name,
                    'location_id'    => $data['location_id'],
                    'location_name'  => $data['location_name'],
                    'rate_per_hour'  => $data['rate_per_hour'] ?? 0.00,
                    'hours'          => $data['hours'],
                    'working_type'   => $data['working_type'],
                    'updated_at'     => now(),
                ]
            );

            return response()->json([
                'message'     => $availability->wasRecentlyCreated ? 'Availability created' : 'Availability updated',
                'status_code' => 200,
                'data'        => $availability,
            ]);
        } catch (\Exception $e) {
            Log::error("Availability error", ['error' => $e->getMessage()]);
            return response()->json([
                'error'       => 'Server Error',
                'message'     => $e->getMessage(),
                'status_code' => 500,
            ], 200);
        }
    }

    public function getAvailabilityTimeByDate(Request $request, $id)
    {
        try {
            $therapist = EmployeeProfile::findOrFail($id);

            $request->validate([
                'date' => 'required|date_format:Y-m-d',
            ]);

            $date = $request->query('date');

            $availabilities = DB::table('therapist_availabilities as ta')
                ->join('locations as l', 'ta.location_id', '=', 'l.id')
                ->where('ta.therapist_id', $therapist->id)
                ->where('ta.date', $date)
                ->select('ta.*', 'l.name as location_name', 'l.address as location_address_json')
                ->get();

            if ($availabilities->isEmpty()) {
                return response()->json([
                    'message' => 'No availability found for this date',
                    'status_code' => 404,
                    'data' => null,
                ], 200);
            }

            $data = $availabilities->map(function ($item) {
                $address = json_decode($item->location_address_json, true);
                return [
                    'location_id'    => $item->location_id,
                    'location_name'  => $item->location_name,
                    'address'        => $address,
                    'rate_per_hour'  => $item->rate_per_hour,
                    'working_type'   => $item->working_type,
                    'hours'          => $this->parseAvailabilityHours($item->hours, $item->date),
                    'date'           => $item->date,
                ];
            });

            return response()->json([
                'message' => 'Availability fetched successfully',
                'status_code' => 200,
                'data' => $data,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Server Error',
                'message' => $e->getMessage(),
                'status_code' => 500,
            ], 200);
        }
    }

    public function getAvailableTherapistsByConditions(Request $request)
    {
        try {



            $validated = $request->validate([
                'date' => 'required|date_format:Y-m-d',
                'from_time' => 'required|date_format:Y-m-d H:i:s',
                'to_time' => 'required|date_format:Y-m-d H:i:s|after:from_time',
                'location_id' => 'required|uuid|exists:locations,id',
                'service_id' => 'required|uuid'
            ]);





            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                return response()->json(['error' => 'X-Tenant-ID header is missing'], 400);
            }


            $bookingStart = Carbon::parse($validated['from_time']);
            $bookingEnd = Carbon::parse($validated['to_time']);
            $bookingDate = $bookingStart->format('Y-m-d');





            $therapistsWithSkill = EmployeeService::where('service_id', $validated['service_id'])
                ->where('brand_id', $tenantId)
                ->pluck('employee_artist_profile_id');




            if ($therapistsWithSkill->isEmpty()) {
                return response()->json(['error' => 'No therapists with required skill'], 404);
            }


            $therapistsAtLocation = EmployeeLocation::where('location_id', $validated['location_id'])
                ->where('brand_id', $tenantId)
                ->whereIn('therapist_id', $therapistsWithSkill)
                ->pluck('therapist_id');



            if ($therapistsAtLocation->isEmpty()) {
                return response()->json(['error' => 'No therapists at this location'], 404);
            }


            $busyTherapists = DB::connection('booking_db')->table('service_bookings')
                ->join('bookings', 'service_bookings.booking_id', '=', 'bookings.id')
                ->where('bookings.status', 'Approved')
                ->where('bookings.location_id', $validated['location_id'])
                ->where(function ($query) use ($bookingStart, $bookingEnd) {
                    $query->where(function ($q) use ($bookingStart, $bookingEnd) {
                        $q->where('service_bookings.from_time', '<', $bookingEnd)
                            ->where('service_bookings.to_time', '>', $bookingStart);
                    });
                })
                ->whereIn('service_bookings.therapist_id', $therapistsAtLocation)
                ->pluck('service_bookings.therapist_id');



            $availableTherapists = TherapistAvailability::whereIn('therapist_id', $therapistsAtLocation)
                ->whereNotIn('therapist_id', $busyTherapists)
                ->where('location_id', $validated['location_id'])
                ->where('date', $bookingDate)
                ->get()
                ->filter(function ($item) use ($bookingStart, $bookingEnd) {
                    return $this->checkAvailability($item->hours, $bookingStart, $bookingEnd);
                })
                ->pluck('therapist_id');


            $result = EmployeeProfile::whereIn('id', $availableTherapists)
                ->where('tenant_id', $tenantId)
                ->select('id', 'first_name', 'last_name')
                ->get();


            $availabilityDetails = TherapistAvailability::whereIn('therapist_id', $availableTherapists)
                ->where('location_id', $validated['location_id'])
                ->where('date', $bookingDate)
                ->get();


            $finalResult = $result->map(function ($therapist) use ($availabilityDetails) {
                $availability = $availabilityDetails->where('therapist_id', $therapist->id)
                    ->pluck('hours', 'date')->toArray();

                return [
                    'id' => $therapist->id,
                    'first_name' => $therapist->first_name,
                    'last_name' => $therapist->last_name,
                    'availability' => $availability,
                ];
            });
            return response()->json([
                'status_code' => 200,
                'available_therapists' => $finalResult,
            ]);
        } catch (ValidationException $e) {
            return response()->json(['error' => $e->errors()], 222);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 200);
        }
    }


    protected function checkAvailability($hours, $bookingStart, $bookingEnd)
    {


        $slots = is_string($hours) ? json_decode($hours, true) : $hours;

        if (!is_array($slots))
            return false;


        $bookingStartTime = $bookingStart->format('H:i:s');
        $bookingEndTime = $bookingEnd->format('H:i:s');

        foreach ($slots as $slot) {

            if (!isset($slot['from'], $slot['to']) || ($slot['status'] ?? null) !== 'on') {
                continue;
            }

            $slotStart = Carbon::parse($slot['from'])->format('H:i:s');
            $slotEnd = Carbon::parse($slot['to'])->format('H:i:s');


            if ($slotStart > $slotEnd) {
                if ($bookingStartTime >= $slotStart || $bookingEndTime <= $slotEnd) {
                    return true;
                }
            } elseif ($bookingStartTime >= $slotStart && $bookingEndTime <= $slotEnd) {
                return true;
            }
        }

        return false;
    }

    public function getAvailableTherapistsByBookingId($bookingId)
    {
        try {

            $booking = DB::connection('booking_db')->table('service_bookings')
                ->join('bookings', 'service_bookings.booking_id', '=', 'bookings.id')
                ->where('service_bookings.booking_id', $bookingId)
                ->select(
                    'bookings.location_id',
                    'bookings.tenant_id',
                    'service_bookings.service_id',
                    'service_bookings.from_time',
                    'service_bookings.to_time'
                )
                ->first();

            if (!$booking) {
                return response()->json(['error' => 'Booking not found'], 404);
            }


            $bookingStart = Carbon::parse($booking->from_time);
            $bookingEnd = Carbon::parse($booking->to_time);
            $bookingDate = $bookingStart->format('Y-m-d');


            $qualifiedTherapists = EmployeeService::where('service_id', $booking->service_id)
                ->pluck('employee_artist_profile_id')
                ->toArray();

            if (empty($qualifiedTherapists)) {
                return response()->json(['error' => 'No therapists qualified for this service'], 404);
            }


            $locationTherapists = EmployeeLocation::whereIn('therapist_id', $qualifiedTherapists)
                ->where('location_id', $booking->location_id)
                ->pluck('therapist_id')
                ->toArray();

            if (empty($locationTherapists)) {
                return response()->json(['error' => 'No therapists available at this location'], 404);
            }


            $busyTherapists = DB::connection('booking_db')->table('service_bookings')
                ->join('bookings', 'service_bookings.booking_id', '=', 'bookings.id')
                ->where('bookings.status', 'Approved')
                ->where('service_bookings.from_time', '<', $bookingEnd)
                ->where('service_bookings.to_time', '>', $bookingStart)
                ->whereIn('service_bookings.therapist_id', $locationTherapists)
                ->whereNotNull('service_bookings.therapist_id')
                ->pluck('service_bookings.therapist_id')
                ->toArray();


            $availableTherapists = TherapistAvailability::whereIn('therapist_id', $locationTherapists)
                ->whereNotIn('therapist_id', $busyTherapists)
                ->where('location_id', $booking->location_id)
                ->where('date', $bookingDate)
                ->get()
                ->filter(function ($availability) use ($bookingStart, $bookingEnd) {
                    return $this->isTherapistAvailableForSlot(
                        $availability->hours,
                        $bookingStart,
                        $bookingEnd
                    );
                })
                ->pluck('therapist_id');



            $result = EmployeeProfile::whereIn('id', $availableTherapists)
                ->where('tenant_id', $booking->tenant_id)
                ->whereNull('deleted_at')
                ->get(['id as therapist_id', 'first_name', 'last_name']);

            return response()->json([
                'success' => true,
                'available_therapists' => $result,
                'meta' => [
                    'total_qualified' => count($qualifiedTherapists),
                    'total_in_location' => count($locationTherapists),
                    'total_busy' => count($busyTherapists),
                    'total_available' => $result->count()
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    }

    protected function isTherapistAvailableForSlot($hours, $bookingStart, $bookingEnd)
    {
        $timeSlots = is_string($hours) ? json_decode($hours, true) : $hours;

        if (!is_array($timeSlots))
            return false;

        $bookingStart = Carbon::parse($bookingStart);
        $bookingEnd = Carbon::parse($bookingEnd);

        foreach ($timeSlots as $slot) {

            if (!isset($slot['from'], $slot['to']) || ($slot['status'] ?? null) !== 'on') {
                continue;
            }

            $slotStart = Carbon::parse($slot['from']);
            $slotEnd = Carbon::parse($slot['to']);


            if ($slotStart > $slotEnd) {
                $slotEnd->addDay();
                if ($bookingStart->lessThan($slotStart)) {
                    $bookingStart->addDay();
                    $bookingEnd->addDay();
                }
            }


            if (
                $bookingStart->between($slotStart, $slotEnd) &&
                $bookingEnd->between($slotStart, $slotEnd)
            ) {
                return true;
            }
        }

        return false;
    }
    /**
     * Kiểm tra therapist có khả dụng trong khoảng thời gian booking không
     */
    protected function isTherapistAvailableForBooking($hours, $bookingStart, $bookingEnd)
    {
        $bookingStartTime = $bookingStart->format('Y-m-d H:i:s');
        $bookingEndTime = $bookingEnd->format('Y-m-d H:i:s');


        if (is_string($hours)) {
            $hours = json_decode($hours, true);
        }


        if (!is_array($hours)) {
            return false;
        }

        foreach ($hours as $timeSlot) {

            if (!isset($timeSlot['from'], $timeSlot['to']) || ($timeSlot['status'] ?? null) !== 'on') {
                continue;
            }

            $slotStart = $timeSlot['from'];
            $slotEnd = $timeSlot['to'];


            if ($bookingStartTime >= $slotStart && $bookingEndTime <= $slotEnd) {
                return true;
            }
        }

        return false;
    }

    public function getBusySlots(Request $request, $id)
    {
        // 1) Kiểm tra therapist tồn tại
        $therapist = EmployeeProfile::find($id);
        if (!$therapist) {
            return response()->json([
                'success' => false,
                'message' => "Therapist with ID {$id} not found"
            ], 404);
        }

        // 2) Validate ngày
        $date = $request->query('date');
        if ($date && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            return response()->json([
                'success' => false,
                'message' => "Invalid date format. Use YYYY-MM-DD."
            ], 400);
        }

        // 3) Tenant ID
        $tenantId = $request->header('X-Tenant-ID');
        if (!$tenantId) {
            return response()->json([
                'success' => false,
                'message' => "Missing tenant ID"
            ], 400);
        }

        // 4) Lấy danh sách slot bận từ booking_db
        $query = DB::connection('booking_db')
            ->table('service_bookings as sb')
            ->join('bookings as b', 'sb.booking_id', '=', 'b.id')
            ->where('sb.therapist_id', $id)
            ->whereIn('sb.status_request', [
                'Approved',
                'Pending',
                'Completed',
                'InService',
                'Done',
                'AnyTherapist'
            ])
            ->where('b.status', '!=', 'Cancel')
            ->where('sb.tenant_id', $tenantId);

        if ($date) {
            $query->whereDate('sb.from_time', $date);
        }

        $busy = $query
            ->select('sb.from_time', 'sb.to_time', 'b.location_id')
            ->orderBy('sb.from_time')
            ->get();

        // 5) Lấy toàn bộ location_name từ admin_db một lần
        $locationIds = $busy->pluck('location_id')->filter()->unique();
        $locations = Location::whereIn('id', $locationIds)
            ->get()
            ->keyBy('id');

        // 6) Map dữ liệu location vào busy_slots
        $busySlots = $busy->map(function ($item) use ($locations) {
            return [
                'from'          => Carbon::parse($item->from_time)->format('Y-m-d H:i:s'),
                'to'            => Carbon::parse($item->to_time)->format('Y-m-d H:i:s'),
                'location_id'   => $item->location_id,
                'location_name' => $locations[$item->location_id]->name ?? null
            ];
        });

        // 7) Trả JSON
        return response()->json([
            'success'    => true,
            'therapist'  => [
                'id'        => $therapist->id,
                'full_name' => trim($therapist->first_name . ' ' . ($therapist->last_name ?? '')),
            ],
            'date'       => $date ?: null,
            'busy_slots' => $busySlots,
        ]);
    }
    public function importBulk(ImportTherapistsRequest $request)
    {
        $tenantId   = $request->header('X-Tenant-ID');
        $therapists = $request['therapists'];
        $created    = [];
        $errors     = [];

        // Nếu quá nhiều bản ghi, consider dispatch job với chunk:
        // TherapistImportJob::dispatch($therapists, $tenantId);

        foreach ($therapists as $i => $data) {
            DB::beginTransaction();
            try {
                 // Get role from roles and roles_2
                 $role = Role::where('name', 'therapist')->first();
                 $role2 = DB::table('roles_2')
                     ->where('tenant_id', $tenantId)
                     ->where('code', 'therapist')
                     ->first();
                 
                 // Gán các trường chung
                 $data = array_merge($data, [
                     'tenant_id' => $tenantId,
                     'role_id'   => $role?->id,
                     'new_role_id' => $role2?->id,
                     'id'        => Str::uuid(),
                     'color'     => $this->generateRandomBrightColor($i, count($therapists)),
                 ]);

                // Tạo profile
                $therapist = EmployeeProfile::create($data);

                // Gắn services, locations, rosters
                $this->attachServices($therapist, $data['services'], $data);
                $locResult = $this->attachLocations($therapist, $data['locations'] ?? [], $data);
                $this->attachRosters($therapist, is_array($locResult) ? $locResult : [], $data);

                // Clone role_permissions_2 -> user_permissions_2
                try {
                    $permissionIds = DB::table('role_permissions_2')
                        ->where('role_id', $therapist->new_role_id)
                        ->pluck('permission_id')
                        ->toArray();

                    if (!empty($permissionIds)) {
                        $now = now();
                        $rows = array_map(function ($pid) use ($therapist, $now) {
                            return [
                                'user_id' => $therapist->id,
                                'permission_id' => $pid,
                                'tenant_id' => $therapist->tenant_id ?? null,
                                'granted_by' => null,
                                'created_at' => $now,
                                'updated_at' => $now,
                            ];
                        }, $permissionIds);

                        DB::table('user_permissions_2')->insertOrIgnore($rows);
                    }
                } catch (\Throwable $e) {
                    Log::warning('Failed cloning role permissions in importBulk', [
                        'therapist_id' => $therapist->id,
                        'error' => $e->getMessage(),
                    ]);
                }

                // Create record in tenant_user table
                try {
                    $now = now();
                    DB::table('tenant_user')->insertOrIgnore([
                        'user_id' => $therapist->id,
                        'tenant_id' => $tenantId,
                        'role' => 'therapist',
                        'kpi_status' => null,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                } catch (\Throwable $e) {
                    Log::warning('Failed creating tenant_user in importBulk', [
                        'therapist_id' => $therapist->id,
                        'error' => $e->getMessage(),
                    ]);
                }

                // Nếu có import cả availability:
                if (!empty($data['availability'])) {
                    foreach ($data['availability'] as $day) {
                        // parseAvailabilityHours + updateOrCreate giống store()
                        // …
                    }
                }

                DB::commit();
                $created[] = $therapist;
            } catch (\Exception $e) {
                DB::rollBack();
                $errors[] = [
                    'index' => $i,
                    'message' => $e->getMessage(),
                ];
            }
        }

        return response()->json([
            'created' => $created,
            'errors'  => $errors,
            'code'    => 200,
        ]);
    }
    public function bookingsByDateAndLocation(Request $request)
    {
        try {
            // 1. Validate đầu vào
            $request->validate([
                'date'        => 'required|date_format:Y-m-d',
                'location_id' => 'required|uuid|exists:locations,id',
                'per_page'    => 'nullable|integer|min:1',
                'search'      => 'nullable|string',
                'service_id'  => 'nullable|string', // NEW
            ]);

            $date        = $request->input('date');
            $locationId  = $request->input('location_id');
            $perPage     = (int) $request->input('per_page', 15);
            $search      = trim($request->input('search', ''));
            $serviceId   = $request->input('service_id'); // NEW

            // Debug logging
            Log::info('🔍 DEBUG: bookingsByDateAndLocation called', [
                'date' => $date,
                'location_id' => $locationId,
                'service_id' => $serviceId,
                'search' => $search,
                'per_page' => $perPage,
                'request_all' => $request->all()
            ]);

            // 2. Nếu có search, tìm trước creator_ids (EmployeeProfile hoặc Admin)
            $creatorIds = [];
            if ($search !== '') {
                $empIds = EmployeeProfile::withoutGlobalScopes()
                    ->whereRaw("CONCAT(first_name,' ',last_name) LIKE ?", ["%{$search}%"])
                    ->pluck('id')->toArray();

                $adminIds = Admin::where('name', 'like', "%{$search}%")
                    ->pluck('id')->toArray();

                $creatorIds = array_merge($empIds, $adminIds);
            }

            // 3. Lấy new_role_id của therapist từ roles_2 (với tenant_id)
            Log::info('🔍 DEBUG: Before getting therapist role from roles_2');
            
            // Get tenant_id from location
            $tenantId = DB::table('locations')->where('id', $locationId)->value('tenant_id');
            
            $therapistRoleId = DB::table('roles_2')
                ->where('tenant_id', $tenantId)
                ->where('code', 'therapist')
                ->value('id');
            Log::info('🔍 DEBUG: After getting therapist role', ['tenant_id' => $tenantId, 'new_role_id' => $therapistRoleId]);

            if (!$therapistRoleId) {
                Log::warning('🔍 DEBUG: Therapist role not found in roles_2 table');
                return response()->json([
                    'message' => 'therapist_role_not_configured',
                    'code'    => 404,
                    'data'    => [],
                ], 404);
            }

            // 4. Build Eloquent query chính - sử dụng new_role_id
            $query = EmployeeProfile::query()
                ->select(['id', 'first_name', 'last_name', 'avatar'])
                ->where('status', 'ACTIVE')
                ->where('new_role_id', $therapistRoleId)
                  // availability đúng ngày & location
                  ->whereHas('availabilities', function ($q) use ($date, $locationId) {
                      $q->where('date', $date)
                         ->where('location_id', $locationId);
                  })
                  // Filter by service_id if provided - using join instead of raw query
                  ->when($serviceId, function ($q) use ($serviceId) {
                      // Get the employee_ids directly from the EmployeeService model
                      $employeeIds = DB::connection('booking_db')
                          ->table('employee_services')
                          ->where('service_id', $serviceId)
                          ->pluck('employee_artist_profile_id')
                          ->toArray();
                      
                      Log::info('🔍 DEBUG: service_id filter', [
                          'service_id' => $serviceId,
                          'employee_ids_found' => $employeeIds,
                          'count' => count($employeeIds)
                      ]);
                      
                      if (!empty($employeeIds)) {
                          $q->whereIn('id', $employeeIds);
                      } else {
                          // If no employees found, return no results
                          $q->whereRaw('1 = 0');
                      }
                  })
                ->with(['availabilities' => function ($q) use ($date, $locationId) {
                    $q->where('date', $date)
                        ->where('location_id', $locationId);
                }])
                // Áp dụng searchTerms scope nếu có từ khóa
                ->when($search !== '', function ($q) use ($search, $creatorIds) {
                    $q->searchTerms($search, $creatorIds);
                })
                // Eager‑load serviceBookings kèm filter date/location/search
                 ->with(['serviceBookings' => function ($q) use ($date, $locationId, $search, $creatorIds, $serviceId) {
                     $q->whereDate('from_time', '<=', $date)
                         ->whereDate('to_time',   '>=', $date)
                         // Exclude Rejected and Expired status
                         ->whereNotIn('status_request', ['Rejected', 'Expired'])
                         // Filter by service_id if provided
                       
                         ->whereHas('booking', function ($b) use ($locationId) {
                             $b->where('location_id', $locationId);
                         })
                        // nếu có search, chỉ lấy booking match từ khóa
                        ->when($search !== '', function ($q2) use ($search, $creatorIds) {
                            $q2->where(function ($sub) use ($search, $creatorIds) {
                                $sub->whereHas('booking', function ($b) use ($search) {

                                    $b->where('first_name', 'like', "%{$search}%")
                                        ->orWhere('last_name', 'like', "%{$search}%")
                                        ->orWhere('booking_code', 'like', "%{$search}%")
                                        ->orWhere('email', 'like', "%{$search}%")
                                        ->orWhere('phone', 'like', "%{$search}%");
                                })
                                    ->orWhereHas('service', function ($s) use ($search) {
                                        $s->where('name', 'like', "%{$search}%");
                                    })
                                    ->orWhereIn('created_by_employee_id', $creatorIds);
                            });
                        })
                        ->with([
                            'booking:id,booking_code,first_name,last_name,email,phone,location_id',
                            'service' => function($query) {
                                $query->withTrashed()->select('id', 'name', 'is_complementary', 'deleted_at');
                            },
                        ]);
                }])
                ->orderBy('first_name');

            // 5. Phân trang
            $paginator = $query->paginate($perPage);
            $items     = $paginator->getCollection();

            Log::info('🔍 DEBUG: query results', [
                'total_therapists_found' => $paginator->total(),
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'items_count' => $items->count()
            ]);

            // Debug: Kiểm tra availability và service bookings
            if ($items->count() > 0) {
                $firstTherapist = $items->first();
                Log::info('🔍 DEBUG: first therapist details', [
                    'therapist_id' => $firstTherapist->id,
                    'therapist_name' => $firstTherapist->first_name . ' ' . $firstTherapist->last_name,
                    'availabilities_count' => $firstTherapist->availabilities->count(),
                    'service_bookings_count' => $firstTherapist->serviceBookings->count(),
                    'availabilities' => $firstTherapist->availabilities->toArray(),
                    'service_bookings' => $firstTherapist->serviceBookings->toArray()
                ]);
            }

            // 6. Lấy thông tin creator (Employee + Admin)
            $allCreatorIds = collect($items)
                ->pluck('serviceBookings')
                ->flatten(1)
                ->pluck('created_by_employee_id')
                ->unique()
                ->filter()
                ->values()
                ->all();

            $empCreators = EmployeeProfile::withoutGlobalScopes()
                ->whereIn('id', $allCreatorIds)
                ->get(['id', 'first_name', 'last_name', 'email'])
                ->map(fn($e) => [
                    'id'    => $e->id,
                    'name'  => trim("{$e->first_name} {$e->last_name}"),
                    'email' => $e->email,
                ])->keyBy('id');

            $adminCreators = Admin::whereIn('id', $allCreatorIds)
                ->get(['id', 'name', 'email'])
                ->map(fn($a) => [
                    'id'    => $a->id,
                    'name'  => $a->name,
                    'email' => $a->email,
                ])->keyBy('id');

            $allCreators = $empCreators->union($adminCreators);

            // Gắn creator vào từng serviceBooking
            $items->transform(function ($therapist) use ($allCreators) {
                $bookings = collect($therapist->getRelation('serviceBookings'))
                    ->map(function ($b) use ($allCreators) {
                        $b->creator = $allCreators->get($b->created_by_employee_id) ?? null;
                        return $b;
                    })
                    ->values();

                // ghi đè lại quan hệ
                $therapist->setRelation('serviceBookings', $bookings);

                return $therapist;
            });

            $paginator->setCollection($items);

            // 7. Trả về JSON (giữ nguyên format)
            return response()->json([
                'message' => 'therapists_with_bookings_fetched',
                'code'    => 200,
                'data'    => [
                    'total'        => $paginator->total(),
                    'per_page'     => $paginator->perPage(),
                    'current_page' => $paginator->currentPage(),
                    'last_page'    => $paginator->lastPage(),
                    'from'         => $paginator->firstItem(),
                    'to'           => $paginator->lastItem(),
                    'data'         => $paginator->items(),
                ],
            ], 200);
        } catch (\Throwable $e) {
            Log::error('Lỗi lấy therapist và bookings', [
                'error'   => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
                'payload' => $request->all(),
            ]);
            return response()->json([
                'message' => 'server_error',
                'code'    => 500,
            ], 500);
        }
    }


    /**
     * Hàm riêng để lấy therapist bookings theo khoảng thời gian cụ thể
     * Trả về dữ liệu therapist bookings theo from_time, to_time và location
     */
    public function getTherapistBookingsByTimeRange(Request $request)
    {
        try {
            // 0. Alias: start_date/end_date -> from_time/to_time
            $startDate = $request->query('start_date'); // YYYY-MM-DD
            $endDate   = $request->query('end_date');   // YYYY-MM-DD
            if ($startDate && !$request->has('from_time')) {
                $request->merge(['from_time' => $startDate . ' 00:00:00']);
            }
            if ($endDate && !$request->has('to_time')) {
                $request->merge(['to_time' => $endDate . ' 23:59:59']);
            }

            // 0.1. Thêm giờ mặc định nếu chỉ có ngày
            $fromTime = $request->input('from_time');
            $toTime = $request->input('to_time');
            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $fromTime)) {
                $request->merge(['from_time' => $fromTime . ' 00:00:00']);
            }
            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $toTime)) {
                $request->merge(['to_time' => $toTime . ' 23:59:59']);
            }

            // 1. Validate input
            $request->validate([
                'from_time'      => 'required|date_format:Y-m-d H:i:s',
                'to_time'        => 'required|date_format:Y-m-d H:i:s|after:from_time',
                'location_id'    => 'required|uuid|exists:locations,id',
                'per_page'       => 'nullable|integer|min:1',
                'search'         => 'nullable|string',
                'therapist_ids'  => 'nullable|array',
                'therapist_ids.*' => 'uuid|exists:employee_profiles,id',
            ]);

            $fromTime   = $request->input('from_time');
            $toTime     = $request->input('to_time');
            $locationId = $request->input('location_id');
            $perPage    = (int) $request->input('per_page', 15);
            $search     = trim($request->input('search', ''));
            $filterTherapistIds = $request->input('therapist_ids', []);

            // 2. Nếu có search, tìm trước creator_ids
            $creatorIds = [];
            if ($search !== '') {
                $empIds = EmployeeProfile::withoutGlobalScopes()
                    ->whereRaw("CONCAT(first_name,' ',last_name) LIKE ?", ["%{$search}%"])
                    ->pluck('id')->toArray();

                $adminIds = Admin::where('name', 'like', "%{$search}%")
                    ->pluck('id')->toArray();

                $creatorIds = array_merge($empIds, $adminIds);
            }

            // 3. Lấy new_role_id của therapist từ roles_2 (với tenant_id)
            // Get tenant_id from location
            $tenantId = DB::table('locations')->where('id', $locationId)->value('tenant_id');
            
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

            // 4. Lấy danh sách therapist_id có booking
            $therapistIds = ServiceBooking::query()
                ->where(function ($timeQuery) use ($fromTime, $toTime) {
                    $timeQuery->where(function ($overlap) use ($fromTime, $toTime) {
                        $overlap->where('from_time', '<', $toTime)
                            ->where('to_time', '>', $fromTime);
                    });
                })
                ->whereHas('booking', function ($b) use ($locationId) {
                    $b->where('location_id', $locationId);
                })
                ->when($search !== '', function ($q2) use ($search, $creatorIds) {
                    $q2->where(function ($sub) use ($search, $creatorIds) {
                        $sub->whereHas('booking', function ($b) use ($search) {
                            $b->where('first_name', 'like', "%{$search}%")
                                ->orWhere('last_name', 'like', "%{$search}%");
                        })
                            ->orWhereHas('service', function ($s) use ($search) {
                                $s->where('name', 'like', "%{$search}%");
                            })
                            ->orWhereIn('created_by_employee_id', $creatorIds);
                    });
                })
                ->distinct()
                ->pluck('therapist_id')
                ->filter()
                ->values()
                ->all();

            // 4.1. Áp dụng filter từ therapist_ids param nếu có
            if (!empty($filterTherapistIds)) {
                $therapistIds = array_values(array_intersect($therapistIds, $filterTherapistIds));
            }

            if (empty($therapistIds)) {
                return response()->json([
                    'message' => 'therapists_with_bookings_fetched_by_time_range',
                    'code'    => 200,
                    'data'    => [
                        'total'        => 0,
                        'per_page'     => $perPage,
                        'current_page' => 1,
                        'last_page'    => 1,
                        'from'         => null,
                        'to'           => null,
                        'data'         => [],
                    ],
                ], 200);
            }

            // 5. Query chính - sử dụng new_role_id
            $query = EmployeeProfile::query()
                ->select(['id', 'first_name', 'last_name', 'avatar'])
                ->where('status', 'ACTIVE')
                ->where('new_role_id', $therapistRoleId)
                ->whereIn('id', $therapistIds)
                ->when($search !== '', function ($q) use ($search) {
                    $q->whereRaw("CONCAT(first_name,' ',last_name) LIKE ?", ["%{$search}%"]);
                })
                ->with(['serviceBookings' => function ($q) use ($fromTime, $toTime, $locationId, $search, $creatorIds) {
                    $q->where(function ($timeQuery) use ($fromTime, $toTime) {
                        $timeQuery->where(function ($overlap) use ($fromTime, $toTime) {
                            $overlap->where('from_time', '<', $toTime)
                                ->where('to_time', '>', $fromTime);
                        });
                    })
                        ->whereHas('booking', function ($b) use ($locationId) {
                            $b->where('location_id', $locationId);
                        })
                        ->when($search !== '', function ($q2) use ($search, $creatorIds) {
                            $q2->where(function ($sub) use ($search, $creatorIds) {
                                $sub->whereHas('booking', function ($b) use ($search) {
                                    $b->where('first_name', 'like', "%{$search}%")
                                        ->orWhere('last_name', 'like', "%{$search}%");
                                })
                                    ->orWhereHas('service', function ($s) use ($search) {
                                        $s->where('name', 'like', "%{$search}%");
                                    })
                                    ->orWhereIn('created_by_employee_id', $creatorIds);
                            });
                        })
                        ->with([
                            'booking:id,booking_code,first_name,last_name,email,phone,location_id',
                            'service' => function($query) {
                                $query->withTrashed()->select('id', 'name', 'is_complementary', 'deleted_at');
                            },
                        ]);
                }])
                ->orderBy('first_name');

            // 6. Phân trang
            $paginator = $query->paginate($perPage);
            $items     = collect($paginator->items());

            // 7. Gắn creator
            $allCreatorIds = $items
                ->pluck('serviceBookings')
                ->flatten(1)
                ->pluck('created_by_employee_id')
                ->unique()
                ->filter()
                ->values()
                ->all();

            $empCreators = EmployeeProfile::withoutGlobalScopes()
                ->whereIn('id', $allCreatorIds)
                ->get(['id', 'first_name', 'last_name', 'email'])
                ->map(fn($e) => [
                    'id'    => $e->id,
                    'name'  => trim("{$e->first_name} {$e->last_name}"),
                    'email' => $e->email,
                ])->keyBy('id');

            $adminCreators = Admin::whereIn('id', $allCreatorIds)
                ->get(['id', 'name', 'email'])
                ->map(fn($a) => [
                    'id'    => $a->id,
                    'name'  => $a->name,
                    'email' => $a->email,
                ])->keyBy('id');

            $allCreators = $empCreators->union($adminCreators);

            $items = $items->map(function ($therapist) use ($allCreators) {
                $therapist->serviceBookings = collect($therapist->serviceBookings)
                    ->map(function ($b) use ($allCreators) {
                        $cid = $b->created_by_employee_id;
                        $b->creator = $allCreators->get($cid) ?? null;
                        return $b;
                    })->values()->all();
                return $therapist;
            });

            $paginator->setCollection($items);

            return response()->json([
                'message' => 'therapists_with_bookings_fetched_by_time_range',
                'code'    => 200,
                'data'    => $items,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'validation_error',
                'code'    => 422,
                'errors'  => $e->errors(),
            ], 422);
        } catch (\Throwable $e) {
            Log::error('Lỗi khi gọi getTherapistBookingsByTimeRange', [
                'error'   => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
                'payload' => $request->all(),
            ]);
            return response()->json([
                'message' => 'server_error',
                'code'    => 500,
            ], 500);
        }
    }
}
