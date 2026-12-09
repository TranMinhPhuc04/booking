<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Location\LocationRequest;
use Illuminate\Http\Request;
use App\Models\Location;
use App\Models\Service;
use App\Models\ServiceGroup;
use App\Models\EmployeeProfile;
use App\Models\Admin;
use App\Models\Role;
use App\Models\Role2;
use App\Models\TherapistAvailability;
use App\Models\EmployeeLocation;
use App\Scopes\TenantScope;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Tymon\JWTAuth\Facades\JWTAuth;
use Tymon\JWTAuth\Exceptions\JWTException;
use Carbon\Carbon;


class LocationController extends Controller
{
    public function index(Request $request, TenantScope $scope)
    {        
        // Khởi tạo query và áp dụng tenant scope
        $query = Location::query()->tap($scope);
        $status = $request->input('status');
        $isBooking = $request->input('is_booking');
        $search = $request->input('search');
        $isAssigned = $request->input('is_assigned') === 'true';

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Search by name or address (case-insensitive)
        if ($search) {
            $searchLower = strtolower($search);
            $query->where(function ($q) use ($searchLower) {
                $q->whereRaw('LOWER(name) LIKE ?', ['%' . $searchLower . '%'])
                    ->orWhereRaw('LOWER(address) LIKE ?', ['%' . $searchLower . '%']);
            });
        }
        
        $tenantId = request()->header('X-Tenant-ID');
        
        // Parse user_id từ JWT access token hoặc header X-User-Id
        $userId = $request->header('X-User-Id');
        $token = $request->bearerToken();
        $userRoleCode = null;
        
        // Nếu có token nhưng chưa có userId từ header, decode JWT để lấy user_id
        if ($token && !$userId) {
            try {
                // Decode JWT payload manually (base64) để tránh lỗi Carbon
                // JWT format: header.payload.signature
                $parts = explode('.', $token);
                if (count($parts) === 3) {
                    // Decode payload (part 2)
                    $payload = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $parts[1])), true);
                    
                    if ($payload && isset($payload['sub'])) {
                        $userId = $payload['sub'];
                    }
                }
            } catch (\Throwable $e) {
                // Log error nhưng không return 401, tiếp tục như không có token
                Log::warning('Failed to decode JWT token, continuing without auth', [
                    'error' => $e->getMessage()
                ]);
            }
        }

        // Lấy role code của user nếu có userId
        if ($userId && $tenantId) {
            $userRoleCode = $this->getUserRoleCode($userId, $tenantId);
            
            Log::info('LocationController@index - User role detected', [
                'user_id' => $userId,
                'tenant_id' => $tenantId,
                'role_code' => $userRoleCode,
            ]);
        }

        // Filter locations theo role
        // Nếu là therapist: check employee_locations, nếu có assigned locations thì trả về những location đó, nếu không thì trả về empty
        // Nếu là các role khác: check employee_locations, nếu có ít nhất 1 location thì trả về những location đó, nếu không thì trả về all locations
        if ($userId && $tenantId) {
            $isTherapist = $userRoleCode && strtolower($userRoleCode) === 'therapist';
            
            if ($isTherapist) {
                // Flow cho therapist: chỉ check employee_locations (không check TherapistAvailability)
                // Lấy location_ids từ employee_locations của therapist này (dùng DB::table để query brand_id)
                $assignedLocationIds = DB::table('employee_locations')
                    ->where('therapist_id', $userId)
                    ->where('brand_id', $tenantId)
                    ->whereNull('deleted_at')
                    ->pluck('location_id')
                    ->unique()
                    ->filter()
                    ->values()
                    ->toArray();
                
                Log::info('LocationController@index - Therapist locations', [
                    'user_id' => $userId,
                    'assigned_location_ids' => $assignedLocationIds,
                ]);
                
                // Nếu có assigned locations, chỉ trả về những location đó
                if (!empty($assignedLocationIds)) {
                    $query->whereIn('id', $assignedLocationIds);
                } else {
                    // Nếu không có assigned locations, trả về empty
                    $query->whereRaw('1 = 0');
                }
            } else {
                // Flow mới cho các role khác: check employee_locations
                // Nếu có ít nhất 1 location được assign thì trả về những location đó
                // Nếu không có location nào được assign thì trả về all locations
                $assignedLocationIds = DB::table('employee_locations')
                    ->where('therapist_id', $userId)
                    ->where('brand_id', $tenantId)
                    ->whereNull('deleted_at')
                    ->pluck('location_id')
                    ->unique()
                    ->filter()
                    ->values()
                    ->toArray();
                
                Log::info('LocationController@index - Other role locations', [
                    'user_id' => $userId,
                    'role_code' => $userRoleCode,
                    'assigned_location_ids' => $assignedLocationIds,
                    'assigned_count' => count($assignedLocationIds),
                ]);
                
                // Nếu có ít nhất 1 location được assign, chỉ trả về những location đó
                if (!empty($assignedLocationIds)) {
                    $query->whereIn('id', $assignedLocationIds);
                    
                    Log::info('LocationController@index - Filtering by assigned locations', [
                        'user_id' => $userId,
                        'assigned_location_ids' => $assignedLocationIds,
                    ]);
                } else {
                    // Nếu không có location nào được assign, trả về all locations (không filter)
                    Log::info('LocationController@index - No assigned locations, returning all locations', [
                        'user_id' => $userId,
                    ]);
                }
            }
        } elseif ($isAssigned && $userId) {
            // Legacy flow: Filter locations by assigned locations if user is specified and is_assigned flag is true
            $assignedLocationIds = DB::table('employee_locations')
                ->where('therapist_id', $userId)
                ->where('brand_id', $tenantId)
                ->whereNull('deleted_at')
                ->pluck('location_id')
                ->unique()
                ->filter()
                ->values()
                ->toArray();

            // Early return if no locations are assigned to this user
            if (empty($assignedLocationIds)) {
                return response()->json([
                    'locations' => []
                ], 200);
            }
            
            // Filter query to only include assigned locations
            $query->whereIn('id', $assignedLocationIds);
        }

        // Paginate
        $locations = $query->get();

        if ($isBooking === 'true') {
            // Filter: only keep locations where NOT ALL days are "off"
            $locations = $locations->filter(function (Location $location): bool {
                return !collect($location->business_hours)->every(function ($dayData): bool {
                    return $dayData['status'] === 'off';
                });
            });
        }
        
        // Debug: Log kết quả
        Log::info('LocationController@index - Result', [
            'user_id' => $userId,
            'role_code' => $userRoleCode,
            'locations_count' => $locations->count(),
            'tenant_id' => $tenantId,
        ]);

        // Optional pagination
        $perPage = (int) $request->input('per_page', 0);
        if ($perPage > 0) {
            $page = max(1, (int) $request->input('page', 1));
            $total = $locations->count();
            $offset = ($page - 1) * $perPage;
            $items = $locations->slice($offset, $perPage)->values();

            return response()->json([
                'locations' => $items,
                'meta' => [
                    'total' => $total,
                    'per_page' => $perPage,
                    'current_page' => $page,
                    'last_page' => (int) ceil($total / $perPage),
                    'from' => $total === 0 ? null : $offset + 1,
                    'to' => $total === 0 ? null : min($offset + $perPage, $total),
                ],
            ], 200);
        }

        return response()->json([
            'locations' => $locations
        ], 200);
    }


    protected function validateLocationData(Request $request, $isUpdate = false)
    {

        $rules = [
            'name' => 'required|string',
            'brand_id' => 'required|string',
		    'timezone' => 'nullable|string',
            'address' => 'required|array',
            'contact' => 'required|array',
            'business_hours' => 'required|array',
            'created_by_admin_id' => 'nullable|uuid|exists:admins,id',
            'services' => 'required|array',
            'therapists' => 'required|array',
            'status' => 'required|in:ACTIVE,INACTIVE',
            'lat' => 'nullable|numeric',
            'long' => 'nullable|numeric',
        ];


        if ($isUpdate) {
            foreach ($rules as $key => $value) {
                $rules[$key] = str_replace('required', 'nullable', $value);
            }
        }

        return $request->validate($rules);
    }

    public function store(LocationRequest $request)
    {
        try {
            Log::info('LocationController@store: incoming request');
            $data = $request->all();
            Log::info('LocationController@store: payload', $data);
            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                Log::warning('LocationController@store: missing X-Tenant-ID header');
                return response()->json([
                    'error' => 'Tenant identification required',
                    'message' => 'X-Tenant-ID header is missing'
                ], 200);
            }
            $data['tenant_id'] = $tenantId;
            $data['brand_id'] = $tenantId;

            // Fallback timezone nếu thiếu
            if (empty($data['timezone'])) {
                $data['timezone'] = config('app.timezone', 'UTC');
            }

            $data['id'] = Str::uuid();
            $location = Location::create($data);
            Log::info('LocationController@store: location created', ['location_id' => $location->id]);

            return response()->json(['message' => "Created_location_success", 'location' => $location, "code" => 200]);
        } catch (ValidationException $e) {
            Log::error('LocationController@store: validation failed', [
                'errors' => $e->errors(),
            ]);
            return response()->json(['errors' => $e->errors()], 400);
        } catch (\Exception $e) {
            Log::error('LocationController@store: exception occurred', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json(['error' => 'Failed to create location', 'message' => $e->getMessage()], 500);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $location = Location::findOrFail($id);
            $data = $this->validateLocationData($request, true);
            $location->update($data);

            return response()->json(['message' => "Updated_location_successfully", 'location' => $location, 'code' => 200]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update location', 'message' => $e->getMessage()], 500);
        }
    }

    public function show($id, Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');
        if (!$tenantId) {
            return response()->json([
                'error' => 'Tenant identification required',
                'message' => 'X-Tenant-ID header is missing'
            ], 400);
        }

        $location = Location::with([
            'services' => function ($query) use ($tenantId) {
                $query->where('services.tenant_id', $tenantId); // Đảm bảo chỉ định bảng
            },
            'therapists' => function ($query) use ($tenantId) {
                $query->where('employee_profiles.tenant_id', $tenantId); // Đảm bảo chỉ định bảng
            }
        ])
            ->where('locations.id', $id) // Chỉ định bảng
            ->whereColumn('locations.tenant_id', '=', DB::raw((int) $tenantId)) // Ép kiểu để tránh lỗi SQL
            ->firstOrFail();

        return response()->json($location, 200);
    }

    public function getBusinessHours($id, Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');
        if (!$tenantId) {
            return response()->json([
                'error' => 'Tenant identification required',
                'message' => 'X-Tenant-ID header is missing'
            ], 400);
        }

        try {
            $location = Location::where('id', $id)
                ->where('tenant_id', $tenantId)
                ->first();

            if (!$location) {
                return response()->json([
                    'error' => 'Location not found',
                    'message' => 'Location not found for the given ID and tenant'
                ], 404);
            }

            $businessHours = $location->business_hours;
            
            // Nếu có tham số date, lọc business hours theo ngày cụ thể
            $date = $request->input('date');
            if ($date) {
                try {
                    $carbonDate = Carbon::parse($date);
                    $dayOfWeek = $carbonDate->format('l'); // Monday, Tuesday, etc.
                    
                    // Lấy business hours của ngày cụ thể
                    if (isset($businessHours[$dayOfWeek])) {
                        $businessHours = [
                            $dayOfWeek => $businessHours[$dayOfWeek]
                        ];
                    } else {
                        $businessHours = [];
                    }
                } catch (\Exception $e) {
                    return response()->json([
                        'error' => 'Invalid date format',
                        'message' => 'Please provide date in valid format (Y-m-d)'
                    ], 400);
                }
            }

            return response()->json([
                'location_id' => $location->id,
                'location_name' => $location->name,
                'business_hours' => $businessHours
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to get business hours',
                'message' => $e->getMessage()
            ], 500);
        }
    }






    public function checkServiceGroupsByLocation($locationId)
    {

        if (!$locationId) {
            return response()->json([
                'message' => 'Location ID is required',
                'status_code' => 400
            ], 400);
        }

        try {
            // Lấy location có trạng thái ACTIVE
            $location = Location::with([
                'services' => function ($query) {
                    $query->with('serviceGroup');
                }
            ])
                ->where('status', 'ACTIVE')
                ->where('id', $locationId)
                ->first();

            if (!$location) {
                return response()->json([
                    'message' => 'No available location found with the specified location ID',
                    'status_code' => 404
                ], 404);
            }
            // dd($location->business_hours);
            // Kiểm tra giờ hoạt động
            $openDays = collect($location->business_hours)->filter(function ($day) {

                return $day['status'] === 'on';
            });

            if ($openDays->isEmpty()) {
                return response()->json([
                    'message' => 'Location is not available during any open hours',
                    'status_code' => 404
                ], 404);
            }

            // Lấy danh sách service group duy nhất từ các service
            $serviceGroups = $location->services()
                ->whereNull('deleted_at')
                ->with('serviceGroup') // Load serviceGroup
                ->get()
                ->pluck('serviceGroup')
                ->unique('id')
                ->values()
                ->map(function ($item) {
                    return [
                        'id' => $item->id,
                        'name' => $item->name,
                    ];
                });





            return response($serviceGroups);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error while fetching service groups by location',
                'error' => $e->getMessage(),
                'status_code' => 500
            ], 500);
        }
    }


    public function destroy($id)
    {
        $location = Location::findOrFail($id);
        $location->delete();
        return response()->json(['message' => 'Location deleted successfully', "code" => 200]);
    }

    public function import(Request $request)
    {
        $locations = $request->input('locations');
        $tenantId = $request->header('X-Tenant-ID');
        if (!$tenantId) {
            return response()->json([
                'error' => 'Tenant identification required',
                'message' => 'X-Tenant-ID header is missing'
            ], 400);
        }
        $created = [];
        $errors = [];
        foreach ($locations as $index => $data) {
            try {
                $data['tenant_id'] = $tenantId;
                $data['brand_id'] = $tenantId;
                $data['id'] = \Illuminate\Support\Str::uuid();

                $location = \App\Models\Location::create($data);
                $created[] = $location;
$location->update(['deleted_at' => now()]);

            } catch (\Exception $e) {
                $errors[] = [
                    'index' => $index,
                    'error' => $e->getMessage(),
                ];
            }
        }
        return response()->json([
            'created' => $created,
            'errors' => $errors,
            'code' => 200
        ]);
    }

    /**
     * Helper function để lấy role code của user từ Role2 (new role system)
     * 
     * @param string|null $userId
     * @param string|null $tenantId
     * @return string|null
     */
    private function getUserRoleCode($userId, $tenantId)
    {
        if (empty($userId)) {
            return null;
        }

        // 1. Tìm trong EmployeeProfile với new_role_id (Role2)
        $employee = EmployeeProfile::where('id', $userId)
            ->where('tenant_id', $tenantId)
            ->first();

        if ($employee && $employee->new_role_id) {
            $role = Role2::where('id', $employee->new_role_id)
                ->where('tenant_id', $tenantId)
                ->where('status', 'ACTIVE')
                ->first();
            
            if ($role) {
                return $role->code;
            }
        }

        // 2. Fallback: Tìm trong Admin (nếu có new_role_id)
        $admin = Admin::where('id', $userId)
            ->where('tenant_id', $tenantId)
            ->where('status', 'ACTIVE')
            ->first();

        if ($admin && isset($admin->new_role_id)) {
            $role = Role2::where('id', $admin->new_role_id)
                ->where('tenant_id', $tenantId)
                ->where('status', 'ACTIVE')
                ->first();
            
            if ($role) {
                return $role->code;
            }
        }

        // 3. Legacy fallback: Nếu không có new_role_id, check role_id cũ
        if ($employee && $employee->role_id) {
            $oldRole = Role::where('id', $employee->role_id)->first();
            if ($oldRole && isset($oldRole->code)) {
                return $oldRole->code;
            } elseif ($oldRole && isset($oldRole->name)) {
                // Chuyển name thành code format (lowercase)
                return strtolower($oldRole->name);
            }
        }

        return null;
    }
}
