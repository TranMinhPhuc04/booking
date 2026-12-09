<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Permission2;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PermissionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $search = $request->input('search');
            $type = $request->input('type');
            $isActive = $request->input('is_active');
            $parentId = $request->input('parent_id');

            $query = Permission2::query();

            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%");
                });
            }

            if ($type) {
                $query->where('type', $type);
            }

            if (!is_null($isActive)) {
                $query->where('is_active', filter_var($isActive, FILTER_VALIDATE_BOOLEAN));
            }

            if ($parentId) {
                $query->where('parent_id', $parentId);
            }

            // lấy all thay vì paginate để build tree
            $permissions = $query->orderBy('name')->get();

            $tree = $this->buildTree($permissions);

            return response()->json([
                'success' => true,
                'message' => 'Permissions retrieved successfully',
                'data'    => $tree,
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching permissions: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching permissions',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Build tree từ flat list
     */
    private function buildTree($permissions, $parentId = null)
    {
        $branch = [];

        foreach ($permissions as $perm) {
            if ($perm->parent_id === $parentId) {
                $children = $this->buildTree($permissions, $perm->id);
                $branch[] = [
                    'id'         => $perm->id,
                    'parent_id'  => $perm->parent_id,
                    'name'       => $perm->name,
                    'code'       => $perm->code,
                    'type'       => $perm->type,
                    'is_active'  => $perm->is_active,
                    'can_view'   => (bool) $perm->can_view,
                    'can_create' => (bool) $perm->can_create,
                    'can_edit'   => (bool) $perm->can_edit,
                    'can_delete' => (bool) $perm->can_delete,
                    'can_manage' => (bool) $perm->can_manage,
                    'children'   => $children
                ];
            }
        }

        return $branch;
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $data = $request->validate([
                'parent_id'    => 'nullable|uuid|exists:permissions_2,id',
                'name'         => 'required|string|max:150',
                'code'         => 'required|string|max:100|unique:permissions_2,code',
                'type'         => 'nullable|in:category,feature,action',
                'level'        => 'nullable|integer|min:1',
                'description'  => 'nullable|string',
                'is_active'    => 'nullable|boolean',
                'can_view'     => 'nullable|boolean',
                'can_create'   => 'nullable|boolean',
                'can_edit'     => 'nullable|boolean',
                'can_delete'   => 'nullable|boolean',
                'can_manage'   => 'nullable|boolean',
            ]);

            $data['id'] = (string) Str::uuid();

            $permission = Permission2::create($data);

            return response()->json([
                'success' => true,
                'message' => 'Permission created successfully',
                'data'    => $permission,
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors'  => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error creating permission: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error creating permission',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    public function show(string $id): JsonResponse
    {
        try {
            $permission = Permission2::findOrFail($id);
            return response()->json([
                'success' => true,
                'message' => 'Permission retrieved successfully',
                'data'    => $permission,
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Permission not found',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Error fetching permission: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching permission',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    public function update(Request $request, string $id): JsonResponse
    {
        try {
            $permission = Permission2::findOrFail($id);

            $data = $request->validate([
                'parent_id'    => 'nullable|uuid|exists:permissions_2,id',
                'name'         => 'sometimes|required|string|max:150',
                'code'         => 'sometimes|required|string|max:100|unique:permissions_2,code,' . $id . ',id',
                'type'         => 'nullable|in:category,feature,action',
                'level'        => 'nullable|integer|min:1',
                'description'  => 'nullable|string',
                'is_active'    => 'nullable|boolean',
                'can_view'     => 'nullable|boolean',
                'can_create'   => 'nullable|boolean',
                'can_edit'     => 'nullable|boolean',
                'can_delete'   => 'nullable|boolean',
                'can_manage'   => 'nullable|boolean',
            ]);

            $permission->update($data);

            return response()->json([
                'success' => true,
                'message' => 'Permission updated successfully',
                'data'    => $permission,
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Permission not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors'  => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error updating permission: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error updating permission',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    public function destroy(string $id): JsonResponse
    {
        try {
            $permission = Permission2::findOrFail($id);


            // Prevent deleting a node that still has children
            if ($permission->children()->count() > 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete permission with children',
                ], 409);
            }

            $permission->delete();

            return response()->json([
                'success' => true,
                'message' => 'Permission deleted successfully',
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Permission not found',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Error deleting permission: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error deleting permission',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Update permissions bulk từ payload GET data
     */
    public function updateBulk(Request $request): JsonResponse
    {
        try {
            $data = $request->validate([
                'permissions' => 'required|array',
                'permissions.*.id' => 'required|uuid|exists:permissions_2,id',
                'permissions.*.parent_id' => 'nullable|uuid|exists:permissions_2,id',
                'permissions.*.name' => 'sometimes|required|string|max:150',
                'permissions.*.code' => 'sometimes|required|string|max:100',
                'permissions.*.type' => 'nullable|in:category,feature,action',
                'permissions.*.level' => 'nullable|integer|min:1',
                'permissions.*.description' => 'nullable|string',
                'permissions.*.is_active' => 'nullable|boolean',
                'permissions.*.can_view' => 'nullable|boolean',
                'permissions.*.can_create' => 'nullable|boolean',
                'permissions.*.can_edit' => 'nullable|boolean',
                'permissions.*.can_delete' => 'nullable|boolean',
                'permissions.*.can_manage' => 'nullable|boolean',
            ]);

            $updatedPermissions = [];
            $errors = [];

            foreach ($data['permissions'] as $permissionData) {
                try {
                    $permission = Permission2::findOrFail($permissionData['id']);
                    
                    // Remove id from update data
                    unset($permissionData['id']);
                    
                    // Validate code uniqueness for each permission
                    if (isset($permissionData['code'])) {
                        $existingPermission = Permission2::where('code', $permissionData['code'])
                            ->where('id', '!=', $permission->id)
                            ->first();
                        
                        if ($existingPermission) {
                            $errors[] = "Code '{$permissionData['code']}' already exists for another permission";
                            continue;
                        }
                    }

                    $permission->update($permissionData);
                    $updatedPermissions[] = $permission;
                    
                } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
                    $errors[] = "Permission with ID {$permissionData['id']} not found";
                } catch (\Exception $e) {
                    $errors[] = "Error updating permission {$permissionData['id']}: " . $e->getMessage();
                }
            }

            if (!empty($errors)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Some permissions failed to update',
                    'errors' => $errors,
                    'updated_count' => count($updatedPermissions),
                    'total_count' => count($data['permissions'])
                ], 422);
            }

            return response()->json([
                'success' => true,
                'message' => 'All permissions updated successfully',
                'data' => $updatedPermissions,
                'updated_count' => count($updatedPermissions)
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error bulk updating permissions: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error bulk updating permissions',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Update permissions từ tree structure (như data từ GET)
     */
    public function updateFromTree(Request $request): JsonResponse
    {
        try {
            $data = $request->validate([
                'data' => 'required|array',
            ]);

            $updatedPermissions = [];
            $errors = [];

            // Recursive function để update từ tree structure
            $this->updatePermissionsRecursive($data['data'], $updatedPermissions, $errors);

            if (!empty($errors)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Some permissions failed to update',
                    'errors' => $errors,
                    'updated_count' => count($updatedPermissions),
                ], 422);
            }

            return response()->json([
                'success' => true,
                'message' => 'All permissions updated successfully from tree structure',
                'data' => $updatedPermissions,
                'updated_count' => count($updatedPermissions)
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error updating permissions from tree: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error updating permissions from tree',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Recursive function để update permissions từ tree structure
     */
    private function updatePermissionsRecursive($permissions, &$updatedPermissions, &$errors)
    {
        foreach ($permissions as $permissionData) {
            try {
                if (!isset($permissionData['id'])) {
                    $errors[] = "Permission missing ID";
                    continue;
                }

                $permission = Permission2::findOrFail($permissionData['id']);
                
                // Prepare update data
                $updateData = [
                    'parent_id' => $permissionData['parent_id'] ?? null,
                    'name' => $permissionData['name'] ?? $permission->name,
                    'code' => $permissionData['code'] ?? $permission->code,
                    'type' => $permissionData['type'] ?? $permission->type,
                    'is_active' => $permissionData['is_active'] ?? $permission->is_active,
                    'can_view' => $permissionData['can_view'] ?? $permission->can_view,
                    'can_create' => $permissionData['can_create'] ?? $permission->can_create,
                    'can_edit' => $permissionData['can_edit'] ?? $permission->can_edit,
                    'can_delete' => $permissionData['can_delete'] ?? $permission->can_delete,
                    'can_manage' => $permissionData['can_manage'] ?? $permission->can_manage,
                ];

                // Validate code uniqueness
                if (isset($permissionData['code'])) {
                    $existingPermission = Permission2::where('code', $permissionData['code'])
                        ->where('id', '!=', $permission->id)
                        ->first();
                    
                    if ($existingPermission) {
                        $errors[] = "Code '{$permissionData['code']}' already exists for another permission";
                        continue;
                    }
                }

                $permission->update($updateData);
                $updatedPermissions[] = $permission;

                // Recursively update children
                if (isset($permissionData['children']) && is_array($permissionData['children'])) {
                    $this->updatePermissionsRecursive($permissionData['children'], $updatedPermissions, $errors);
                }
                
            } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
                $errors[] = "Permission with ID {$permissionData['id']} not found";
            } catch (\Exception $e) {
                $errors[] = "Error updating permission {$permissionData['id']}: " . $e->getMessage();
            }
        }
    }

    /**
     * Sync permissions từ tree structure (thêm/xóa/update)
     */
    public function syncFromTree(Request $request): JsonResponse
    {
        try {
            $data = $request->validate([
                'data' => 'required|array',
            ]);

            $createdPermissions = [];
            $updatedPermissions = [];
            $deletedPermissions = [];
            $errors = [];

            // Gom tất cả IDs trong tree để so sánh
            $treeIds = $this->collectAllIdsFromTree($data['data']);

            // Sync permissions từ tree (create/update)
            $this->syncPermissionsRecursive($data['data'], null, $createdPermissions, $updatedPermissions, $errors);

            // Chỉ prune khi có flag explicit để tránh xóa nhầm
            if (isset($data['prune']) && $data['prune'] === true) {
                // Thêm IDs của permissions vừa tạo vào treeIds để tránh bị prune nhầm
                foreach ($createdPermissions as $createdPermission) {
                    $treeIds[] = $createdPermission->id;
                }
                
                // Tự động xóa các permission không có trong tree
                $this->prunePermissionsNotInTree($treeIds, $deletedPermissions, $errors);
            }

            return response()->json([
                'success' => empty($errors),
                'message' => empty($errors) ? 'Permissions synced successfully' : 'Permissions synced with some errors',
                'data' => [
                    'created' => $createdPermissions,
                    'updated' => $updatedPermissions,
                    'deleted' => $deletedPermissions,
                ],
                'counts' => [
                    'created_count' => count($createdPermissions),
                    'updated_count' => count($updatedPermissions),
                    'deleted_count' => count($deletedPermissions),
                ],
                'errors' => $errors
            ], empty($errors) ? 200 : 422);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error syncing permissions from tree: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error syncing permissions from tree',
                'error' => $e->getMessage(),
            ], 500);
        }
    }


    /**
     * Recursive function để sync permissions (create/update)
     */
    private function syncPermissionsRecursive($permissions, $parentId, &$createdPermissions, &$updatedPermissions, &$errors)
    {
        foreach ($permissions as $permissionData) {
            try {
                $permissionData['parent_id'] = $parentId;
                
                if (isset($permissionData['id'])) {
                    // Update existing permission
                    $permission = Permission2::find($permissionData['id']);
                    if ($permission) {
                        // Remove id và children từ update data
                        $updateData = $permissionData;
                        unset($updateData['id'], $updateData['children']);
                        
                        // Validate code uniqueness
                        if (isset($updateData['code'])) {
                            $existingPermission = Permission2::where('code', $updateData['code'])
                                ->where('id', '!=', $permission->id)
                                ->first();
                            
                            if ($existingPermission) {
                                $errors[] = "Code '{$updateData['code']}' already exists for another permission";
                                continue;
                            }
                        }

                        $permission->update($updateData);
                        $updatedPermissions[] = $permission;
                    } else {
                        $errors[] = "Permission with ID {$permissionData['id']} not found";
                        continue;
                    }
                } else {
                    // Create new permission
                    $createData = $permissionData;
                    unset($createData['children']);
                    
                    // Validate required fields
                    if (empty($createData['name'])) {
                        $errors[] = "Permission name is required for new permission";
                        continue;
                    }
                    
                    if (empty($createData['code'])) {
                        $errors[] = "Permission code is required for new permission";
                        continue;
                    }
                    
                    // Validate code uniqueness
                    $existingPermission = Permission2::where('code', $createData['code'])->first();
                    if ($existingPermission) {
                        $errors[] = "Code '{$createData['code']}' already exists";
                        continue;
                    }

                    $createData['id'] = (string) Str::uuid();
                    
                    try {
                        $permission = Permission2::create($createData);
                        $createdPermissions[] = $permission;
                        Log::info("Created permission successfully", ['id' => $permission->id, 'name' => $permission->name, 'code' => $permission->code]);
                    } catch (\Exception $e) {
                        $errorMsg = "Error creating permission '{$createData['name']}': " . $e->getMessage();
                        $errors[] = $errorMsg;
                        Log::error($errorMsg, ['createData' => $createData]);
                        continue;
                    }
                }

                // Recursively sync children
                if (isset($permissionData['children']) && is_array($permissionData['children'])) {
                    $this->syncPermissionsRecursive($permissionData['children'], $permission->id, $createdPermissions, $updatedPermissions, $errors);
                }
                
            } catch (\Exception $e) {
                $permissionId = $permissionData['id'] ?? 'new';
                $errors[] = "Error syncing permission {$permissionId}: " . $e->getMessage();
            }
        }
    }

    /**
     * Gom tất cả IDs từ tree structure
     */
    private function collectAllIdsFromTree($permissions): array
    {
        $ids = [];
        
        foreach ($permissions as $permission) {
            if (isset($permission['id'])) {
                $ids[] = $permission['id'];
            }
            
            // Recursively collect children IDs
            if (isset($permission['children']) && is_array($permission['children'])) {
                $ids = array_merge($ids, $this->collectAllIdsFromTree($permission['children']));
            }
        }
        
        return $ids;
    }

    /**
     * Tự động xóa các permission không có trong tree (sync toàn bộ)
     */
    private function prunePermissionsNotInTree(array $treeIds, &$deletedPermissions, &$errors)
    {
        try {
            // Lấy tất cả permissions hiện có (chưa bị soft delete)
            $existingPermissions = Permission2::all();
            
            Log::info("Pruning permissions", ['treeIds' => $treeIds, 'existingCount' => $existingPermissions->count()]);
            
            foreach ($existingPermissions as $permission) {
                // Nếu permission không có trong tree và không có children
                if (!in_array($permission->id, $treeIds)) {
                    // Kiểm tra xem có children không
                    if ($permission->children()->count() > 0) {
                        $errorMsg = "Cannot delete permission '{$permission->name}' (ID: {$permission->id}) because it has children";
                        $errors[] = $errorMsg;
                        Log::warning($errorMsg);
                        continue;
                    }
                    
                    // Soft delete permission
                    $permission->delete();
                    $deletedPermissions[] = $permission;
                    Log::info("Deleted permission", ['id' => $permission->id, 'name' => $permission->name, 'code' => $permission->code]);
                }
            }
            
        } catch (\Exception $e) {
            $errorMsg = "Error during pruning: " . $e->getMessage();
            $errors[] = $errorMsg;
            Log::error($errorMsg);
        }
    }
}


