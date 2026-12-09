<?php

namespace App\Http\Controllers\Api\Permission;

use App\Http\Controllers\Controller;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class UserPermissionController extends Controller
{
    protected AdminService $adminService;

    public function __construct(AdminService $adminService)
    {
        $this->adminService = $adminService;
    }

    public function index(string $userId): JsonResponse
    {
        try {
            $data = $this->adminService->getUserPermissions($userId);
            return response()->json($data);
        } catch (\Throwable $e) {
            Log::error('Gateway UserPermissionController@index error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error fetching user permissions'], 500);
        }
    }

    public function grant(Request $request, string $userId): JsonResponse
    {
        try {
            $payload = $request->validate([
                'permission_id' => 'required|string',
            ]);
            $data = $this->adminService->grantUserPermission($userId, $payload);
            return response()->json($data, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Throwable $e) {
            Log::error('Gateway UserPermissionController@grant error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error granting permission'], 500);
        }
    }

    public function revoke(string $userId, string $permissionId): JsonResponse
    {
        try {
            $data = $this->adminService->revokeUserPermission($userId, $permissionId);
            return response()->json($data);
        } catch (\Throwable $e) {
            Log::error('Gateway UserPermissionController@revoke error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error revoking permission'], 500);
        }
    }

    public function sync(Request $request, string $userId): JsonResponse
    {
        try {
            // Accept either nested permissions tree or direct permission_ids
            $payload = $request->all();
            $data = $this->adminService->syncUserPermissions($userId, $payload);
            return response()->json($data);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Throwable $e) {
            Log::error('Gateway UserPermissionController@sync error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error syncing permissions'], 500);
        }
    }
}


