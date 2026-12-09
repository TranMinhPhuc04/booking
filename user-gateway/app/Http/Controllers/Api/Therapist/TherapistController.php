<?php

namespace App\Http\Controllers\Api\Therapist;

use App\Http\Requests\Therapist\TherapistRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Eds\EdsPackage\Services\AdminService;
use PhpParser\Node\Stmt\TryCatch;

class TherapistController extends Controller
{
    // Ensure all functions are properly closed
    public function getTherapist(Request $request)
    {
        $TherapistsService = new AdminService();
        $Therapists = $TherapistsService->getTherapistByCondition($request);

        return response()->json($Therapists);
    }


    public function show(string $id)
    {
        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->getTherapistById($id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Therapist not found'], 404);
        }

        return response()->json($Therapist);
    }
    protected function validateTherapistData(Request $request, $isUpdate = false)
    {
        $rules = [];

        if ($isUpdate) {
            foreach ($rules as $key => $value) {
                $rules[$key] = str_replace('required', 'nullable', $value);
            }
        }

        return $request->validate($rules);
    }
    public function getTenantByDomain(Request $request)
    {
        $TherapistsService = new AdminService();
        $Therapists = $TherapistsService->getTenantByDomain($request);

        return response()->json($Therapists);
    }
    public function store(Request $request)

    {
        try {
            $TherapistsService = new AdminService();
            $Therapist = $TherapistsService->storeTherapist($request->all());

            return response()->json($Therapist, 201);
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
        $validatedData
            = $this->validateTherapistData($request, true);

        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->updateTherapist($validatedData, $id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Failed to update Therapist'], 400);
        }

        return response()->json($Therapist);
    }
    public function setAvailabilityTime(Request $request, string $id)
    {
        try {
            // Kiểm tra nếu request không có 'availability'
            if (!$request->has('availability')) {
                return response()->json([
                    'error' => 'Validation failed',
                    'details' => ['availability' => ['The availability field is required.']]
                ], 422);
            }
            $TherapistsService = new AdminService();
            $Therapist = $TherapistsService->setAvailabilityTime($request->all(), $id);


            if (isset($Therapist['error'])) {
                return response()->json(['error' => 'Failed to update Therapist'], 400);
            }

            return response()->json($Therapist);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'An unexpected error occurred',
                'message' => $e->getMessage(),
            ], 500);
        }
    }



    public function getAvailabilityTime($id)
    {


        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->getAvailabilityTime($id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Failed to update Therapist'], 400);
        }

        return response()->json($Therapist);
    }

    public function destroy(string $id)
    {
        $TherapistsService = new AdminService();
        $Therapist = $TherapistsService->deleteTherapist($id);

        if (isset($Therapist['error'])) {
            return response()->json(['error' => 'Failed to delete Therapist'], 400);
        }

        return response()->json(['message' => 'Therapist deleted successfully'], 200);
    }
}
