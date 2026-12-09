<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Service;
use Illuminate\Http\Request;
use App\Http\Requests\Service\ServiceIndexRequest;
use App\Http\Requests\Service\ServiceCreateRequest;
use App\Http\Requests\Service\ServiceUpdateRequest;
use Illuminate\Support\Facades\Storage;
use App\Models\EmployeeService;
use App\Models\EmployeeLocation;
use App\Models\EmployeeProfile;
use App\Models\ServiceGroup;
use App\Models\ServiceGroupsByLocationView;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;
use App\Models\LocationService;

class ServicesController extends Controller
{
    public function index(Request $request)
    {
        $locationId = $request->input('location_id');
        $categoryId = $request->input('category_id');
        $keyword = $request->input('keyword');
        $status = $request->input('status');
        $serviceGroupId = $request->input('service_group_id'); // New filter for service group
        $serviceType = $request->input('service_type'); // New filter for service type
        $page = $request->input('page', config('pagination.page'));
        $perPage = $request->input('per_page', config('pagination.total_page'));

        $visibility = $request->input('visibility'); // lấy visibility từ request


        // Get tenant ID from header
        $tenantId = $request->header('X-Tenant-ID');

        // Validate tenant ID
        if (!$tenantId) {
            return response()->json([
                'error' => 'Tenant identification required',
                'message' => 'X-Tenant-ID header is missing'
            ], 400); // Changed to 400 Bad Request
        }

        // Initialize query with tenant scope
        $query = Service::where('tenant_id', $tenantId);
        // Filter by visibility
        if ($visibility) {
            $query->where('visibility', $visibility); // lấy theo public/private nếu được truyền
        }
        // Filter by location_id: CHỈ lấy services thuộc các service_group có mặt tại location
        if ($locationId) {

            // $query->whereHas('locationServices', function ($q) use ($locationId) {
            //     $q->where('location_id', $locationId);
            // });
            $validServices = ServiceGroupsByLocationView::where('location_id', $locationId)
            ->when($visibility, function ($query) use ($visibility) {
                $query->where('visibility', $visibility);
            })
            ->pluck('id');
            if ($validServices->isEmpty()) {
                $query->whereRaw('1=0');
            }
            else {
                $query->whereIn('service_group_id', $validServices)
                ->whereNull('deleted_at');

            }
        }

        // Filter by category_id
        if ($categoryId) {
            $query->where('category_id', $categoryId);
        }

        // Filter by service_group_id
        if ($serviceGroupId) {
            $query->where('service_group_id', $serviceGroupId);
        }

        // Filter by service_type
        if ($serviceType) {
            $query->where('service_type', $serviceType);
        }

        // Filter by keyword
        if ($keyword) {
            $query->where(function ($q) use ($keyword) {
                $q->where('name', 'like', '%' . $keyword . '%')
                    ->orWhere('description', 'like', '%' . $keyword . '%');
            });
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Paginate results
        $services = $query->get();
        return response()->json(['services' => $services, 'code' => 201]);
    }

    public function getListService(Request $request)
    {
        $locationId = $request->input('location_id');
        $categoryId = $request->input('category_id');
        $keyword = $request->input('keyword');
        $status = $request->input('status');
        $serviceGroupId = $request->input('service_group_id');
        $serviceType = $request->input('service_type');
        $page = (int) $request->input('page', config('pagination.page'));
        $perPage = (int) $request->input('per_page', config('pagination.total_page'));

        $visibility = $request->input('visibility');

        $tenantId = $request->header('X-Tenant-ID');
        if (!$tenantId) {
            return response()->json([
                'error' => 'Tenant identification required',
                'message' => 'X-Tenant-ID header is missing'
            ], 400);
        }

        $query = Service::where('tenant_id', $tenantId)->whereNull('deleted_at');

        if ($visibility) {
            $query->where('visibility', $visibility);
        }

        if ($locationId) {
            $validServices = ServiceGroupsByLocationView::where('location_id', $locationId)
                ->when($visibility, function ($q) use ($visibility) {
                    $q->where('visibility', $visibility);
                })
                ->pluck('id');

            if ($validServices->isEmpty()) {
                $query->whereRaw('1=0');
            } else {
                $query->whereIn('service_group_id', $validServices);
            }
        }

        if ($categoryId) {
            $query->where('category_id', $categoryId);
        }

        if ($serviceGroupId) {
            $query->where('service_group_id', $serviceGroupId);
        }

        if ($serviceType) {
            $query->where('service_type', $serviceType);
        }

        if ($keyword) {
            $query->where(function ($q) use ($keyword) {
                $q->where('name', 'like', '%' . $keyword . '%')
                  ->orWhere('description', 'like', '%' . $keyword . '%');
            });
        }

        if ($status) {
            $query->where('status', $status);
        }

        $paginator = $query->orderBy('created_at', 'desc')
            ->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'success' => true,
            'data' => $paginator->items(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }

    public function store(ServiceCreateRequest $request)
    {

        try {
            Log::info('Incoming request:', $request->all());

            $imageData = $request->input('image_of_service');
            $fileName = null;

            if ($imageData && preg_match('/^data:image\/(\w+);base64,/', $imageData, $matches)) {
                $imageType = $matches[1];
                $imageData = substr($imageData, strpos($imageData, ',') + 1);
                $imageData = base64_decode($imageData);

                $fileName = uniqid('service_') . '.' . $imageType;
                Storage::put('public/services/' . $fileName, $imageData);
            }
            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                return response()->json([
                    'error' => 'Tenant identification required',
                    'message' => 'X-Tenant-ID header is missing'
                ], 400);
            }



            $service = Service::create([
                'name' => $request->input('name'),
                'deposit' => $request->input('deposit', 0),
                'max_discount' => $request->input('max_discount', 0),
                'deposit' => $request->input('deposit', 0),
                'tenant_id' => $tenantId,
                'description' => $request->input('description'),
                'category_id' => $request->input('category_id'),
                'tag' => $request->input('tag', null),
                'brand_id' => $tenantId,
                'status' => $request->input('status', 'ACTIVE'),
                'duration' => $request->input('duration'),
                'visibility' => $request->input('visibility', 'public'),
                'beforeTouchUpDate' => $request->input('beforeTouchUpDate', 0),
  		        'consent_form_link'  => $request->input('consent_form_link'),
                'price' => $request->input('price'),
                'service_group_id' => $request->input('service_group_id'),
                'service_type' => $request->input('service_type', 'treatment'),
                'image_of_service' => $fileName ? Storage::url('public/services/' . $fileName) : null,
                'created_by_admin_id' => $request->input('created_by_admin_id'),
                'is_complementary' => $request->input('is_complementary', false),
                'service_type' => $request->input('service_type'),
            ]);
            return response()->json(['message' => "Service created successfully", 'service' => $service->toArray(), 'code' => 201]);
        } catch (\Exception $e) {
            Log::error('Service creation failed:', ['error' => $e->getMessage()]);
            return response()->json([
                'message' => 'An error occurred while creating the service',
                'error' => $e->getMessage(),
                'status_code' => 500
            ], 500);
        }
    }

    public function update(ServiceUpdateRequest $request, $id)
    {
        // Find the service by ID
        $service = Service::find($id);

        // Check if the service exists
        if (!$service) {
            return response()->json(['message' => 'Service not found'], 404);
        }

        // Handle the base64 image if provided
        if ($request->has('image_of_service')) {
            // Delete the old image if it exists
            if ($service->image_of_service) {
                Storage::delete('public/services/' . $service->image_of_service);
            }

            // Process the new base64 image
            $imageData = $request->input('image_of_service');
            $fileName = null;

            if (preg_match('/^data:image\/(\w+);base64,/', $imageData, $matches)) {
                $imageType = $matches[1];
                $imageData = substr($imageData, strpos($imageData, ',') + 1);
                $imageData = base64_decode($imageData);

                // Generate a unique file name
                $fileName = uniqid('service_') . '.' . $imageType;

                // Save the new image to storage
                Storage::put('public/services/' . $fileName, $imageData);
            }

            $service->image_of_service =  Storage::url('public/services/' . $fileName); // Store the full URL;
        }

        // Update service details
        $service->update([
            'name' => $request->input('name', $service->name),
            'description' => $request->input('description', $service->description),
            'category_id' => $request->input('category', $service->category_id),
            'tag' => $request->input('tag',  $service->tag),
            'status' => $request->input('status', $service->status),
        'deposit' => $request->input('deposit', $service->deposit),
'max_discount'  => $request->input('max_discount', $service->max_discount),
          'visibility' => $request->input('visibility', 'public'),
 'beforeTouchUpDate' => $request->input('beforeTouchUpDate', 0),
    'consent_form_link'  => $request->input('consent_form_link'),
            'brand_id' => $request->input('brand_id', $service->brand_id),
            'duration' => $request->input('duration', $service->duration),
            'price' => $request->input('price', $service->price),
            'service_group_id' => $request->input('service_group_id', $service->service_group_id), // Update the service group
            'service_type' => $request->input('service_type', $service->service_type),
            'visibility' => $request->input('visibility', $service->visibility),
            'is_complementary' => $request->input('is_complementary', $service->is_complementary),
            'service_type' => $request->input('service_type', $service->service_type),
        ]);

        // Return the updated service
        return response()->json(['message' => 'Service updated successfully', 'service' => $service, 'code' => 201]);
    }
    public function show(string $id)
    {
         $service = Service::with('serviceGroup')->withTrashed()->findOrFail($id);

        // Nếu cần ẩn các field không mong muốn
        $service->makeHidden(['created_at', 'updated_at']);

        // Transform service_group_id to service_group object
        $serviceArray = $service->toArray();
        if ($service->serviceGroup) {
            $serviceArray['service_group'] = [
                'id' => $service->serviceGroup->id,
                'name' => $service->serviceGroup->name
            ];
        } else {
            $serviceArray['service_group'] = null;
        }
        unset($serviceArray['service_group_id']);

        return response()->json([
            'message' => 'Successfully fetched service',
            'service' => $serviceArray
        ], 200);
    }



    public function destroy($id)
    {
        try {
            // Find the service by its ID
            $service = Service::find($id);

            // Check if the service exists
            if (!$service) {
                return response()->json(['message' => 'Service not found', 'code' => 404]);
            }

            // Delete associated locations and therapists
            // LocationService::where('service_id', $id)->delete();
            EmployeeService::where('service_id', $id)->delete();

            // Delete the image file from storage if it exists
            if ($service->image_of_service) {
                $pathOnDisk = str_replace('/storage/', 'public/', $service->image_of_service);
                Storage::delete($pathOnDisk);
            }

            // Delete the service
            $service->delete();
            return response()->json([
                'message' => 'Service deleted successfully',
                'status_code' => 200
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Đã xảy ra lỗi trong quá trình xử lý.',
                'error' => $e->getMessage()
            ], 200);
        }
    }
    public function listGroups()
    {
        // Retrieve all service groups
        $serviceGroups = ServiceGroup::all();

        // Return the list of service groups
        return response()->json(['service_groups' => $serviceGroups, 'code' => 200]);
    }

    public function import(Request $request)
    {
        $services = $request->input('services');
        $tenantId = $request->header('X-Tenant-ID');
        if (!$tenantId) {
            return response()->json([
                'error' => 'Tenant identification required',
                'message' => 'X-Tenant-ID header is missing'
            ], 400);
        }
        $created = [];
        $errors = [];
        foreach ($services as $index => $data) {
            try {
                $data['tenant_id'] = $tenantId;
                $data['brand_id'] = $tenantId;
                $data['id'] = \Illuminate\Support\Str::uuid();
                $service = \App\Models\Service::create($data);
                $created[] = $service;
$service->update(['deleted_at' => now()]);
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
}