<?php

namespace App\Http\Controllers\Api\Location;

use App\Http\Controllers\Controller;
use App\Http\Requests\Location\LocationRequest;
use Eds\EdsPackage\Http\Controllers\BaseController;
use Illuminate\Http\Request;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Validation\ValidationException;

class LocationController extends BaseController
{
    // Ensure all functions are properly closed
    public function getLocation()
    {
        $LocationsService = new AdminService();
        $Locations = $LocationsService->getLocations();

        return $this->response($Locations);
    }
    public function getTenantByDomain(Request $request)
    {
        $TherapistsService = new AdminService();
        $Therapists = $TherapistsService->getTenantByDomain($request);

        return response()->json($Therapists);
    }
    public function show(string $id)
    {
        $LocationsService = new AdminService();
        $Location = $LocationsService->getLocationById($id);

        if (isset($Location['error'])) {
            return response()->json(['error' => 'Location not found'], 404);
        }

        return $this->response($Location);
    }
    public function getServiceGroupsByLocationId(string $id)
    {
        $LocationsService = new AdminService();
        $Location = $LocationsService->getServiceGroupsByLocationId($id);

        if (isset($Location['error'])) {
            return response()->json(['error' => 'Location not found'], 404);
        }

        return $this->response($Location);
    }

    public function store(LocationRequest $request)
    {
        try {
            $LocationsService = new AdminService();
            $Location = $LocationsService->storeLocation($request->all());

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

        $LocationsService = new AdminService();
        $Location = $LocationsService->updateLocation($request->all(), $id);

        if (isset($Location['error'])) {
            return response()->json(['error' => 'Failed to update location'], 400);
        }

        return $this->response($Location);
    }

    public function destroy(string $id)
    {
        $LocationsService = new AdminService();
        $Location = $LocationsService->deleteLocation($id);

        if (isset($Location['error'])) {
            return response()->json(['error' => 'Failed to delete location'], 400);
        }

        return response()->json(['message' => 'Location deleted successfully'], 200);
    }
}
