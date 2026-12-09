<?php

namespace App\Http\Controllers\Api\Role;

use App\Http\Controllers\Controller;
use App\Http\Requests\Role\CreateRoleRequest;
use App\Http\Requests\Role\UpdateRoleRequest;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class RoleController extends Controller
{
    protected $roleService;

    public function __construct(AdminService $roleService)
    {
        $this->roleService = $roleService;
    }

    /**
     * Display a listing of roles.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $headers = $this->getHeaders($request);

            $response = $this->roleService->getRoles($request);

            if ($response['success'] ?? false) {
                return response()->json($response);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch roles',
                'error' => $response['error'] ?? 'Unknown error'
            ], 500);

        } catch (\Exception $e) {
            Log::error('RoleController@index error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching roles',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Store a newly created role.
     */
    public function store(CreateRoleRequest $request): JsonResponse
    {
        try {
            $data = $request->validated();
            $response = $this->roleService->createRole($data);

            if ($response['success'] ?? false) {
                return response()->json($response, 201);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to create role',
                'error' => $response['error'] ?? 'Unknown error'
            ], 500);

        } catch (\Exception $e) {
            Log::error('RoleController@store error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error creating role',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Display the specified role.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        try {
            $response = $this->roleService->getRole($id);

            if ($response['success'] ?? false) {
                return response()->json($response);
            }

            return response()->json([
                'success' => false,
                'message' => 'Role not found',
                'error' => $response['error'] ?? 'Unknown error'
            ], 404);

        } catch (\Exception $e) {
            Log::error('RoleController@show error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching role',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update the specified role.
     */
    public function update(UpdateRoleRequest $request, string $id): JsonResponse
    {
        try {
            $data = $request->validated();
            $response = $this->roleService->updateRole($id, $data);

            if ($response['success'] ?? false) {
                return response()->json($response);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to update role',
                'error' => $response['error'] ?? 'Unknown error'
            ], 500);

        } catch (\Exception $e) {
            Log::error('RoleController@update error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error updating role',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove the specified role from storage.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        try {
            $response = $this->roleService->deleteRole($id);
            return response()->json($response);

        } catch (\Exception $e) {
            Log::error('RoleController@destroy error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error deleting role',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Restore a soft deleted role.
     */
    public function restore(Request $request, string $id): JsonResponse
    {
        try {
            $response = $this->roleService->restoreRole($id);

            if ($response['success'] ?? false) {
                return response()->json($response);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to restore role',
                'error' => $response['error'] ?? 'Unknown error'
            ], 500);

        } catch (\Exception $e) {
            Log::error('RoleController@restore error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error restoring role',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get roles by tenant.
     */
    public function getByTenant(Request $request, string $tenantId): JsonResponse
    {
        try {
            $response = $this->roleService->getRolesByTenant($tenantId);

            if ($response['success'] ?? false) {
                return response()->json($response);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch roles by tenant',
                'error' => $response['error'] ?? 'Unknown error'
            ], 500);

        } catch (\Exception $e) {
            Log::error('RoleController@getByTenant error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching roles by tenant',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get system roles.
     */
    public function getSystemRoles(Request $request): JsonResponse
    {
        try {
            $response = $this->roleService->getSystemRoles();

            if ($response['success'] ?? false) {
                return response()->json($response);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch system roles',
                'error' => $response['error'] ?? 'Unknown error'
            ], 500);

        } catch (\Exception $e) {
            Log::error('RoleController@getSystemRoles error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching system roles',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // ROLE-PERMISSIONS
    public function getPermissions(Request $request, string $id): JsonResponse
    {
        try {
            $data = $this->roleService->getRolePermissions($id);

            // Enrich permissions with active_page at level 1 if present (support both shapes)
            if (($data['success'] ?? false)) {
                if (isset($data['data']['permissions']) && is_array($data['data']['permissions'])) {
                    $data['data']['permissions'] = $this->addActivePageAtLevel1($data['data']['permissions']);
                } elseif (isset($data['data']['data']['permissions']) && is_array($data['data']['data']['permissions'])) {
                    $data['data']['data']['permissions'] = $this->addActivePageAtLevel1($data['data']['data']['permissions']);
                }
            }

            return response()->json($data);
        } catch (\Exception $e) {
            Log::error('RoleController@getPermissions error: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Error fetching role permissions'], 500);
        }
    }

    public function syncPermissions(Request $request, string $id): JsonResponse
    {
        try {
            $payload = $request->validate([
                'permissions' => 'present|array',
            ]);
            
            // Flatten nested permissions to get permission codes
            $permissionCodes = $this->flattenNestedPermissions($payload['permissions']);
            
            $data = $this->roleService->syncRolePermissions($id, $permissionCodes, true);
            return response()->json($data);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            Log::error('RoleController@syncPermissions error: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Error syncing role permissions'], 500);
        }
    }

    /**
     * Flatten nested permissions structure to get permission codes
     */
    private function flattenNestedPermissions(array $nestedPermissions, string $prefix = ''): array
    {
        $codes = [];
        
        foreach ($nestedPermissions as $key => $value) {
            $currentPath = $prefix ? $prefix . '.' . $key : $key;

            // Handle structured payload { name, value }
            if (is_array($value) && array_key_exists('value', $value)) {
                $inner = $value['value'];
                if (is_array($inner)) {
                    // Group: recurse into its children
                    $codes = array_merge($codes, $this->flattenNestedPermissions($inner, $currentPath));
                } else {
                    // Leaf: boolean
                    if ($inner === true) {
                        $codes[] = $currentPath;
                    }
                }
                continue;
            }

            // Legacy payload where value is either array or boolean directly
            if (is_array($value)) {
                $codes = array_merge($codes, $this->flattenNestedPermissions($value, $currentPath));
            } elseif ($value === true) {
                $codes[] = $currentPath;
            }
        }
        
        return $codes;
    }

    /**
     * Get headers for admin-service requests
     */
    protected function getHeaders(Request $request): array
    {
        $headers = [];

        // Forward tenant ID
        if ($request->hasHeader('X-Tenant-ID')) {
            $headers['X-Tenant-ID'] = $request->header('X-Tenant-ID');
        }

        // Forward user ID
        if ($request->hasHeader('X-User-ID')) {
            $headers['X-User-ID'] = $request->header('X-User-ID');
        }

        // Forward user role
        if ($request->hasHeader('X-User-Role')) {
            $headers['X-User-Role'] = $request->header('X-User-Role');
        }

        // Forward authorization header
        if ($request->hasHeader('Authorization')) {
            $headers['Authorization'] = $request->header('Authorization');
        }

        return $headers;
    }

    /**
     * Add active_page at level 1: 1 if any descendant permission is true; otherwise 0
     */
    private function addActivePageAtLevel1(array $tree): array
    {
        $result = [];
        foreach ($tree as $key => $entry) {
            $result[$key] = $entry;
            if (is_array($entry) && array_key_exists('value', $entry) && is_array($entry['value'])) {
                $result[$key]['active_page'] = $this->subtreeHasTrue($entry['value']) ? 1 : 0;
            }
        }
        return $result;
    }

    /**
     * Recursively check if any leaf node under subtree has value === true
     */
    private function subtreeHasTrue(array $subtree): bool
    {
        foreach ($subtree as $k => $v) {
            if (!is_array($v) || !array_key_exists('value', $v)) {
                continue;
            }
            $val = $v['value'];
            if (is_array($val)) {
                if ($this->subtreeHasTrue($val)) {
                    return true;
                }
            } else {
                if ($val === true) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Get super admin status for logged-in user
     */
    public function getUserSuperAdminStatus(Request $request): JsonResponse
    {
        try {
            $response = $this->roleService->getUserSuperAdminStatus($request);
            return response()->json($response);
        } catch (\Exception $e) {
            Log::error('RoleController@getUserSuperAdminStatus error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching super admin status',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
