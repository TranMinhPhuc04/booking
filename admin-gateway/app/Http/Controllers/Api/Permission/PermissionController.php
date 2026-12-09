<?php

namespace App\Http\Controllers\Api\Permission;

use App\Http\Controllers\Controller;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class PermissionController extends Controller
{
    protected AdminService $adminService;

    public function __construct(AdminService $adminService)
    {
        $this->adminService = $adminService;
    }

    public function index(Request $request): JsonResponse
    {
        try {
            $data = $this->adminService->getPermissions($request);
            return response()->json($data);
        } catch (\Throwable $e) {
            Log::error('PermissionController@index error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error fetching permissions'], 500);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $payload = $request->all();
            $data = $this->adminService->createPermission($payload);
            return response()->json($data, 201);
        } catch (\Throwable $e) {
            Log::error('PermissionController@store error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error creating permission'], 500);
        }
    }

    public function show(string $id): JsonResponse
    {
        try {
            $data = $this->adminService->getPermission($id);
            return response()->json($data);
        } catch (\Throwable $e) {
            Log::error('PermissionController@show error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Permission not found'], 404);
        }
    }

    public function update(Request $request, string $id): JsonResponse
    {
        try {
            $payload = $request->all();
            $data = $this->adminService->updatePermission($id, $payload);
            return response()->json($data);
        } catch (\Throwable $e) {
            Log::error('PermissionController@update error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error updating permission'], 500);
        }
    }

    public function destroy(string $id): JsonResponse
    {
        try {
            $data = $this->adminService->deletePermission($id);
            return response()->json($data);
        } catch (\Throwable $e) {
            Log::error('PermissionController@destroy error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error deleting permission'], 500);
        }
    }

    public function syncFromTree(Request $request): JsonResponse
    {
        try {
            $payload = $request->all();
            $data = $this->adminService->syncFromTree($payload);
            return response()->json($data);
        } catch (\Throwable $e) {
            Log::error('PermissionController@syncFromTree error', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error syncing permissions from tree'], 500);
        }
    }
}


