<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Employeetherapists;
use App\Http\Requests\LocationEmployee\LocationEmployeeCreateRequest;
use App\Http\Requests\LocationEmployee\LocationEmployeeUpdateRequest;
use Illuminate\Http\JsonResponse;
use App\Models\EmployeeLocation;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class LocationTherapistController extends Controller
{

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            // Optional filters
            $therapistId = $request->query('therapist_id');
            $locationId = $request->query('location_id');
            $brandId = $request->query('brand_id');

            // Build query with relationships
            $query = EmployeeLocation::with(['location', 'therapist']);

            if ($therapistId) {
                $query->where('therapist_id', $therapistId);
            }

            if ($locationId) {
                $query->where('location_id', $locationId);
            }

            if ($brandId) {
                $query->where('brand_id', $brandId);
            }

            // Fetch results
            $locationEmployee = $query->get();

            return response()->json([
                'message' => 'Location therapistss fetched successfully.',
                'data' => $locationEmployee,
            ]);
        } catch (\Exception $e) {
            // Handle unexpected errors
            return response()->json([
                'message' => 'An error occurred while fetching location therapistss.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }


    /**
     * Store a newly created resource in storage.
     */
    public function store(LocationEmployeeCreateRequest $request): JsonResponse
    {
        try {
            // Extract validated data
            $data = $request->validated();
            Log::info("Location Employee: data request = " . json_encode($data['therapists']));
            // Process each therapists ID and create a Locationtherapists record
            foreach ($data['therapists'] as $therapistId) {
                EmployeeLocation::create([
                    'therapist_id' => $therapistId,
                    'location_id' => $data['location_id'],
                    'brand_id' => $data['brand_id'],
                ]);
            }

            return response()->json([
                'message' => 'Location therapists created successfully.',
            ], 201);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 400);
        } catch (\Exception $e) {
            // Handle unexpected errors
            throw new \Exception("An error occurred while creating location therapistss: " . $e->getMessage());
        }
    }


    /**
     * Display the specified resource.
     */
    /**
     * Get locations of a therapist
     */
    public function getTherapistLocations($therapistId)
    {
        try {
            // Kiểm tra therapist có tồn tại không
            $therapist = EmployeeProfile::findOrFail($therapistId);

            // Lấy các location từ bảng EmployeeLocation
            $locations = EmployeeLocation::with('location')
                ->where('therapist_id', $therapistId)
                ->get()
                ->map(function ($employeeLocation) {
                    return $employeeLocation->location;
                });

            return response()->json([
                'message' => 'Therapist locations fetched successfully',
                'data' => $locations,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to fetch therapist locations',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(LocationEmployeeUpdateRequest $request, string $id): JsonResponse
    {
        try {


            // Retrieve Locationtherapists records by location_id
            $locationEmployee = EmployeeLocation::all();

            // Get the validated data and new therapists
            $validatedData = $request->validated();
            $newEmployee = $validatedData['therapists'] ?? [];

            if ($locationEmployee->isEmpty()) {
                // If no records exist, add all new therapists
                foreach ($newEmployee as $therapistId) {
                    EmployeeLocation::create([
                        'therapist_id' => $therapistId,
                        'location_id' => $id,
                        'brand_id' => $validatedData['brand_id'] ?? null, // Default to null if brand_id not provided
                    ]);
                }

                return response()->json([
                    'message' => 'No existing Location therapists records found. New therapists have been added.',
                    'data' => EmployeeLocation::where('location_id', $id)->get(),
                ]);
            }

            // Get the existing therapists IDs
            $existingEmployee = $locationEmployee->pluck('therapist_id')->toArray();

            // Determine which therapists to add and remove
            $employeeToAdd = array_diff($newEmployee, $existingEmployee);
            $employeeToRemove = array_diff($existingEmployee, $newEmployee);


            // Remove therapists that are no longer needed
            if (!empty($employeeToRemove)) {
                EmployeeLocation::where('location_id', $id)
                    ->whereIn('therapist_id', $employeeToRemove)
                    ->delete();
            }

            // Add new therapists
            foreach ($employeeToAdd as $therapistsId) {
                EmployeeLocation::create([
                    'therapist_id' => $therapistsId,
                    'location_id' => $id,
                    'brand_id' => $validatedData['brand_id'] ?? $locationEmployee->first()->brand_id,
                ]);
            }

            // Update existing records with the new brand_id if provided
            foreach ($locationEmployee as $locationtherapists) {
                if (isset($validatedData['brand_id'])) {
                    $locationtherapists->brand_id = $validatedData['brand_id'];
                    $locationtherapists->save();
                }
            }

            return response()->json([
                'message' => 'Location therapists updated successfully.',
                'data' => EmployeeLocation::where('location_id', $id)->get(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while updating location therapists.',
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
            $locationtherapists = EmployeeLocation::find($id);

            if (!$locationtherapists) {
                return response()->json([
                    'message' => 'Location therapists not found.',
                ], 404);
            }

            $locationtherapists->delete();

            return response()->json([
                'message' => 'Location therapists deleted successfully.',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while deleting the location therapists.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove resources by therapists ID.
     */
    public function destroyBytherapists(string $id): JsonResponse
    {
        try {
            $locationEmployee = EmployeeLocation::where('therapist_id', $id)->get();

            if ($locationEmployee->isEmpty()) {
                return response()->json([
                    'message' => 'No Locationtherapists records found for the provided therapists ID.',
                ], 404);
            }

            $deletedCount = $locationEmployee->each->delete();

            return response()->json([
                'message' => 'Location therapistss deleted successfully.',
                'deleted_count' => $deletedCount->count(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while deleting location therapistss by therapists ID.',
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
            $locationEmployee = EmployeeLocation::where('location_id', $id)->get();

            if ($locationEmployee->isEmpty()) {
                return response()->json([
                    'message' => 'No Locationtherapists records found for the provided location ID.',
                ], 404);
            }

            $deletedCount = $locationEmployee->each->delete();

            return response()->json([
                'message' => 'Location therapistss deleted successfully.',
                'deleted_count' => $deletedCount->count(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while deleting location therapistss by location ID.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
