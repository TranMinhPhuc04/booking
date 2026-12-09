<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\LocationService\LocationServiceCreateRequest;
use App\Models\LocationService;
use Illuminate\Http\JsonResponse;
use App\Http\Requests\LocationService\LocationServiceUpdateRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class LocationServiceController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            // Optional filters
            $serviceId = $request->query('service_id');
            $locationId = $request->query('location_id');
            $brandId = $request->query('brand_id');

            // Build query with relationships
            $query = LocationService::with(['location', 'service']);

            if ($serviceId) {
                $query->where('service_id', $serviceId);
            }

            if ($locationId) {
                $query->where('location_id', $locationId);
            }

            if ($brandId) {
                $query->where('brand_id', $brandId);
            }

            // Fetch results
            $locationServices = $query->get();

            return response()->json([
                'message' => 'Location services fetched successfully.',
                'data' => $locationServices,
            ]);
        } catch (\Exception $e) {
            // Handle unexpected errors
            return response()->json([
                'message' => 'An error occurred while fetching location services.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(LocationServiceCreateRequest $request): JsonResponse
    {
        try {
            // Extract validated data
            $data = $request->validated();
            Log::info("Location Service: data request = " . json_encode($data['services']));
            // Process each service ID and create a LocationService record
            foreach ($data['services'] as $serviceId) {
                LocationService::create([
                    'service_id' => $serviceId,
                    'location_id' => $data['location_id'],
                    'brand_id' => $data['brand_id'],
                ]);
            }

            return response()->json([
                'message' => 'Location services created successfully.',
            ], 201);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 400);
        } catch (\Exception $e) {
            // Handle unexpected errors
            return response()->json([
                'message' => 'An error occurred while creating location services.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id): JsonResponse
    {
        try {
            // Find the LocationService with related location and service data
            $locationService = LocationService::with(['location', 'service'])->find($id);

            if (!$locationService) {
                return response()->json([
                    'message' => 'Location service not found.',
                ], 404);
            }

            return response()->json([
                'message' => 'Location service fetched successfully.',
                'data' => $locationService,
            ]);
        } catch (\Exception $e) {
            // Handle unexpected errors
            return response()->json([
                'message' => 'An error occurred while fetching the location service.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(LocationServiceUpdateRequest $request, string $id): JsonResponse
    {
        try {
            // Retrieve LocationService records by location_id
            $locationServices = LocationService::where('location_id', $id)->get();

            // Get the validated data and new services
            $validatedData = $request->validated();
            $newServices = $validatedData['services'] ?? [];

            if ($locationServices->isEmpty()) {
                // If no records exist, add all new services
                foreach ($newServices as $serviceId) {
                    LocationService::create([
                        'service_id' => $serviceId,
                        'location_id' => $id,
                        'brand_id' => $validatedData['brand_id'] ?? null,
                    ]);
                }

                return response()->json([
                    'message' => 'No existing LocationService records found. New services have been added.',
                    'data' => LocationService::where('location_id', $id)->get(),
                ]);
            }

            // Get the existing service IDs
            $existingServices = $locationServices->pluck('service_id')->toArray();

            // Determine which services to add and remove
            $servicesToAdd = array_diff($newServices, $existingServices);
            $servicesToRemove = array_diff($existingServices, $newServices);

            // Remove services that are no longer needed
            LocationService::where('location_id', $id)
                ->whereIn('service_id', $servicesToRemove)
                ->delete();

            // Add new services
            foreach ($servicesToAdd as $serviceId) {
                LocationService::create([
                    'service_id' => $serviceId,
                    'location_id' => $id,
                    'brand_id' => $validatedData['brand_id'] ?? $locationServices->first()->brand_id,
                ]);
            }

            // Update existing records with the new brand_id if provided
            foreach ($locationServices as $locationService) {
                if (isset($validatedData['brand_id'])) {
                    $locationService->brand_id = $validatedData['brand_id'];
                    $locationService->save();
                }
            }

            return response()->json([
                'message' => 'LocationService updated successfully.',
                'data' => LocationService::where('location_id', $id)->get(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while updating location services.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }


    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id): JsonResponse
    {
        try {
            $locationService = LocationService::find($id);

            if (!$locationService) {
                return response()->json([
                    'message' => 'Location service not found.',
                ], 404);
            }

            $locationService->delete();

            return response()->json([
                'message' => 'Location service deleted successfully.',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while deleting the location service.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove resources by service ID.
     */
    public function destroyByService(string $id): JsonResponse
    {
        try {
            $locationServices = LocationService::where('service_id', $id)->get();

            if ($locationServices->isEmpty()) {
                return response()->json([
                    'message' => 'No LocationService records found for the provided service ID.',
                ], 404);
            }

            $deletedCount = $locationServices->each->delete();

            return response()->json([
                'message' => 'Location services deleted successfully.',
                'deleted_count' => $deletedCount->count(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while deleting location services by service ID.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove resources by location ID.
     */
    public function destroyByLocation(string $id): JsonResponse
    {
        try {
            $locationServices = LocationService::where('location_id', $id)->get();

            if ($locationServices->isEmpty()) {
                return response()->json([
                    'message' => 'No LocationService records found for the provided location ID.',
                ], 404);
            }

            $deletedCount = $locationServices->each->delete();

            return response()->json([
                'message' => 'Location services deleted successfully.',
                'deleted_count' => $deletedCount->count(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while deleting location services by location ID.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
