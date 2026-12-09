<?php

namespace App\Http\Controllers\Api\User;

use App\Http\Controllers\Controller;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class UserManagementController extends Controller
{
    protected AdminService $adminService;

    public function __construct(AdminService $adminService)
    {
        $this->adminService = $adminService;
    }

    /**
     * Apply locations to a user
     * Forward request to admin-service via AdminService
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function applyLocations(Request $request): JsonResponse
    {
        try {
            $response = $this->adminService->applyUserLocations($request);
            
            // Check if response has error
            if (isset($response['error']) || (isset($response['success']) && $response['success'] === false)) {
                $statusCode = $response['status_code'] ?? 500;
                return response()->json($response, $statusCode);
            }

            // Success response
            return response()->json($response, 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Gateway UserManagementController@applyLocations error', [
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to apply locations',
            ], 500);
        }
    }
}

