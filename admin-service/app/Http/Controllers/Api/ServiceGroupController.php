<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceGroup;
use App\Models\AfterCare;
use App\Models\ServiceGroupsByLocationView;
use Illuminate\Http\Request;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;

class ServiceGroupController extends Controller
{
    // Create a new service group
     public function store(Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');
        if (!$tenantId) {
            return response()->json([
                'message'     => 'X-Tenant-ID header is missing',
                'status_code' => 400,
            ], 400);
        }

        try {
            $request->validate([
                'name'              => 'required|string|max:255',
                'tag'               => 'nullable|array',
                'tag.*'             => 'string|max:50',
       
                'consent_form_id' => 'nullable|string',
                'visibility'        => 'nullable|string|in:public,private', // Thêm validation cho visibility
                'after_care'        => 'nullable|string',
                'precare'           => 'nullable|string',
            ]);

            $serviceGroup = ServiceGroup::create([
                'name'               => $request->input('name'),
                'tag'                => $request->input('tag', null),
                'tenant_id'          => $tenantId,
            
                'consent_form_id'    => $request->input('consent_form_id'),
                'visibility'         => $request->input('visibility', 'public'), // Thêm visibility với default là public
                'after_care'         => $request->input('after_care'),
                'precare'            => $request->input('precare'),
            ]);

            return response()->json([
                'message'     => 'Service Group created successfully',
                'data'        => $serviceGroup,
                'status_code' => 201,
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message'     => 'Validation failed',
                'errors'      => $e->errors(),
                'status_code' => 422,
            ], 200);
        } catch (\Throwable $e) {
            return response()->json([
                'message'     => 'An error occurred while creating the Service Group',
                'error'       => $e->getMessage(),
                'status_code' => 500,
            ], 200);
        }
    }

    // Get all service groups
    public function index(Request $request)
    {
        try {
            $tenantId = $request->header('X-Tenant-ID');
            $visibility = $request->input('visibility'); // Lấy visibility từ request

            if (!$tenantId) {
                return response()->json([
                    'error' => 'Tenant identification required',
                    'message' => 'X-Tenant-ID header is missing',
                    'status_code' => 400
                ], 200);
            }

            // Khởi tạo query với tenant scope
            $query = ServiceGroup::where('tenant_id', $tenantId);
            
            // Filter by visibility - nếu có thì chỉ trả theo đó, còn không thì lấy hết
            if ($visibility) {
                $query->where('visibility', $visibility);
            }

            $serviceGroups = $query->get();

            return response()->json([
                'service_groups' => $serviceGroups,
                'status_code' => 200
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while fetching Service Groups',
                'error' => $e->getMessage(),
                'status_code' => 200
            ], 500);
        }
    }
public function getServiceGroupsByLocation(Request $request, $locationId)
{
    if (!$locationId) {
        return response()->json([
            'message' => 'Location ID is required',
            'status_code' => 400
        ], 400);
    }

    try {
        $therapistId = $request->query('therapist_id');
        $visibility = $request->query('visibility'); // Thêm filter visibility

        $query = ServiceGroupsByLocationView::query()
            ->where('location_id', $locationId);

        // Filter by visibility - nếu có thì chỉ trả theo đó, còn không thì lấy hết
        if ($visibility) {
            $query->where('visibility', $visibility);
        }

        if (!empty($therapistId)) {
            // Có therapist_id thì lọc bình thường
            $query->where('therapist_id', $therapistId);
        } else {
            // Không có therapist_id thì DISTINCT theo service_group
            $query->select(
                'id',
                'tenant_id',
                'name',
                'tag',
                'consent_form_id',
                'location_id',
                'location_name',
                'visibility' // Thêm visibility vào select
            )->distinct();
        }

        return response()->json($query->get());
    } catch (\Exception $e) {
        return response()->json([
            'message' => 'Error while fetching service groups by location',
            'error' => $e->getMessage(),
            'status_code' => 500
        ], 500);
    }
}


public function getLocationsByServiceGroup($serviceGroupName)
{
    if (!$serviceGroupName) {
        return response()->json([
            'message' => 'Service group name is required',
            'status_code' => 400
        ]);
    }
$serviceGroupName = urldecode($serviceGroupName);

    try {
        // 🔍 Step 0: Convert serviceGroup name → ID
            $serviceGroup = DB::connection('booking_db')
            ->table('service_groups')
 	    ->whereRaw('LOWER(TRIM(name)) LIKE ?', ['%' . strtolower($serviceGroupName) . '%'])

            ->whereNull('deleted_at')
            ->first();


        if (!$serviceGroup) {
            return response()->json([
                'message' => 'Service group not found',
                'status_code' => 404,
                'location_orders' => []
            ]);
        }

        $serviceGroupId = $serviceGroup->id;

        // Step 1: Get service_ids
        $serviceIds = DB::connection('booking_db')
            ->table('services')
            ->where('service_group_id', $serviceGroupId)
            ->whereNull('deleted_at')
            ->pluck('id')
            ->toArray();

        if (empty($serviceIds)) {
            return response()->json([
                'message' => 'No services found',
                'status_code' => 200,
                'location_orders' => []
            ]);
        }

        // Step 2: Get therapist_ids
        $therapistIds = DB::connection('booking_db')
            ->table('employee_services')
            ->whereIn('service_id', $serviceIds)
            ->whereNull('deleted_at')
            ->pluck('employee_artist_profile_id')
            ->unique()
            ->toArray();

        if (empty($therapistIds)) {
            return response()->json([
                'message' => 'No therapist found',
                'status_code' => 200,
                'location_orders' => []
            ]);
        }

        // Step 3: Get locations
        $rawLocations = DB::connection('mysql')
            ->table('employee_profiles as ep')
            ->join('employee_locations as el', 'ep.id', '=', 'el.therapist_id')
            ->join('locations as l', 'el.location_id', '=', 'l.id')
            ->select(
                'l.id as location_id',
                'l.name as location_name',
                'l.brand_id',
                'l.status',
                'l.address',
                'l.contact',
                'l.business_hours',
                'l.created_at',
                'l.updated_at'
            )
            ->whereIn('ep.id', $therapistIds)
            ->whereNull('ep.deleted_at')
            ->where('ep.status', 'ACTIVE')
            ->where('l.status', 'ACTIVE')
            ->distinct()
            ->get();

        // Step 4: Format response
        $locations = $rawLocations->map(function ($loc) {
            return [
                'id' => $loc->location_id,
                'name' => $loc->location_name,
                'brand_id' => $loc->brand_id,
                'status' => $loc->status,
                'created_at' => $loc->created_at,
                'updated_at' => $loc->updated_at,
                'address' => json_decode($loc->address ?? '{}', true),
                'contact' => json_decode($loc->contact ?? '{}', true),
                'business_hours' => json_decode($loc->business_hours ?? '{}', true),
            ];
        });

        return response()->json([
            'message' => 'fetch_success',
            'status_code' => 200,
            'location_orders' => $locations
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'message' => 'Error while fetching location orders',
            'error' => $e->getMessage(),
            'status_code' => 500
        ]);
    }
}



