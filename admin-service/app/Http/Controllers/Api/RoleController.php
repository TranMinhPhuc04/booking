<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Role\CreateRoleRequest;
use App\Http\Requests\Role\UpdateRoleRequest;
use App\Models\Role2;
use App\Models\Permission2;
use App\Models\Admin;
use App\Models\EmployeeProfile;
use Eds\EdsPackage\Services\RoleService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Illuminate\Http\JsonResponse as HttpJsonResponse;

class RoleController extends Controller
{
    /**
     * Display a listing of roles.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $search = $request->input('search');
            $status = $request->input('status');
            $isSystem = $request->input('is_system');
            $tenantId = $request->header('X-Tenant-ID');
            $perPage = $request->input('per_page', 15); // Default 15 items per page
            $page = $request->input('page', 1); // Default page 1

            $query = Role2::query();

            // Filter by tenant_id if provided
            if ($tenantId) {
                $query->where('tenant_id', $tenantId);
            }

            // Search by name or code
            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('code', 'like', "%{$search}%");
                });
            }

            // Filter by status
            if ($status) {
                $query->where('status', $status);
            }

            // Filter by is_system
            if ($isSystem !== null) {
                $query->where('is_system', filter_var($isSystem, FILTER_VALIDATE_BOOLEAN));
            }

            // Apply pagination
            $roles = $query->orderBy('created_at', 'desc')
                          ->paginate($perPage, ['*'], 'page', $page);

            // Get all user_ids from tenant_user table for this tenant
            $allUserIds = [];
            $adminIds = [];
            $employeeIds = [];
            
            if ($tenantId) {
                $allUserIds = \Illuminate\Support\Facades\DB::table('tenant_user')
                    ->where('tenant_id', $tenantId)
                    ->pluck('user_id')
                    ->toArray();
                
                // Get admin IDs
                $adminIds = Admin::withoutGlobalScope('tenant')
                    ->whereIn('id', $allUserIds)
                    ->pluck('id')
                    ->toArray();
                
                // Get employee IDs (exclude admin IDs)
                $employeeIds = array_diff($allUserIds, $adminIds);
            }
            
            // Add user count for each role
            $rolesWithUserCount = $roles->getCollection()->map(function ($role) use ($tenantId, $adminIds, $employeeIds, $status) {
                $userCount = 0;
                
                if ($tenantId) {
                    // If role is "bod", count ACTIVE admins from tenant_user
                    if ($role->code === 'bod' || strtolower($role->name) === 'bod') {
                        if (!empty($adminIds)) {
                            $userCount = Admin::withoutGlobalScope('tenant')
                                ->whereIn('id', $adminIds)
                                ->where(function ($query) use ($status) {
                                    if ($status) {
                                        $query->whereRaw('UPPER(status) = ?', [strtoupper($status)]);
                                    } else {
                                        $query->whereRaw('UPPER(status) = ?', ['ACTIVE']);
                                    }
                                })
                                ->count();
                        }
                    } else {
                        // For other roles, count employees with matching new_role_id and status
                        if (!empty($employeeIds)) {
                            $userCount = EmployeeProfile::withoutGlobalScope('tenant')
                                ->whereIn('id', $employeeIds)
                                ->where('new_role_id', $role->id)
                                ->where(function ($query) use ($status) {
                                    if ($status) {
                                        $query->whereRaw('UPPER(status) = ?', [strtoupper($status)]);
                                    } else {
                                        $query->whereRaw('UPPER(status) = ?', ['ACTIVE']);
                                    }
                                })
                                ->count();
                        }
                    }
                }
                
                $role->user_count = $userCount;
                return $role;
            });

            // Update the paginated collection with user counts
            $roles->setCollection($rolesWithUserCount);

            return response()->json([
                'success' => true,
                'message' => 'Roles retrieved successfully',
                'data' => $roles->items(),
                'pagination' => [
                    'current_page' => $roles->currentPage(),
                    'per_page' => $roles->perPage(),
                    'total' => $roles->total(),
                    'last_page' => $roles->lastPage(),
                    'from' => $roles->firstItem(),
                    'to' => $roles->lastItem(),
                    'has_more_pages' => $roles->hasMorePages(),
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching roles: ' . $e->getMessage());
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
            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tenant identification required',
                    'errors' => ['tenant_id' => 'X-Tenant-ID header is missing']
                ], 400);
            }

            $data = $request->validated();
            $data['id'] = Str::uuid();
            $data['tenant_id'] = $tenantId;

            // Auto-generate optional fields if not provided
            // code: slug from name, ensure unique
            if (empty($data['code'])) {
                $base = Str::slug($data['name'] ?? '', '_');
                $code = $base !== '' ? $base : (string) Str::uuid();
                $suffix = 1;
                
                // Keep checking and incrementing suffix until we find a unique code within tenant
                while (Role2::where('code', $code)->where('tenant_id', $tenantId)->exists()) {
                    $code = $base . '_' . $suffix++;
                }
                
                $data['code'] = $code;
            } else {
                // If code is provided, double-check uniqueness within tenant (additional safety)
                if (Role2::where('code', $data['code'])->where('tenant_id', $tenantId)->exists()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Mã role đã tồn tại',
                        'errors' => ['code' => ['Mã role đã tồn tại']]
                    ], 422);
                }
            }
            // description default
            if (! array_key_exists('description', $data)) {
                $data['description'] = null;
            }
            // status default
            if (empty($data['status'])) {
                $data['status'] = 'ACTIVE';
            }
            // is_system default
            if (! array_key_exists('is_system', $data)) {
                $data['is_system'] = false;
            }

            $role = Role2::create($data);

            Log::info('Role created successfully', ['role_id' => $role->id]);

            return response()->json([
                'success' => true,
                'message' => 'Role created successfully',
                'data' => $role
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Illuminate\Database\QueryException $e) {
            // Handle unique constraint violation
            if ($e->getCode() == 23000 && str_contains($e->getMessage(), 'Duplicate entry')) {
                Log::warning('Role code already exists', ['code' => $data['code'] ?? 'auto-generated']);
                return response()->json([
                    'success' => false,
                    'message' => 'Mã role đã tồn tại',
                    'error' => 'Mã role đã tồn tại trong hệ thống'
                ], 422);
            }
            
            Log::error('Database error creating role: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Lỗi cơ sở dữ liệu khi tạo role',
                'error' => $e->getMessage()
            ], 500);
        } catch (\Exception $e) {
            Log::error('Error creating role: ' . $e->getMessage());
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
            $tenantId = $request->header('X-Tenant-ID');
            
            // Query with tenant_id filter
            $query = Role2::where('id', $id);
            if ($tenantId) {
                $query->where('tenant_id', $tenantId);
            }
            
            $role = $query->firstOrFail();

            // Add user count for the role
            $userCount = 0;
            if ($tenantId) {
                $userCount = \App\Models\EmployeeProfile::where('new_role_id', $role->id)
                    ->where('tenant_id', $tenantId)
                    // ->where('status', 'ACTIVE')
                    // ->whereHas('tenants', function ($query) use ($tenantId) {
                    //     $query->where('tenant_id', $tenantId);
                    // })
                    ->count();
            }
            
            $role->user_count = $userCount;

            return response()->json([
                'success' => true,
                'message' => 'Role retrieved successfully',
                'data' => $role
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Role not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Error fetching role: ' . $e->getMessage());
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
            $tenantId = $request->header('X-Tenant-ID');
            
            // Query with tenant_id filter
            $query = Role2::where('id', $id);
            if ($tenantId) {
                $query->where('tenant_id', $tenantId);
            }
            
            $role = $query->firstOrFail();
            $data = $request->validated();

            // Prevent updating system roles
            if ($role->is_system && !$request->input('is_system', false)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot modify system role'
                ], 403);
            }

            // Handle code generation and uniqueness within tenant
            if (isset($data['code']) && $data['code'] !== $role->code) {
                // If code is provided, check uniqueness within tenant
                $uniquenessQuery = Role2::where('code', $data['code'])->where('id', '!=', $id);
                if ($tenantId) {
                    $uniquenessQuery->where('tenant_id', $tenantId);
                }
                if ($uniquenessQuery->exists()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Mã role đã tồn tại',
                        'errors' => ['code' => ['Mã role đã tồn tại']]
                    ], 422);
                }
            } elseif (!isset($data['code'])) {
                // If code is not provided in payload, generate code from name
                $nameToUse = $data['name'] ?? $role->name;
                $base = Str::slug($nameToUse, '_');
                $code = $base !== '' ? $base : (string) Str::uuid();
                
                // Check if code already exists within tenant
                $uniquenessQuery = Role2::where('code', $code)->where('id', '!=', $id);
                if ($tenantId) {
                    $uniquenessQuery->where('tenant_id', $tenantId);
                }
                if ($uniquenessQuery->exists()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Mã role đã tồn tại',
                        'errors' => ['code' => ['Mã role đã tồn tại']]
                    ], 422);
                }
                
                $data['code'] = $code;
            }

            $role->update($data);

            Log::info('Role updated successfully', ['role_id' => $role->id]);

            return response()->json([
                'success' => true,
                'message' => 'Role updated successfully',
                'data' => $role
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Role not found'
            ], 404);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Illuminate\Database\QueryException $e) {
            // Handle unique constraint violation
            if ($e->getCode() == 23000 && str_contains($e->getMessage(), 'Duplicate entry')) {
                Log::warning('Role code already exists during update', ['code' => $data['code'] ?? 'unknown']);
                return response()->json([
                    'success' => false,
                    'message' => 'Mã role đã tồn tại',
                    'error' => 'Mã role đã tồn tại trong hệ thống'
                ], 422);
            }
            
            Log::error('Database error updating role: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Lỗi cơ sở dữ liệu khi cập nhật role',
                'error' => $e->getMessage()
            ], 500);
        } catch (\Exception $e) {
            Log::error('Error updating role: ' . $e->getMessage());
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
            $tenantId = $request->header('X-Tenant-ID');
            
            // Query with tenant_id filter
            $query = Role2::where('id', $id);
            if ($tenantId) {
                $query->where('tenant_id', $tenantId);
            }
            
            $role = $query->firstOrFail();

            // Prevent deleting system roles
            if ($role->is_system) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete system role'
                ], 403);
            }

            // Check if role has employees
            if ($role->employees()->count() > 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete role that has employees assigned'
                ], 403);
            }

            $role->delete();

            Log::info('Role deleted successfully', ['role_id' => $role->id]);

            return response()->json([
                'success' => true,
                'message' => 'Role deleted successfully'
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Role not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Error deleting role: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error deleting role',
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
            $tenantId = $request->header('X-Tenant-ID');
            
            $query = Role2::where('is_system', true);
            if ($tenantId) {
                $query->where('tenant_id', $tenantId);
            }
            
            $roles = $query->orderBy('name')->get();

            // Add user count for each role
            $rolesWithUserCount = $roles->map(function ($role) use ($tenantId) {
                $userCount = 0;
                
                if ($tenantId) {
                    $userCount = \App\Models\EmployeeProfile::where('new_role_id', $role->id)
                        ->where('tenant_id', $tenantId)
                        // ->where('status', 'ACTIVE')
                        // ->whereHas('tenants', function ($query) use ($tenantId) {
                        //     $query->where('tenant_id', $tenantId);
                        // })
                        ->count();
                }
                
                $role->user_count = $userCount;
                return $role;
            });

            return response()->json([
                'success' => true,
                'message' => 'System roles retrieved successfully',
                'data' => $rolesWithUserCount
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching system roles: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching system roles',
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
            $tenantId = $request->header('X-Tenant-ID');
            
            $query = Role2::withTrashed()->where('id', $id);
            if ($tenantId) {
                $query->where('tenant_id', $tenantId);
            }
            
            $role = $query->firstOrFail();
            $role->restore();

            Log::info('Role restored successfully', ['role_id' => $role->id]);

            return response()->json([
                'success' => true,
                'message' => 'Role restored successfully',
                'data' => $role
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Role not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Error restoring role: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error restoring role',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Attach permissions to a role (replace all or additive based on input)
     */
    public function syncPermissions(Request $request, string $id): HttpJsonResponse
    {
        try {
            $tenantId = $request->header('X-Tenant-ID');
            
            // Query with tenant_id filter
            $query = Role2::where('id', $id);
            if ($tenantId) {
                $query->where('tenant_id', $tenantId);
            }
            
            $role = $query->firstOrFail();

            $data = $request->validate([
                'permissions' => 'present|array',
            ]);

            // Flatten nested permissions to get permission codes
            // Supports both legacy boolean tree and structured { name, value }
            $permissionCodes = $this->flattenNestedPermissions($data['permissions']);

            // Find permission IDs by codes
            $permissionIds = Permission2::whereIn('code', $permissionCodes)
                ->pluck('id')
                ->toArray();

            // Sync permissions (replace all existing permissions)
            $role->permissions()->sync($permissionIds);

            // Update the role's updated_at timestamp to reflect permission changes
            $role->touch();

            // Rebuild response using the same format as getPermissions (full tree with names and deepest leaves)
            $roleCodes = $role->fresh('permissions')->permissions->pluck('code')->toArray();
            $allPermissionsTree = $this->buildFullPermissionTree();
            $nameMap = $this->buildPermissionNameMap();
            $merged = $this->mergePermissionsWithRole($allPermissionsTree, $roleCodes, $nameMap);
            $finalTree = $this->onlyShowLeavesPerParent($merged);
            $finalTree = $this->addActivePageAtLevel1($finalTree);

            // Refresh role to get the updated timestamp
            $role->refresh();

            return response()->json([
                'success' => true,
                'message' => 'Role permissions updated successfully',
                'data'    => [
                    'role_id' => $id,
                    'updated_at' => $role->updated_at,
                    'permissions' => $finalTree,
                ],
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors'  => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error syncing role permissions: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error syncing role permissions',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get permissions of a role (full tree with names; deepest leaves only per parent)
     */
    public function getPermissions(Request $request, string $id): HttpJsonResponse
    {
        try {
            $tenantId = $request->header('X-Tenant-ID');
            
            // Query with tenant_id filter
            $query = Role2::with('permissions')->where('id', $id);
            if ($tenantId) {
                $query->where('tenant_id', $tenantId);
            }
            
            $role = $query->firstOrFail();
            $roleCodes = $role->permissions->pluck('code')->toArray();

            // Build full tree from Permission2, merge booleans, keep deepest leaves
            $allPermissionsTree = $this->buildFullPermissionTree();
            $nameMap = $this->buildPermissionNameMap();
            $merged = $this->mergePermissionsWithRole($allPermissionsTree, $roleCodes, $nameMap);
            $finalTree = $this->onlyShowLeavesPerParent($merged);
            $finalTree = $this->addActivePageAtLevel1($finalTree);

            return response()->json([
                'success' => true,
                'message' => 'Role permissions fetched successfully',
                'data'    => [
                    'role_id' => $id,
                    'permissions' => $finalTree,
                ],
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Role not found',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Error fetching role permissions: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching role permissions',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Build nested permissions structure from flat permission codes
     */
    private function buildNestedPermissions(array $permissionCodes): array
    {
        $nested = [];
        
        foreach ($permissionCodes as $code) {
            $parts = explode('.', $code);
            $current = &$nested;
            
            // Navigate/create nested structure
            for ($i = 0; $i < count($parts) - 1; $i++) {
                if (!isset($current[$parts[$i]])) {
                    $current[$parts[$i]] = [];
                }
                $current = &$current[$parts[$i]];
            }
            
            // Set the final value
            $current[$parts[count($parts) - 1]] = true;
        }
        
        return $nested;
    }

    /**
     * Flatten nested permissions structure to get permission codes
     */
    private function flattenNestedPermissions(array $nestedPermissions, string $prefix = ''): array
    {
        $codes = [];
        
        foreach ($nestedPermissions as $key => $value) {
            $currentPath = $prefix ? $prefix . '.' . $key : $key;

            // New structured payload with { name, value }
            if (is_array($value) && array_key_exists('value', $value)) {
                $inner = $value['value'];
                if (is_array($inner)) {
                    $codes = array_merge($codes, $this->flattenNestedPermissions($inner, $currentPath));
                } else {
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

    private function buildPermissionNameMap(): array
    {
        $map = [];
        try {
            $rows = Permission2::query()->get();
            foreach ($rows as $row) {
                $code = $row->code ?? null;
                $name = $row->display_name ?? ($row->name ?? null);
                if ($code) {
                    $map[$code] = [
                        'name' => $name ?: $code,
                        'description' => $row->description ?? null
                    ];
                }
            }
        } catch (\Throwable $e) {
            Log::warning('buildPermissionNameMap failed: ' . $e->getMessage());
        }
        return $map;
    }

    private function humanizeKey(string $key): string
    {
        return ucfirst(str_replace(['_', '-'], ' ', $key));
    }

    private function buildFullPermissionTree(): array
    {
        try {
            $permissions = Permission2::active()
                ->orderBy('level')
                ->orderBy('code')
                ->get();

            $tree = [];
            foreach ($permissions as $permission) {
                $code = $permission->code;
                if ($code) {
                    $pathParts = explode('.', $code);
                    $this->buildTreePath($tree, $pathParts, $permission->name);
                }
            }

            return $this->cleanTreeStructure($tree);
        } catch (\Throwable $e) {
            Log::warning('buildFullPermissionTree failed: ' . $e->getMessage());
            return [];
        }
    }

    private function buildTreePath(array &$tree, array $pathParts, string $name): void
    {
        $current = &$tree;
        foreach ($pathParts as $part) {
            if (!isset($current[$part])) {
                $current[$part] = [];
            }
            $current = &$current[$part];
        }
        $current['_is_leaf'] = true;
        $current['_name'] = $name;
    }

    private function cleanTreeStructure(array $tree): array
    {
        $result = [];
        foreach ($tree as $key => $value) {
            if (!is_array($value)) {
                $result[$key] = $value;
                continue;
            }
            $children = $value;
            unset($children['_is_leaf'], $children['_name']);
            if (empty($children)) {
                $result[$key] = [];
            } else {
                $result[$key] = $this->cleanTreeStructure($children);
            }
        }
        return $result;
    }

    private function mergePermissionsWithRole(array $allPermissions, array $rolePermissions, array $nameMap, string $prefix = ''): array
    {
        $result = [];
        foreach ($allPermissions as $key => $value) {
            $currentPath = $prefix ? ($prefix . '.' . $key) : $key;
            if (is_array($value)) {
                if (!empty($value)) {
                    $permissionInfo = $nameMap[$currentPath] ?? null;
                    $result[$key] = [
                        'name' => $permissionInfo['name'] ?? $this->humanizeKey($key),
                        'description' => $permissionInfo['description'] ?? null,
                        'value' => $this->mergePermissionsWithRole($value, $rolePermissions, $nameMap, $currentPath)
                    ];
                } else {
                    $hasPermission = in_array($currentPath, $rolePermissions);
                    $permissionInfo = $nameMap[$currentPath] ?? null;
                    $result[$key] = [
                        'name' => $permissionInfo['name'] ?? $this->humanizeKey($key),
                        'description' => $permissionInfo['description'] ?? null,
                        'value' => $hasPermission
                    ];
                }
            }
        }
        return $result;
    }

    private function onlyShowLeavesPerParent(array $node): array
    {
        $result = [];
        foreach ($node as $key => $entry) {
            if (!is_array($entry) || !isset($entry['name'])) {
                $result[$key] = $entry;
                continue;
            }
            $name = $entry['name'];
            $value = $entry['value'] ?? null;
            if (!is_array($value)) {
                $result[$key] = $entry;
                continue;
            }
            $leavesGrouped = $this->collectLeavesGrouped($value);
            $result[$key] = [
                'name' => $name,
                'value' => $leavesGrouped,
            ];
        }
        return $result;
    }

    private function collectLeavesGrouped(array $subtree): array
    {
        $result = [];
        foreach ($subtree as $k => $v) {
            if (!is_array($v) || !array_key_exists('value', $v)) {
                continue;
            }
            if (is_array($v['value'])) {
                $child = $this->collectLeavesGrouped($v['value']);
                if (!empty($child)) {
                    $result[$k] = [
                        'name' => $v['name'] ?? $this->humanizeKey($k),
                        'description' => $v['description'] ?? null,
                        'value' => $child,
                    ];
                }
            } else {
                $result[$k] = [
                    'name' => $v['name'] ?? $this->humanizeKey($k),
                    'description' => $v['description'] ?? null,
                    'value' => $v['value'],
                ];
            }
        }
        return $result;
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
     * Get is_super_admin status for the current logged-in user
     * 
     * @param Request $request
     * @return JsonResponse
     */
    public function getUserSuperAdminStatus(Request $request): JsonResponse
    {
        try {
            $userId = $request->header('X-User-Id');
            $tenantId = $request->header('X-Tenant-ID');

            if (!$userId) {
                return response()->json([
                    'success' => false,
                    'message' => 'User identification required',
                    'errors' => ['user_id' => 'X-User-Id header is missing']
                ], 400);
            }

            if (!$tenantId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tenant identification required',
                    'errors' => ['tenant_id' => 'X-Tenant-ID header is missing']
                ], 400);
            }

            $isSuperAdmin = false;
            $userType = null;
            $roleName = null;
            $roleCode = null;

            // Check if it's an Admin
            $admin = Admin::where('id', $userId)
                ->where('tenant_id', $tenantId)
                ->where('status', 'ACTIVE')
                ->first();

            if ($admin) {
                $userType = 'admin';
                
                // For Admin, use BOD role
                $roleName = 'BOD';
                $roleCode = 'bod';
                
                // For Admin, check owner role for is_super_admin
                $ownerRole = Role2::where('code', 'owner')
                    ->where('tenant_id', $tenantId)
                    ->first();
                
                if ($ownerRole) {
                    $isSuperAdmin = (bool) $ownerRole->is_super_admin;
                }
            } else {
                // Check if it's an Employee
                $employee = EmployeeProfile::where('id', $userId)
                    ->where('tenant_id', $tenantId)
                    ->first();

                if ($employee && $employee->new_role_id) {
                    $userType = 'employee';
                    $role = Role2::where('id', $employee->new_role_id)
                        ->where('tenant_id', $tenantId)
                        ->first();
                    
                    if ($role) {
                        $isSuperAdmin = (bool) $role->is_super_admin;
                        $roleName = $role->name;
                        $roleCode = $role->code;
                    }
                }
            }

            if (!$userId) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not found'
                ], 404);
            }

            return response()->json([
                'success' => true,
                'message' => 'Super admin status retrieved successfully',
                'data' => [
                    'user_id' => $userId,
                    'user_type' => $userType,
                    'role_name' => $roleName,
                    'role_code' => $roleCode,
                    'is_super_admin' => $isSuperAdmin
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching super admin status: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching super admin status',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
