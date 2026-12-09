<?php

namespace App\Http\Controllers\Api;

use Eds\EdsPackage\Http\Controllers\BaseController;
use Eds\EdsPackage\Services\AdminService;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class UserRoleController extends BaseController
{
    /**
     * Get all users and roles with status filter
     * 
     * @param Request $request
     * @return JsonResponse
     */
    public function getAllUsersAndRoles(Request $request): JsonResponse
    {
        try {
            // Debug tenant context
            $headerTenantId = $request->header('X-Tenant-ID') ?? $request->header('X-Tenant-Id');
            $currentTenant = Tenant::current();
            $jwtUser = $request->attributes->get('jwt_user');
            
            // Load user tenants if available
            $userTenants = [];
            if ($jwtUser) {
                // Load tenants relationship if not already loaded
                if (!$jwtUser->relationLoaded('tenants')) {
                    $jwtUser->load('tenants');
                }
                $userTenants = $jwtUser->tenants->pluck('id')->toArray();
                
                // Fallback: nếu không có tenants trong pivot, dùng tenant_id trực tiếp
                if (empty($userTenants) && isset($jwtUser->tenant_id)) {
                    $userTenants = [$jwtUser->tenant_id];
                }
            }
            
            Log::debug('UserRoleController::getAllUsersAndRoles - Tenant Context', [
                'header_x_tenant_id' => $headerTenantId,
                'current_tenant_id' => $currentTenant?->id,
                'jwt_user_tenant_id' => $jwtUser?->tenant_id,
                'user_tenants_from_relationship' => $userTenants,
                'user_tenants_count' => count($userTenants),
            ]);

            // Đảm bảo header X-Tenant-ID được set đúng trước khi gọi service
            if ($currentTenant && !$request->hasHeader('X-Tenant-ID') && !$request->hasHeader('X-Tenant-Id')) {
                $request->headers->set('X-Tenant-ID', (string) $currentTenant->id);
            }

            $adminService = new AdminService();
            $result = $adminService->getAllUsersAndRoles($request);
            
            // Check if result has error structure
            if (isset($result['success']) && !$result['success']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $result['message'],
                    'error' => $result['error'] ?? null
                ], 500);
            }
            
            // Log result để kiểm tra xem có bao nhiêu tenants được trả về
            if (isset($result['data']) && is_array($result['data'])) {
                $tenantIdsInResult = collect($result['data'])->pluck('tenant_id')->unique()->values()->toArray();
                Log::debug('UserRoleController::getAllUsersAndRoles - Result', [
                    'total_users' => count($result['data'] ?? []),
                    'unique_tenant_ids_in_result' => $tenantIdsInResult,
                    'tenant_ids_count' => count($tenantIdsInResult),
                ]);
            }
            
            // Return the result directly
            return response()->json($result, 200);
        } catch (\Exception $e) {
            Log::error('UserRoleController::getAllUsersAndRoles - Error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve users and roles',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get users and roles statistics
     * 
     * @param Request $request
     * @return JsonResponse
     */
    public function getUsersAndRolesStats(Request $request): JsonResponse
    {
        try {
            $adminService = new AdminService();
            $result = $adminService->getUsersAndRolesStats($request);
            
            // Check if result has error structure
            if (isset($result['success']) && !$result['success']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $result['message'],
                    'error' => $result['error'] ?? null
                ], 500);
            }
            
            // Return the result directly
            return response()->json($result, 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve statistics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Forward: Update a user's role and sync permissions
     */
    public function updateUserRole(Request $request, string $userId): JsonResponse
    {
        try {
            $payload = $request->validate([
                'role_id' => 'required|string',
            ]);

            $adminService = new AdminService();
            $result = $adminService->updateUserRole($userId, $payload['role_id']);

            return response()->json($result, 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update user role',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