    // Show a specific service group
    // Show a specific service group along with its services
    public function show($id)
    {
        try {
            // Eager load services related to the service group
            $serviceGroup = ServiceGroup::with('services')->findOrFail($id);

            return response()->json([
                'service_group' => $serviceGroup,
                'status_code' => 200
            ], 200);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Service Group not found',
                'status_code' => 404
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while fetching the Service Group',
                'error' => $e->getMessage(),
                'status_code' => 500
            ], 500);
        }
    }


    // Update a specific service group
   public function update(Request $request, $id)
    {
        try {
            $serviceGroup = ServiceGroup::findOrFail($id);

            $request->validate([
                'name'              => 'required|string|max:255',
                'tag'               => 'nullable|array',
                'tag.*'             => 'string|max:50',
                'consent_form_id' => 'nullable|string',
                'visibility'        => 'nullable|string|in:public,private', // Thêm validation cho visibility
                'after_care'        => 'nullable|string',
                'precare'           => 'nullable|string',
            ]);

            $serviceGroup->update([
                'name'               => $request->input('name'),
                'tag'                => $request->input('tag', $serviceGroup->tag),
              
                'consent_form_id'    => $request->input('consent_form_id'),
                'visibility'         => $request->input('visibility', $serviceGroup->visibility), // Thêm visibility
                'after_care'         => $request->input('after_care', $serviceGroup->after_care),
                'precare'            => $request->input('precare', $serviceGroup->precare),
            ]);

            return response()->json([
                'message'     => 'Service Group updated successfully',
                'data'        => $serviceGroup,
                'status_code' => 200,
            ], 200);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message'     => 'Service Group not found',
                'status_code' => 404,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message'     => 'Validation failed',
                'errors'      => $e->errors(),
                'status_code' => 422,
            ], 200);
        } catch (\Throwable $e) {
            return response()->json([
                'message'     => 'An error occurred while updating the Service Group',
                'error'       => $e->getMessage(),
                'status_code' => 500,
            ], 200);
        }
    }

    // Delete a service group
    public function destroy($id)
    {
        try {
            $serviceGroup = ServiceGroup::findOrFail($id);
            $serviceGroup->delete();

            return response()->json([
                'message' => 'Service Group deleted successfully',
                'status_code' => 200
            ], 200);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Service Group not found',
                'status_code' => 404
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while deleting the Service Group',
                'error' => $e->getMessage(),
                'status_code' => 500
            ], 500);
        }
    }
}