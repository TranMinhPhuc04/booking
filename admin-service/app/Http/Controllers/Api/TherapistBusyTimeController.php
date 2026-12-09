<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TherapistBusyTime\CreateTherapistBusyTimeRequest;
use App\Http\Requests\TherapistBusyTime\UpdateTherapistBusyTimeRequest;
use App\Models\TherapistBusyTime;
use App\Models\EmployeeProfile;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Carbon\Carbon;

class TherapistBusyTimeController extends Controller
{
    /**
     * Display a listing of therapist busy times.
     */
    public function index(Request $request)
    {
        try {
            $tenantId = Tenant::current()->id ?? null;

            $query = TherapistBusyTime::with('therapist:id,first_name,last_name')
                ->whereHas('therapist', function ($q) use ($tenantId) {
                    if ($tenantId) {
                        $q->where('tenant_id', $tenantId);
                    }
                });

            // Filter by therapist_id
            if ($request->has('therapist_id')) {
                $query->where('therapist_id', $request->therapist_id);
            }

            // Filter by date range (dùng from_time vì đã là datetime)
            if ($request->has('date_from')) {
                $query->whereDate('from_time', '>=', $request->date_from);
            }

            if ($request->has('date_to')) {
                $query->whereDate('from_time', '<=', $request->date_to);
            }

            // Filter by specific date
            if ($request->has('date')) {
                $query->whereDate('from_time', $request->date);
            }

            $perPage = $request->get('per_page', 15);
            $busyTimes = $query->orderBy('from_time', 'desc')
                ->paginate($perPage);

            // Format datetime cho paginated results
            $formattedData = $busyTimes->getCollection()->map(function ($busyTime) {
                return [
                    'id' => $busyTime->id,
                    'therapist_id' => $busyTime->therapist_id,
                    'from_time' => Carbon::parse($busyTime->from_time)->format('Y-m-d H:i:s'),
                    'to_time' => Carbon::parse($busyTime->to_time)->format('Y-m-d H:i:s'),
                    'description' => $busyTime->description,
                    'prevent_online_booking' => $busyTime->prevent_online_booking ?? false,
                    'created_at' => $busyTime->created_at ? Carbon::parse($busyTime->created_at)->format('Y-m-d H:i:s') : null,
                    'updated_at' => $busyTime->updated_at ? Carbon::parse($busyTime->updated_at)->format('Y-m-d H:i:s') : null,
                    'therapist' => $busyTime->therapist ? [
                        'id' => $busyTime->therapist->id,
                        'first_name' => $busyTime->therapist->first_name,
                        'last_name' => $busyTime->therapist->last_name,
                    ] : null,
                ];
            });

            // Tạo pagination response với data đã format
            $busyTimes->setCollection($formattedData);

            return response()->json([
                'status' => 'success',
                'data' => $busyTimes,
            ], 200);
        } catch (\Exception $e) {
            Log::error('Failed to fetch therapist busy times: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch therapist busy times',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Store a newly created therapist busy time.
     */
    public function store(CreateTherapistBusyTimeRequest $request)
    {
        try {
            DB::beginTransaction();

            $tenantId = Tenant::current()->id ?? null;

            // Verify therapist belongs to current tenant
            $therapist = EmployeeProfile::where('id', $request->therapist_id)
                ->where('tenant_id', $tenantId)
                ->firstOrFail();

            $busyTime = TherapistBusyTime::create([
                'id' => Str::uuid(),
                'therapist_id' => $request->therapist_id,
                'from_time' => $request->from_time,
                'to_time' => $request->to_time,
                'description' => $request->description,
                'prevent_online_booking' => $request->boolean('prevent_online_booking', false),
            ]);

            DB::commit();

            $busyTime->load('therapist:id,first_name,last_name');

            // Format response với datetime đúng format
            $formattedData = [
                'id' => $busyTime->id,
                'therapist_id' => $busyTime->therapist_id,
                'from_time' => Carbon::parse($busyTime->from_time)->format('Y-m-d H:i:s'),
                'to_time' => Carbon::parse($busyTime->to_time)->format('Y-m-d H:i:s'),
                'description' => $busyTime->description,
                'prevent_online_booking' => $busyTime->prevent_online_booking ?? false,
                'created_at' => $busyTime->created_at ? Carbon::parse($busyTime->created_at)->format('Y-m-d H:i:s') : null,
                'updated_at' => $busyTime->updated_at ? Carbon::parse($busyTime->updated_at)->format('Y-m-d H:i:s') : null,
                'therapist' => $busyTime->therapist ? [
                    'id' => $busyTime->therapist->id,
                    'first_name' => $busyTime->therapist->first_name,
                    'last_name' => $busyTime->therapist->last_name,
                ] : null,
            ];

            return response()->json([
                'status' => 'success',
                'message' => 'Therapist busy time created successfully',
                'data' => $formattedData,
            ], 201);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            DB::rollBack();
            return response()->json([
                'status' => 'error',
                'message' => 'Therapist not found in current tenant',
            ], 404);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to create therapist busy time: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create therapist busy time',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified therapist busy time.
     */
    public function show(string $id)
    {
        try {
            $tenantId = Tenant::current()->id ?? null;

            $busyTime = TherapistBusyTime::with('therapist:id,first_name,last_name')
                ->whereHas('therapist', function ($q) use ($tenantId) {
                    if ($tenantId) {
                        $q->where('tenant_id', $tenantId);
                    }
                })
                ->findOrFail($id);

            // Format response với datetime đúng format
            $formattedData = [
                'id' => $busyTime->id,
                'therapist_id' => $busyTime->therapist_id,
                'from_time' => Carbon::parse($busyTime->from_time)->format('Y-m-d H:i:s'),
                'to_time' => Carbon::parse($busyTime->to_time)->format('Y-m-d H:i:s'),
                'description' => $busyTime->description,
                'prevent_online_booking' => $busyTime->prevent_online_booking ?? false,
                'created_at' => $busyTime->created_at ? Carbon::parse($busyTime->created_at)->format('Y-m-d H:i:s') : null,
                'updated_at' => $busyTime->updated_at ? Carbon::parse($busyTime->updated_at)->format('Y-m-d H:i:s') : null,
                'therapist' => $busyTime->therapist ? [
                    'id' => $busyTime->therapist->id,
                    'first_name' => $busyTime->therapist->first_name,
                    'last_name' => $busyTime->therapist->last_name,
                ] : null,
            ];

            return response()->json([
                'status' => 'success',
                'data' => $formattedData,
            ], 200);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Therapist busy time not found',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to fetch therapist busy time: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch therapist busy time',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Update the specified therapist busy time.
     */
    public function update(UpdateTherapistBusyTimeRequest $request, string $id)
    {
        try {
            DB::beginTransaction();

            $tenantId = Tenant::current()->id ?? null;

            $busyTime = TherapistBusyTime::whereHas('therapist', function ($q) use ($tenantId) {
                    if ($tenantId) {
                        $q->where('tenant_id', $tenantId);
                    }
                })
                ->findOrFail($id);

            // Verify therapist belongs to current tenant if therapist_id is being updated
            if ($request->has('therapist_id')) {
                $therapist = EmployeeProfile::where('id', $request->therapist_id)
                    ->where('tenant_id', $tenantId)
                    ->firstOrFail();
            }

            $updateData = $request->only(['therapist_id', 'from_time', 'to_time', 'description']);
            
            // Xử lý prevent_online_booking riêng vì nó là boolean
            if ($request->has('prevent_online_booking')) {
                $updateData['prevent_online_booking'] = $request->boolean('prevent_online_booking');
            }
            
            $busyTime->update($updateData);

            DB::commit();

            $busyTime->load('therapist:id,first_name,last_name');

            // Format response với datetime đúng format
            $formattedData = [
                'id' => $busyTime->id,
                'therapist_id' => $busyTime->therapist_id,
                'from_time' => Carbon::parse($busyTime->from_time)->format('Y-m-d H:i:s'),
                'to_time' => Carbon::parse($busyTime->to_time)->format('Y-m-d H:i:s'),
                'description' => $busyTime->description,
                'prevent_online_booking' => $busyTime->prevent_online_booking ?? false,
                'created_at' => $busyTime->created_at ? Carbon::parse($busyTime->created_at)->format('Y-m-d H:i:s') : null,
                'updated_at' => $busyTime->updated_at ? Carbon::parse($busyTime->updated_at)->format('Y-m-d H:i:s') : null,
                'therapist' => $busyTime->therapist ? [
                    'id' => $busyTime->therapist->id,
                    'first_name' => $busyTime->therapist->first_name,
                    'last_name' => $busyTime->therapist->last_name,
                ] : null,
            ];

            return response()->json([
                'status' => 'success',
                'data' => $formattedData,
            ], 200);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            DB::rollBack();
            return response()->json([
                'status' => 'error',
                'message' => 'Therapist busy time or therapist not found',
            ], 404);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to update therapist busy time: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update therapist busy time',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified therapist busy time.
     */
    public function destroy(string $id)
    {
        try {
            $tenantId = Tenant::current()->id ?? null;

            $busyTime = TherapistBusyTime::whereHas('therapist', function ($q) use ($tenantId) {
                    if ($tenantId) {
                        $q->where('tenant_id', $tenantId);
                    }
                })
                ->findOrFail($id);

            $busyTime->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Therapist busy time deleted successfully',
            ], 200);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Therapist busy time not found',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to delete therapist busy time: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete therapist busy time',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get busy times by therapist ID.
     */
    public function getByTherapist(Request $request, string $therapistId)
    {
        try {
            $tenantId = Tenant::current()->id ?? null;

            // Verify therapist belongs to current tenant
            $therapist = EmployeeProfile::where('id', $therapistId)
                ->where('tenant_id', $tenantId)
                ->firstOrFail();

            $query = TherapistBusyTime::where('therapist_id', $therapistId);

            // Filter by date range (dùng from_time vì đã là datetime)
            if ($request->has('date_from')) {
                $query->whereDate('from_time', '>=', $request->date_from);
            }

            if ($request->has('date_to')) {
                $query->whereDate('from_time', '<=', $request->date_to);
            }

            // Filter by specific date
            if ($request->has('date')) {
                $query->whereDate('from_time', $request->date);
            }

            $busyTimes = $query->orderBy('from_time', 'asc')
                ->get()
                ->map(function ($busyTime) {
                    return [
                        'id' => $busyTime->id,
                        'therapist_id' => $busyTime->therapist_id,
                        'from_time' => Carbon::parse($busyTime->from_time)->format('Y-m-d H:i:s'),
                        'to_time' => Carbon::parse($busyTime->to_time)->format('Y-m-d H:i:s'),
                        'description' => $busyTime->description,
                        'prevent_online_booking' => $busyTime->prevent_online_booking ?? false,
                        'created_at' => $busyTime->created_at ? Carbon::parse($busyTime->created_at)->format('Y-m-d H:i:s') : null,
                        'updated_at' => $busyTime->updated_at ? Carbon::parse($busyTime->updated_at)->format('Y-m-d H:i:s') : null,
                    ];
                });

            return response()->json([
                'status' => 'success',
                'data' => $busyTimes->values(),
            ], 200);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Therapist not found in current tenant',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to fetch therapist busy times: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch therapist busy times',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get busy times by location, service, and date.
     * Lấy busy times của tất cả thợ trong location và có service trong ngày cụ thể.
     */
    public function getByLocationAndService(Request $request)
    {
        try {
            $tenantId = Tenant::current()->id ?? null;

            // Validate required parameters
            $request->validate([
                'date' => 'required|date',
                'location_id' => 'required|string',
                'service_id' => 'required|string',
            ]);

            $date = $request->date;
            $locationId = $request->location_id;
            $serviceId = $request->service_id;

            // Verify location belongs to current tenant
            $location = DB::table('locations')
                ->where('id', $locationId)
                ->where('tenant_id', $tenantId)
                ->first();

            if (!$location) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Location not found in current tenant',
                ], 404);
            }

            // Verify service belongs to current tenant
            $service = DB::connection('booking_db')
                ->table('services')
                ->where('id', $serviceId)
                ->where('tenant_id', $tenantId)
                ->where('status', 'ACTIVE')
                ->whereNull('deleted_at')
                ->first();

            if (!$service) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Service not found or inactive in current tenant',
                ], 404);
            }

            // Lấy tất cả therapists có trong location (thông qua EmployeeProfile có tenant_id)
            $therapistsInLocation = DB::table('employee_locations')
                ->join('employee_profiles', 'employee_locations.therapist_id', '=', 'employee_profiles.id')
                ->where('employee_locations.location_id', $locationId)
                ->where('employee_profiles.tenant_id', $tenantId)
                ->whereNull('employee_profiles.deleted_at')
                ->pluck('employee_locations.therapist_id')
                ->toArray();

            // Lấy tất cả therapists có service (filter theo brand_id = tenant_id)
            $therapistsWithService = DB::connection('booking_db')
                ->table('employee_services')
                ->where('service_id', $serviceId)
                ->where('brand_id', $tenantId)
                ->whereNull('deleted_at')
                ->pluck('employee_artist_profile_id')
                ->toArray();

            // Intersect: Lấy therapists có cả location và service
            $therapistIds = array_intersect($therapistsInLocation, $therapistsWithService);

            // Nếu không có therapist nào thỏa mãn, trả về list rỗng
            if (empty($therapistIds)) {
                return response()->json([
                    'status' => 'success',
                    'data' => [],
                ], 200);
            }

            // Lấy busy times của các therapists trong ngày cụ thể
            $busyTimes = TherapistBusyTime::with('therapist:id,first_name,last_name')
                ->whereIn('therapist_id', $therapistIds)
                ->whereDate('from_time', $date)
                ->whereHas('therapist', function ($q) use ($tenantId) {
                    if ($tenantId) {
                        $q->where('tenant_id', $tenantId);
                    }
                })
                ->orderBy('from_time', 'asc')
                ->get()
                ->map(function ($busyTime) {
                    return [
                        'id' => $busyTime->id,
                        'therapist_id' => $busyTime->therapist_id,
                        'from_time' => Carbon::parse($busyTime->from_time)->format('Y-m-d H:i:s'),
                        'to_time' => Carbon::parse($busyTime->to_time)->format('Y-m-d H:i:s'),
                        'description' => $busyTime->description,
                        'prevent_online_booking' => $busyTime->prevent_online_booking ?? false,
                        'created_at' => $busyTime->created_at ? Carbon::parse($busyTime->created_at)->format('Y-m-d H:i:s') : null,
                        'updated_at' => $busyTime->updated_at ? Carbon::parse($busyTime->updated_at)->format('Y-m-d H:i:s') : null,
                        'therapist' => $busyTime->therapist ? [
                            'id' => $busyTime->therapist->id,
                            'first_name' => $busyTime->therapist->first_name,
                            'last_name' => $busyTime->therapist->last_name,
                        ] : null,
                    ];
                });

            return response()->json([
                'status' => 'success',
                'data' => $busyTimes->values(),
            ], 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to fetch therapist busy times by location and service: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch therapist busy times',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}

