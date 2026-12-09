<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EmployeeProfile;
use App\Models\Permission2;
use App\Models\UserPermission2;
use App\Models\EmployeeLocation;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class UserPermissionController extends Controller
{
    public function index(string $userId): JsonResponse
    {
        try {
            // Bypass tenant scoping when fetching permissions by user_id
            $permissions = DB::table('user_permissions_2')
                ->where('user_id', $userId)
                ->pluck('permission_id')
                ->toArray();

            // Map user's permission IDs -> codes
            $userCodes = Permission2::query()
                ->whereIn('id', $permissions)
                ->pluck('code')
                ->filter()
                ->values()
                ->toArray();

            // Build full tree, merge with user's codes, keep deepest leaves and add active_page flags
            $allPermissionsTree = $this->buildFullPermissionTree();
            $nameMap = $this->buildPermissionNameMap();
            $merged = $this->mergePermissionsWithUser($allPermissionsTree, $userCodes, $nameMap);
            $finalTree = $this->onlyShowLeavesPerParent($merged);
            $finalTree = $this->addActivePageAtLevel1($finalTree);

            // Get tenant_id (brand_id) from user or current tenant
            $tenantId = Tenant::current()?->id 
                ?? DB::table('employee_profiles')->where('id', $userId)->value('tenant_id');

            // Query locations (id and name) from employee_location by brand_id
            $locations = [];
            if ($tenantId) {
                $locations = EmployeeLocation::where('employee_locations.therapist_id', $userId)
                    ->where('employee_locations.brand_id', $tenantId)
                    ->join('locations', 'employee_locations.location_id', '=', 'locations.id')
                    ->select('locations.id', 'locations.name')
                    ->distinct()
                    ->get()
                    ->map(function ($item) {
                        return [
                            'id' => $item->id,
                            'name' => $item->name,
                        ];
                    })
                    ->values()
                    ->toArray();
            }

            return response()->json([
                'success' => true,
                'message' => 'User permissions fetched successfully',
                'data' => [
                    'user_id' => $userId,
                    'permissions' => $finalTree,
                    'locations' => $locations,
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('UserPermissionController@index error', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch user permissions',
            ], 500);
        }
    }

    public function grant(Request $request, string $userId): JsonResponse
    {
        try {
            $data = $request->validate([
                'permission_id' => 'required|uuid|exists:permissions_2,id',
            ]);

            // Get current admin ID from header
            $grantedBy = $request->header('X-User-Id');

            // Optional tenant fetch; user_permissions_2 does not store tenant_id
            $tenantId = Tenant::current()->id
                ?? DB::table('employee_profiles')->where('id', $userId)->value('tenant_id');

            $row = [
                'user_id' => $userId,
                'permission_id' => $data['permission_id'],
                'granted_by' => $grantedBy,
                'created_at' => now(),
            ];

            // Insert ignore to avoid duplicates
            DB::table('user_permissions_2')->insertOrIgnore([$row]);

            return response()->json([
                'success' => true,
                'message' => 'Permission granted to user',
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Throwable $e) {
            Log::error('UserPermissionController@grant error', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to grant permission',
            ], 500);
        }
    }

    public function revoke(string $userId, string $permissionId): JsonResponse
    {
        try {
            DB::table('user_permissions_2')
                ->where('user_id', $userId)
                ->where('permission_id', $permissionId)
                ->delete();

            return response()->json([
                'success' => true,
                'message' => 'Permission revoked from user',
            ]);
        } catch (\Throwable $e) {
            Log::error('UserPermissionController@revoke error', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to revoke permission',
            ], 500);
        }
    }

    public function sync(Request $request, string $userId): JsonResponse
    {
        try {
            // Start transaction
            DB::beginTransaction();

            // Get current admin ID from header
            $grantedBy = $request->header('X-User-Id');

            $payload = $request->all();
            // Accept either nested permissions tree (like role) or direct permission_ids UUIDs
            $request->validate([
                'permissions' => 'sometimes|array',
                'permission_ids' => 'sometimes|array',
            ]);
            if (!isset($payload['permissions']) && !isset($payload['permission_ids'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => ['payload' => ['Either permissions tree or permission_ids is required']],
                ], 422);
            }

            // Determine desired permission IDs
            $desiredIds = collect();
            if (isset($payload['permissions']) && is_array($payload['permissions'])) {
                // Flatten nested tree to codes, then map to IDs
                $permissionCodes = $this->flattenNestedPermissions($payload['permissions']);
                if (!empty($permissionCodes)) {
                    $ids = Permission2::query()
                        ->whereIn('code', $permissionCodes)
                        ->pluck('id');
                    $desiredIds = collect($ids);
                }
            } elseif (isset($payload['permission_ids']) && is_array($payload['permission_ids'])) {
                // Direct UUIDs
                $request->validate([
                    'permission_ids.*' => 'uuid|exists:permissions_2,id',
                ]);
                $desiredIds = collect($payload['permission_ids']);
            }

            $desired = $desiredIds->unique()->values();

            $current = DB::table('user_permissions_2')
                ->where('user_id', $userId)
                ->pluck('permission_id');

            $toInsert = $desired->diff($current)->values();
            $toDelete = $current->diff($desired)->values();

            if ($toInsert->isNotEmpty()) {
                $now = now();
                $rows = $toInsert->map(function ($pid) use ($userId, $grantedBy, $now) {
                    return [
                        'user_id' => $userId,
                        'permission_id' => $pid,
                        'granted_by' => $grantedBy,
                        'created_at' => $now,
                    ];
                })->all();

                // Ensure record exists using upsert on unique (user_id, permission_id)
                $affected = DB::table('user_permissions_2')->upsert(
                    $rows,
                    ['user_id', 'permission_id'],
                    ['granted_by', 'created_at']
                );

                $postCount = DB::table('user_permissions_2')
                    ->where('user_id', $userId)
                    ->count();
            }

            if ($toDelete->isNotEmpty()) {
                $deletedCount = DB::table('user_permissions_2')
                    ->where('user_id', $userId)
                    ->whereIn('permission_id', $toDelete->all())
                    ->delete();
            }

            // Build response identical to role-permission: full tree with user's flags
            // Ensure transaction is committed
            DB::commit();
            
            // Use the desired permissions as the final result since we just synced them
            $finalPermissionIds = $desired->toArray();
            
            $userCodes = Permission2::query()
                ->whereIn('id', $finalPermissionIds)
                ->pluck('code')
                ->filter()
                ->values()
                ->toArray();

            $allPermissionsTree = $this->buildFullPermissionTree();
            $nameMap = $this->buildPermissionNameMap();
            $merged = $this->mergePermissionsWithUser($allPermissionsTree, $userCodes, $nameMap);
            $finalTree = $this->onlyShowLeavesPerParent($merged);
            $finalTree = $this->addActivePageAtLevel1($finalTree);

            return response()->json([
                'success' => true,
                'message' => 'User permissions updated successfully',
                'data' => [
                    'user_id' => $userId,
                    'permissions' => $finalTree,
                ],
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Throwable $e) {
            DB::rollback();
            
            Log::error('UserPermissionController@sync error', [
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
                'payload_keys' => array_keys($payload ?? []),
                'user_id' => $userId,
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to sync user permissions',
            ], 500);
        }
    }

    /**
     * Flatten nested permissions structure (same logic as RoleController)
     */
    private function flattenNestedPermissions(array $nestedPermissions, string $prefix = ''): array
    {
        $codes = [];
        foreach ($nestedPermissions as $key => $value) {
            $currentPath = $prefix ? $prefix . '.' . $key : $key;

            // Structured payload { name, value }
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
            Log::warning('UserPermissionController buildFullPermissionTree failed: ' . $e->getMessage());
            return [];
        }
    }

    private function buildPermissionNameMap(): array
    {
        $map = [];
        $permissions = Permission2::query()->get(['code', 'name', 'description']);
        foreach ($permissions as $p) {
            if ($p->code) {
                $map[$p->code] = ['name' => $p->name, 'description' => $p->description, 'code' => $p->code];
            }
        }
        return $map;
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
            $result[$key] = empty($children) ? [] : $this->cleanTreeStructure($children);
        }
        return $result;
    }

    private function mergePermissionsWithUser(array $allPermissions, array $userPermissionCodes, array $nameMap, string $prefix = ''): array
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
                        'code' => $permissionInfo['code'] ?? $currentPath,
                        'value' => $this->mergePermissionsWithUser($value, $userPermissionCodes, $nameMap, $currentPath)
                    ];
                } else {
                    $hasPermission = in_array($currentPath, $userPermissionCodes);
                    $permissionInfo = $nameMap[$currentPath] ?? null;
                    $result[$key] = [
                        'name' => $permissionInfo['name'] ?? $this->humanizeKey($key),
                        'description' => $permissionInfo['description'] ?? null,
                        'code' => $permissionInfo['code'] ?? $currentPath,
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
                'description' => $entry['description'] ?? null,
                'code' => $entry['code'] ?? null,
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
                        'code' => $v['code'] ?? null,
                        'value' => $child,
                    ];
                }
            } else {
                $result[$k] = [
                    'name' => $v['name'] ?? $this->humanizeKey($k),
                    'description' => $v['description'] ?? null,
                    'code' => $v['code'] ?? null,
                    'value' => $v['value'],
                ];
            }
        }
        return $result;
    }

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
}