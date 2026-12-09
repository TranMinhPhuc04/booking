<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\CreateUserRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Models\Admin;
use App\Models\EmployeeProfile;
use App\Models\Role;
use App\Models\Role2;
use App\Models\EmployeeLocation;
use App\Models\Location;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class UserManagementController extends Controller
{
    /**
     * Create a new user with role and permission assignment
     *
     * @param CreateUserRequest $request
     * @return JsonResponse
     */
    public function store(CreateUserRequest $request): JsonResponse
    {
        try {
            // Get validated data from request
            $validatedData = $request->validated();

            // Get tenant ID from header or current tenant
            $tenantId = $request->header('X-Tenant-ID') ?? Tenant::current()?->id;
            if (!$tenantId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tenant ID is required',
                ], 400);
            }

            // Get granted_by from header
            $grantedBy = $request->header('X-User-Id');

            DB::beginTransaction();

            try {
                // Find the role in both old and new role tables
                $role2 = Role2::findOrFail($validatedData['role_id']);
                $role = Role::where('name', $role2->name)->first();

                // Prepare user data
                $userData = array_merge($validatedData, [
                    'id' => Str::uuid(),
                    'tenant_id' => $tenantId,
                    'role_id' => $role?->id,
                    'new_role_id' => $role2->id,
                    'password' => Hash::make($validatedData['password']),
                    'status' => $validatedData['status'] ?? 'active',
                    'is_verified' => false,
                    'color' => $this->generateRandomBrightColor(),
                ]);

                // Create the user
                $user = EmployeeProfile::create($userData);

                // Assign user to tenant via tenant_user table (for many-to-many relationship)
                try {
                    DB::table('tenant_user')->insertOrIgnore([
                        'user_id' => $user->id,
                        'tenant_id' => $tenantId,
                        'role' => $role2->code ?? $role2->name,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                } catch (\Throwable $e) {
                    Log::warning('Failed creating tenant_user record for user', [
                        'user_id' => $user->id,
                        'tenant_id' => $tenantId,
                        'error' => $e->getMessage(),
                    ]);
                }

                // Clone role permissions to user permissions
                $this->assignRolePermissionsToUser($user, $role2->id, $grantedBy);

                DB::commit();

                // Load relationships for response
                $user->load(['role', 'role2']);

                return response()->json([
                    'success' => true,
                    'message' => 'User created successfully',
                    'data' => [
                        'user' => [
                            'id' => $user->id,
                            'first_name' => $user->first_name,
                            'last_name' => $user->last_name,
                            'email' => $user->email,
                            'role_name' => $user->role2?->name,
                            'role_code' => $user->role2?->code,
                            'status' => $user->status,
                            'created_at' => $user->created_at,
                        ],
                        'role' => [
                            'id' => $role2->id,
                            'name' => $role2->name,
                            'code' => $role2->code,
                        ]
                    ]
                ], 201);

            } catch (\Exception $e) {
                DB::rollback();
                throw $e;
            }

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('UserManagementController@store error', [
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to create user',
            ], 500);
        }
    }


    /**
     * Get all users with their roles
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = EmployeeProfile::with(['role', 'role2']);

            // Apply filters
            if ($request->has('search')) {
                $search = $request->input('search');
                $query->where(function ($q) use ($search) {
                    $q->where('first_name', 'like', "%{$search}%")
                      ->orWhere('last_name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%");
                });
            }

            if ($request->has('role_id')) {
                $query->where('new_role_id', $request->input('role_id'));
            }

            if ($request->has('status')) {
                $query->where('status', $request->input('status'));
            }

            $users = $query->orderBy('created_at', 'desc')->paginate(15);

            return response()->json([
                'success' => true,
                'message' => 'Users retrieved successfully',
                'data' => $users
            ]);

        } catch (\Exception $e) {
            Log::error('UserManagementController@index error', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to retrieve users',
            ], 500);
        }
    }

    /**
     * Get a specific user with role and permissions
     *
     * @param string $userId
     * @return JsonResponse
     */
    public function show(string $userId): JsonResponse
    {
        try {
            $user = EmployeeProfile::with(['role', 'role2', 'userPermissions2.permission'])
                ->findOrFail($userId);

            return response()->json([
                'success' => true,
                'message' => 'User retrieved successfully',
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'first_name' => $user->first_name,
                        'last_name' => $user->last_name,
                        'email' => $user->email,
                        'role_name' => $user->role2?->name,
                        'role_code' => $user->role2?->code,
                        'status' => $user->status,
                        'created_at' => $user->created_at,
                        'updated_at' => $user->updated_at,
                    ],
                    'role' => $user->role2 ? [
                        'id' => $user->role2->id,
                        'name' => $user->role2->name,
                        'code' => $user->role2->code,
                        'description' => $user->role2->description,
                    ] : null,
                    'permissions' => $user->userPermissions2->map(function ($userPermission) {
                        return [
                            'id' => $userPermission->permission->id,
                            'name' => $userPermission->permission->name,
                            'code' => $userPermission->permission->code,
                        ];
                    })
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('UserManagementController@show error', [
                'error' => $e->getMessage(),
                'user_id' => $userId,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to retrieve user',
            ], 500);
        }
    }

    /**
     * Update user information
     *
     * @param UpdateUserRequest $request
     * @param string $userId
     * @return JsonResponse
     */
    public function update(UpdateUserRequest $request, string $userId): JsonResponse
    {
        try {
            $user = EmployeeProfile::findOrFail($userId);

            $validatedData = $request->validated();

            // Hash password if provided
            if (isset($validatedData['password'])) {
                $validatedData['password'] = Hash::make($validatedData['password']);
            }

            $user->update($validatedData);
            $user->load(['role', 'role2']);

            return response()->json([
                'success' => true,
                'message' => 'User updated successfully',
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'first_name' => $user->first_name,
                        'last_name' => $user->last_name,
                        'email' => $user->email,
                        'role_name' => $user->role2?->name,
                        'role_code' => $user->role2?->code,
                        'status' => $user->status,
                        'updated_at' => $user->updated_at,
                    ]
                ]
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('UserManagementController@update error', [
                'error' => $e->getMessage(),
                'user_id' => $userId,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to update user',
            ], 500);
        }
    }

    /**
     * Delete a user
     *
     * @param string $userId
     * @return JsonResponse
     */
    public function destroy(string $userId): JsonResponse
    {
        try {
            $user = EmployeeProfile::findOrFail($userId);

            // Soft delete the user
            $user->delete();

            return response()->json([
                'success' => true,
                'message' => 'User deleted successfully',
            ]);

        } catch (\Exception $e) {
            Log::error('UserManagementController@destroy error', [
                'error' => $e->getMessage(),
                'user_id' => $userId,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to delete user',
            ], 500);
        }
    }

    /**
     * Assign role permissions to user
     *
     * @param EmployeeProfile $user
     * @param string $roleId
     * @param string|null $grantedBy
     * @return void
     */
    private function assignRolePermissionsToUser(EmployeeProfile $user, string $roleId, ?string $grantedBy = null): void
    {
        try {
            $permissionIds = DB::table('role_permissions_2')
                ->where('role_id', $roleId)
                ->pluck('permission_id')
                ->toArray();

            if (!empty($permissionIds)) {
                $now = now();
                $rows = array_map(function ($pid) use ($user, $grantedBy, $now) {
                    return [
                        'user_id' => $user->id,
                        'permission_id' => $pid,
                        'granted_by' => $grantedBy,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }, $permissionIds);

                DB::table('user_permissions_2')->insertOrIgnore($rows);
            }
        } catch (\Throwable $e) {
            Log::warning('Failed to assign role permissions to user', [
                'user_id' => $user->id,
                'role_id' => $roleId,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Apply locations to a user
     * 
     * Request body format:
     * {
     *   "user_id": "uuid-of-user",
     *   "location_ids": ["uuid-1", "uuid-2", "uuid-3"]
     * }
     * 
     * Headers:
     * - X-Tenant-ID: required
     * - X-User-Id: optional (admin who creates the record)
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function applyLocations(Request $request): JsonResponse
    {
        try {
            // Get tenant ID from header
            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tenant ID is required',
                ], 400);
            }

            // Validate request body: user_id and location_ids
            // Expected format: { "user_id": "", "location_ids": [] }
            $validatedData = $request->validate([
                'user_id' => 'required|uuid',
                'location_ids' => 'required|array|min:1',
                'location_ids.*' => 'required|uuid|exists:locations,id',
            ]);

            $userId = $validatedData['user_id'];
            $locationIds = $validatedData['location_ids'];

            // Get created_by_admin_id from header
            $createdByAdminId = $request->header('X-User-Id');

            // Check if user exists (employee or admin)
            $user = EmployeeProfile::withoutGlobalScope('tenant')
                ->where('id', $userId)
                ->first();
            $userType = 'employee';

            if (!$user) {
                $user = Admin::withoutGlobalScope('tenant')
                    ->where('id', $userId)
                    ->first();
                $userType = $user ? 'admin' : null;
            }

            // Ensure user is assigned to this tenant via pivot table
            // $isAssignedToTenant = DB::table('tenant_user')
            //     ->where('user_id', $userId)
            //     ->where('tenant_id', $tenantId)
            //     ->exists();

            // if (!$isAssignedToTenant) {
            //     $user = null;
            // }

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not found or does not belong to this tenant',
                ], 404);
            }

            // Verify all locations belong to the same tenant
            $locations = Location::whereIn('id', $locationIds)
                ->where('tenant_id', $tenantId)
                ->get();

            if ($locations->count() !== count($locationIds)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Some locations not found or do not belong to this tenant',
                ], 400);
            }

            DB::beginTransaction();

            try {
                // Remove existing locations for this user ONLY for current brand_id
                // Keep locations from other brands
                EmployeeLocation::where('therapist_id', $userId)
                    ->where('brand_id', $tenantId)
                    ->delete();

                // Create new employee_location records for current brand_id
                $employeeLocations = [];
                foreach ($locationIds as $locationId) {
                    $employeeLocations[] = [
                        'id' => Str::uuid(),
                        'location_id' => $locationId,
                        'therapist_id' => $userId,
                        'brand_id' => $tenantId,
                        'created_by_admin_id' => $createdByAdminId,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ];
                }

                if (!empty($employeeLocations)) {
                    EmployeeLocation::insert($employeeLocations);
                }

                DB::commit();

                // Refresh assigned locations for response
                $assignedLocationIds = EmployeeLocation::where('therapist_id', $userId)
                    ->where('brand_id', $tenantId)
                    ->pluck('location_id');

                $assignedLocations = Location::whereIn('id', $assignedLocationIds)->get();

                return response()->json([
                    'success' => true,
                    'message' => 'Locations applied successfully',
                    'data' => [
                        'user_id' => $userId,
                        'user_type' => $userType,
                        'locations' => $assignedLocations->map(function ($location) {
                            return [
                                'id' => $location->id,
                                'name' => $location->name,
                                'address' => $location->address,
                            ];
                        }),
                    ]
                ], 200);

            } catch (\Exception $e) {
                DB::rollback();
                throw $e;
            }

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('UserManagementController@applyLocations error', [
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'user_id' => $request->input('user_id'),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to apply locations',
            ], 500);
        }
    }

    /**
     * Generate a random bright color for user avatar
     *
     * @return string
     */
    private function generateRandomBrightColor(): string
    {
        $colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
            '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
            '#F8C471', '#82E0AA', '#F1948A', '#85C1E9', '#D7BDE2'
        ];

        return $colors[array_rand($colors)];
    }
}
