<?php

namespace App\Http\Controllers\Api\Location;

use App\Http\Controllers\Controller;
use App\Http\Requests\Location\LocationRequest;
use Eds\EdsPackage\Http\Controllers\BaseController;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Http\Request;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Validation\ValidationException;

class LocationController extends BaseController
{
    // Ensure all functions are properly closed
    public function getLocation(Request $request)
    {

        $adminService = new AdminService();
        $Locations = $adminService->getLocations($request);

        return $this->response($Locations);
    }

    public function show(string $id)
    {
        $adminService = new AdminService();
        $Location = $adminService->getLocationById($id);

        if (isset($Location['error'])) {
            return response()->json(['error' => 'Location not found'], 404);
        }

        return $this->response($Location);
    }
    public function getServiceGroupsByLocationId(string $id)
    {
        $adminService = new AdminService();
        $Location = $adminService->getServiceGroupsByLocationId($id);

        if (isset($Location['error'])) {
            return response()->json(['error' => 'Location not found'], 404);
        }

        return $this->response($Location);
    }

    public function getBusinessHours(string $id, Request $request)
    {
        $adminService = new AdminService();
        $businessHours = $adminService->getLocationBusinessHours($id, $request);

        if (isset($businessHours['error'])) {
            return response()->json(['error' => 'Failed to get business hours'], 404);
        }

        return $this->response($businessHours);
    }

    public function store(Request $request)
    {
        try {
            $adminService = new AdminService();
            $Location = $adminService->storeLocation($request->all());

            return $this->response($Location);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 400);
        } catch (\Throwable $th) {
            \Log::error("Error creating therapist: " . $th->getMessage());

            return response()->json([
                'error' => $th->getMessage(),
                'file' => $th->getFile(),
                'line' => $th->getLine(),
                'trace' => $th->getTraceAsString(),
            ], 500);
        }
    }
  public function import(Request $request)
    {
        try {
            $adminService = new AdminService();
            $Location = $adminService->importLocation($request->all());

            return $this->response($Location);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 400);
        } catch (\Throwable $th) {
            \Log::error("Error creating therapist: " . $th->getMessage());

            return response()->json([
                'error' => $th->getMessage(),
                'file' => $th->getFile(),
                'line' => $th->getLine(),
                'trace' => $th->getTraceAsString(),
            ], 500);
        }
    }



    public function update(Request $request, string $id)
    {

        $adminService = new AdminService();
        $Location = $adminService->updateLocation($request->all(), $id);

        if (isset($Location['error'])) {
            return response()->json(['error' => 'Failed to update location'], 400);
        }

        return $this->response($Location);
    }

    public function destroy(string $id)
    {
        $adminService = new AdminService();
        $Location = $adminService->deleteLocation($id);

        if (isset($Location['error'])) {
            return response()->json(['error' => 'Failed to delete location'], 400);
        }

        return response()->json(['message' => 'Location deleted successfully'], 200);
    }
}
