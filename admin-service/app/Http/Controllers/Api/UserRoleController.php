<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EmployeeProfile;
use App\Models\Role;
use App\Models\Role2;
use App\Models\Admin;
use App\Models\Permission2;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class UserRoleController extends Controller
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
            $tenantId = $request->header('X-Tenant-ID');
            $search = $request->query('search', '');
            
            // Debug: Log request info
            Log::info('=== UserRoleController::getAllUsersAndRoles CALLED ===', [
                'tenant_id' => $tenantId,
                'search' => $search,
                'page' => $request->query('page', 1),
                'per_page' => $request->query('per_page', 20),
                'role_id' => $request->query('role_id'),
                'status' => $request->query('status', 'ACTIVE'),
                'headers' => [
                    'X-Tenant-ID' => $request->header('X-Tenant-ID'),
                    'X-Tenant-Id' => $request->header('X-Tenant-Id'),
                    'X-User-Id' => $request->header('X-User-Id'),
                ],
            ]);
            
            if (!$tenantId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Tenant identification required',
                    'errors' => ['tenant_id' => 'X-Tenant-ID header is missing']
                ], 400);
            }
            
            // Debug: Kiểm tra employee có tên chứa "james" trong tất cả tenants
            if (!empty($search) && stripos($search, 'james') !== false) {
                $allTenantUsersForJames = DB::table('tenant_user')
                    ->join('employee_profiles', 'tenant_user.user_id', '=', 'employee_profiles.id')
                    ->where(function($q) use ($search) {
                        $q->whereRaw("CONCAT(employee_profiles.first_name, ' ', employee_profiles.last_name) LIKE ?", ["%{$search}%"])
                          ->orWhere('employee_profiles.email', 'LIKE', "%{$search}%");
                    })
                    ->where('employee_profiles.status', $request->query('status', 'ACTIVE'))
                    ->select('tenant_user.user_id', 'tenant_user.tenant_id', 'tenant_user.role', 
                             'employee_profiles.first_name', 'employee_profiles.last_name', 'employee_profiles.email')
                    ->get();
                    
                Log::info('=== DEBUG: James employees in ALL tenants ===', [
                    'search' => $search,
                    'total_records' => $allTenantUsersForJames->count(),
                    'records' => $allTenantUsersForJames->map(function($record) {
                        return [
                            'user_id' => $record->user_id,
                            'tenant_id' => $record->tenant_id,
                            'role' => $record->role,
                            'name' => trim($record->first_name . ' ' . $record->last_name),
                            'email' => $record->email,
                        ];
                    })->toArray(),
                    'unique_user_ids' => $allTenantUsersForJames->pluck('user_id')->unique()->values()->toArray(),
                    'unique_tenant_ids' => $allTenantUsersForJames->pluck('tenant_id')->unique()->values()->toArray(),
                ]);
            }

            // Get status filter from query parameter
            $status = $request->query('status', 'ACTIVE'); // Default to ACTIVE
            $validStatuses = ['ACTIVE', 'INACTIVE'];
            
            if (!in_array($status, $validStatuses)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid status value',
                    'errors' => ['status' => 'Status must be either ACTIVE or INACTIVE']
                ], 400);
            }

            // Optional role filter from query parameter (có thể là UUID hoặc tên role)
            $filterRoleId = $request->query('role_id');
            
            // Optional search parameter
            $search = $request->query('search', '');
            
            // Query roles with tenant_id filter
            $roles = Role2::where('status', $status);
            
            // Filter by tenant_id
            // if ($tenantId) {
            //     $roles->where('tenant_id', $tenantId);
            // }
            
            $roles = $roles
                ->select([
                    'id',
                    'name',
                    'status',
                    'is_super_admin',
                    'created_at',
                    'updated_at'
                ])
                ->orderBy('name')
                ->get();

            // Normalize tenant_id - convert to string để đảm bảo so sánh đúng
            // MySQL so sánh string và integer tự động, nhưng để chắc chắn ta convert về string
            $tenantIdNormalized = (string) $tenantId;
            
            // Get user_ids from tenant_user table for this tenant
            // Debug: Log để kiểm tra tenant_id được sử dụng
            Log::debug('UserRoleController::getAllUsersAndRoles - Query tenant_user', [
                'tenant_id_original' => $tenantId,
                'tenant_id_normalized' => $tenantIdNormalized,
                'tenant_id_type' => gettype($tenantId),
            ]);
            
            // Query tenant_user - MySQL sẽ tự động convert string và integer khi so sánh
            // Nhưng để chắc chắn, ta dùng CAST để normalize cả hai bên
            $allUserIds = DB::table('tenant_user')
                ->whereRaw('CAST(tenant_id AS CHAR) = ?', [$tenantIdNormalized])
                ->distinct()
                ->pluck('user_id')
                ->toArray();
                
            // Debug: Log số lượng user_ids tìm được
            Log::debug('UserRoleController::getAllUsersAndRoles - Found user_ids', [
                'tenant_id' => $tenantId,
                'tenant_id_normalized' => $tenantIdNormalized,
                'user_ids_count' => count($allUserIds),
                'user_ids_sample' => array_slice($allUserIds, 0, 10), // Chỉ log 10 đầu tiên để tránh log quá dài
            ]);

            // Get admin IDs to exclude them from employee query
            $adminIds = Admin::whereRaw('CAST(tenant_id AS CHAR) = ?', [$tenantIdNormalized])
                ->pluck('id')
                ->toArray();

            // Filter out admin IDs to get only employee user_ids
            $employeeUserIds = array_diff($allUserIds, $adminIds);
            
            // Debug: Log số lượng employee user_ids sau khi loại admin
            Log::debug('UserRoleController::getAllUsersAndRoles - Employee user_ids', [
                'admin_ids_count' => count($adminIds),
                'employee_user_ids_count' => count($employeeUserIds),
                'employee_user_ids' => $employeeUserIds,
            ]);

            // Get employees by user_ids from tenant_user and status (optionally filter by role_id -> new_role_id)
            // QUAN TRỌNG: Dùng withoutGlobalScopes() để disable TenantScoped vì chúng ta đã filter qua tenant_user table
            // Employee có thể có tenant_id khác trong employee_profiles nhưng vẫn thuộc tenant này qua tenant_user
            $employeeQuery = EmployeeProfile::withoutGlobalScopes()
                ->where('status', $status)
                ->select([
                    'id',
                    'first_name',
                    'last_name',
                    'email',  // Thêm email field
                    'contact',
                    'status',
                    'role_id',
                    'new_role_id',
                    'avatar',
                    'is_verified',
                    'created_at',
                    'updated_at'
                ])
                ->with('role2'); // Eager load role2 relationship to avoid N+1 queries

            // Only apply whereIn if we have employee user_ids, otherwise return empty result
            if (!empty($employeeUserIds)) {
                $employeeQuery->whereIn('id', $employeeUserIds);
            } else {
                // If no employee user_ids found in tenant_user, return empty collection
                $employeeQuery->whereRaw('1 = 0');
            }

            // Filter by role_id (có thể là UUID hoặc tên role/code)
            if (!is_null($filterRoleId) && $filterRoleId !== '') {
                // Kiểm tra xem filterRoleId có phải UUID không (chuỗi có 36 ký tự với dấu gạch ngang)
                $isUuid = preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $filterRoleId);
                
                if ($isUuid) {
                    // Nếu là UUID, filter trực tiếp theo new_role_id
                    $employeeQuery->where('new_role_id', $filterRoleId);
                } else {
                    // Nếu là tên role hoặc code, tìm role trước rồi filter
                    // Normalize filterRoleId - decode URL encoding (Sale+Person -> Sale Person)
                    $filterRoleIdDecoded = urldecode($filterRoleId);
                    
                    $roleQuery = Role2::where(function($q) use ($filterRoleId, $filterRoleIdDecoded) {
                            // Tìm theo tên role (case-insensitive) hoặc code
                            $q->where(function($nameQ) use ($filterRoleId, $filterRoleIdDecoded) {
                                $nameQ->whereRaw('LOWER(name) LIKE ?', ['%' . strtolower($filterRoleId) . '%'])
                                      ->orWhereRaw('LOWER(name) LIKE ?', ['%' . strtolower($filterRoleIdDecoded) . '%'])
                                      ->orWhereRaw('LOWER(code) LIKE ?', ['%' . strtolower($filterRoleId) . '%'])
                                      ->orWhereRaw('LOWER(code) LIKE ?', ['%' . strtolower($filterRoleIdDecoded) . '%']);
                            });
                        })
                        ->where('status', $status);
                    
                    // Filter theo tenant nếu có - thử cả với tenant_id normalized
                    if ($tenantId) {
                        $tenantIdNormalized = (string) $tenantId;
                        $roleQuery->whereRaw('CAST(tenant_id AS CHAR) = ?', [$tenantIdNormalized]);
                    }
                    
                    $role = $roleQuery->first();
                    
                    if ($role) {
                        $employeeQuery->where('new_role_id', $role->id);
                        
                        Log::debug('UserRoleController::getAllUsersAndRoles - Filter by role name', [
                            'filter_role_id' => $filterRoleId,
                            'found_role_id' => $role->id,
                            'role_name' => $role->name,
                            'role_code' => $role->code,
                        ]);
                    } else {
                        // Nếu không tìm thấy role, không có employee nào match
                        $employeeQuery->whereRaw('1 = 0');
                        
                        Log::warning('UserRoleController::getAllUsersAndRoles - Role not found', [
                            'filter_role_id' => $filterRoleId,
                            'tenant_id' => $tenantId,
                        ]);
                    }
                }
            }
            
            // Apply search filter for employees
            if (!empty($search)) {
                $employeeQuery->where(function($q) use ($search) {
                    $q->whereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ["%{$search}%"])
                      ->orWhere('email', 'LIKE', "%{$search}%");
                });
                
                // Debug: Log search query
                Log::debug('UserRoleController::getAllUsersAndRoles - Search filter applied', [
                    'search' => $search,
                    'tenant_id' => $tenantId,
                ]);
            }

            // Debug: Log query trước khi execute
            $sqlQuery = $employeeQuery->toSql();
            $sqlBindings = $employeeQuery->getBindings();
            Log::debug('UserRoleController::getAllUsersAndRoles - Employee query SQL', [
                'sql' => $sqlQuery,
                'bindings' => $sqlBindings,
                'tenant_id' => $tenantId,
            ]);

            $employees = $employeeQuery
                ->with('tenants') // Load tenants relationship để lấy tất cả tenants của employee
                ->orderBy('first_name')
                ->get();
                
            // Debug: Log kết quả employees tìm được
            Log::debug('UserRoleController::getAllUsersAndRoles - Employees found', [
                'tenant_id' => $tenantId,
                'employees_count' => $employees->count(),
                'employees' => $employees->map(function($emp) {
                    return [
                        'id' => $emp->id,
                        'name' => trim($emp->first_name . ' ' . $emp->last_name),
                        'email' => $emp->email,
                        'tenants_count' => $emp->relationLoaded('tenants') ? $emp->tenants->count() : 0,
                        'tenants' => $emp->relationLoaded('tenants') ? $emp->tenants->pluck('id')->toArray() : [],
                    ];
                })->toArray(),
            ]);
            
            // Debug: Kiểm tra employees có trong tenant_user với tenant_id nào
            if ($employees->count() > 0) {
                $employeeIds = $employees->pluck('id')->toArray();
                $tenantUserRecords = DB::table('tenant_user')
                    ->whereIn('user_id', $employeeIds)
                    ->select('user_id', 'tenant_id', 'role')
                    ->get()
                    ->groupBy('user_id');
                    
                Log::debug('UserRoleController::getAllUsersAndRoles - Tenant user records for employees', [
                    'tenant_id' => $tenantId,
                    'employee_ids' => $employeeIds,
                    'tenant_user_records' => $tenantUserRecords->map(function($records, $userId) {
                        return [
                            'user_id' => $userId,
                            'tenants' => $records->pluck('tenant_id')->toArray(),
                            'roles' => $records->pluck('role')->toArray(),
                        ];
                    })->toArray(),
                ]);
            }
            // Preload Role2 map for resolving new_role_id to role name
            $role2ById = Role2::select(['id', 'name', 'code', 'status', 'is_super_admin'])->get()->keyBy('id');

            // Preload bod role for admins (code = bod) - within tenant
            $bodRoleQuery = Role2::where('code', 'bod');
            if ($tenantId) {
                // Dùng CAST để đảm bảo so sánh đúng với tenant_id normalized
                $tenantIdNormalized = (string) $tenantId;
                $bodRoleQuery->whereRaw('CAST(tenant_id AS CHAR) = ?', [$tenantIdNormalized]);
            }
            $bodRole = $bodRoleQuery
                ->select(['id', 'name', 'code', 'status', 'is_super_admin'])
                ->first();

            // Get admins from admin table (no roles eager-load)
            $tenantIdNormalized = (string) $tenantId;
            $adminQuery = Admin::where('status', $status)
                ->whereRaw('CAST(tenant_id AS CHAR) = ?', [$tenantIdNormalized])
                ->select([
                    'id',
                    'name',
                    'email',
                    'status',
                    'created_at',
                    'updated_at'
                ]);
                
            // Apply search filter for admins
            if (!empty($search)) {
                $adminQuery->where(function($q) use ($search) {
                    $q->where('name', 'LIKE', "%{$search}%")
                      ->orWhere('email', 'LIKE', "%{$search}%");
                });
            }
            
            $admins = $adminQuery->orderBy('name')->get();

            // Combine employees and admins
            $users = $employees->concat($admins);

            // Pagination params
            $page = max(1, (int) $request->query('page', 1));
            $perPage = (int) $request->query('per_page', 20);
            if ($perPage < 1) {
                $perPage = 20;
            }
            if ($perPage > 100) {
                $perPage = 100;
            }

            // Format the response
            $formattedRoles = $roles->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'display_name' => ucwords(str_replace('_', ' ', $role->name)),
                    'status' => $role->status,
                    'is_super_admin' => $role->is_super_admin,
                    'permissions' => [
                        'view' => false,
                        'add' => false,
                        'edit' => false,
                        'delete' => false,
                        'approve' => false,
                    ],
                    'access' => 'full_access', // Default access for roles
                    'created_at' => $role->created_at,
                    'updated_at' => $role->updated_at,
                ];
            });

            $role2ByIdLocal = $role2ById; // make available inside closure
            $bodRoleLocal = $bodRole; // make available inside closure
            $tenantIdLocal = $tenantId; // make available inside closure
            $searchLocal = $search; // make available inside closure
            // Format all users first to normalize structure for sorting/pagination
            $allFormattedUsers = $users->map(function ($user) use ($role2ByIdLocal, $bodRoleLocal, $tenantIdLocal, $searchLocal) {
                // Get user access level
                $accessLevel = $this->getUserAccessLevel($user->id);
                // Check if it's an admin or employee using instanceof
                if ($user instanceof Admin) {
                    // This is an admin
                    return [
                        'id' => $user->id,
                        'name' => $user->name,
                        'first_name' => $user->name,
                        'last_name' => '',
                        'email' => $user->email,
                        'phone' => null,
                        'status' => $user->status,
                        'avatar' => null,
                        'is_verified' => true,
                        'role' => $bodRoleLocal ? [
                            'id' => $bodRoleLocal->id,
                            'name' => 'BOD',
                            'display_name' => 'BOD',
                            'code' => 'bod',
                            'status' => $bodRoleLocal->status,
                            'is_super_admin' => $bodRoleLocal->is_super_admin
                        ] : null,
                        'access' => $accessLevel,
                        'created_at' => $user->created_at,
                        'updated_at' => $user->updated_at,
                        'user_type' => 'admin'
                    ];
                } else {
                    // This is an employee
                    $contact = is_string($user->contact) ? json_decode($user->contact, true) : $user->contact;
                    
                    // Get role2 (new role system only)
                    $role2 = null;
                    if (isset($user->new_role_id) && $user->new_role_id) {
                        $role2 = $role2ByIdLocal->get($user->new_role_id);
                    }
                    
                    // If no role2 from map, try to load from relationship if exists
                    if (!$role2 && isset($user->role2)) {
                        $role2 = $user->role2;
                    }
                    
                    // Format role data if exists
                    $roleData = null;
                    if ($role2) {
                        $roleData = [
                            'id' => $role2->id,
                            'name' => $role2->name,
                            'display_name' => ucwords(str_replace('_', ' ', $role2->name)),
                            'code' => $role2->code ?? null,
                            'status' => $role2->status,
                            'is_super_admin' => $role2->is_super_admin
                        ];
                    }
                    
                    // Get email - check multiple sources: direct email field, then contact JSON
                    $email = null;
                    if (!empty($user->email)) {
                        $email = $user->email;  // Direct email field
                    } elseif ($contact) {
                        $email = $contact['email'] ?? $contact['Email'] ?? null;
                    }
                    
                    // Get phone from contact
                    $phone = null;
                    if ($contact) {
                        $phone = $contact['phone_number'] ?? $contact['phoneNumber'] ?? $contact['phone'] ?? null;
                    }
                    
                    // Get all tenants của employee từ relationship
                    $tenants = [];
                    if ($user->relationLoaded('tenants')) {
                        $tenants = $user->tenants->map(function ($tenant) {
                            return [
                                'id' => $tenant->id,
                                'name' => $tenant->name ?? null,
                                'role' => $tenant->pivot->role ?? null,
                            ];
                        })->toArray();
                    } else {
                        // Nếu relationship chưa được load, query trực tiếp từ tenant_user
                        $tenantUserRecords = DB::table('tenant_user')
                            ->where('user_id', $user->id)
                            ->join('tenants', 'tenant_user.tenant_id', '=', 'tenants.id')
                            ->select('tenants.id', 'tenants.name', 'tenant_user.role')
                            ->get();
                            
                        $tenants = $tenantUserRecords->map(function ($record) {
                            return [
                                'id' => $record->id,
                                'name' => $record->name ?? null,
                                'role' => $record->role ?? null,
                            ];
                        })->toArray();
                    }
                    
                    // Debug: Log tenants của employee này nếu search match
                    $userFullName = trim($user->first_name . ' ' . $user->last_name);
                    if (!empty($searchLocal) && stripos($userFullName, $searchLocal) !== false) {
                        Log::info('=== DEBUG: Employee tenants detail ===', [
                            'employee_id' => $user->id,
                            'employee_name' => $userFullName,
                            'search' => $searchLocal,
                            'current_tenant_id' => $tenantIdLocal,
                            'tenants' => $tenants,
                            'tenants_count' => count($tenants),
                            'tenants_ids' => array_column($tenants, 'id'),
                        ]);
                    }
                    
                    return [
                        'id' => $user->id,
                        'name' => $userFullName,
                        'first_name' => $user->first_name,
                        'last_name' => $user->last_name,
                        'email' => $email,
                        'phone' => $phone,
                        'status' => $user->status,
                        'avatar' => $user->avatar,
                        'is_verified' => $user->is_verified,
                        'role' => $roleData,
                        'access' => $accessLevel,
                        'tenants' => $tenants, // Thêm thông tin về tất cả tenants của employee
                        'current_tenant_id' => $tenantIdLocal, // Thêm tenant_id hiện tại từ header
                        'created_at' => $user->created_at,
                        'updated_at' => $user->updated_at,
                        'user_type' => $user instanceof Admin ? 'admin' : 'employee'
                    ];
                }
            });

            // Sort by name for consistent ordering
            $allFormattedUsers = $allFormattedUsers->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)->values();

            // Build pagination
            $total = $allFormattedUsers->count();
            $offset = ($page - 1) * $perPage;
            $pagedFormattedUsers = $allFormattedUsers->slice($offset, $perPage)->values();
            $lastPage = (int) ceil($total / $perPage);
            $from = $total === 0 ? 0 : $offset + 1;
            $to = $total === 0 ? 0 : min($offset + $pagedFormattedUsers->count(), $total);

            return response()->json([
                'status' => 'success',
                'message' => 'Users and roles retrieved successfully',
                'data' => [
                    // 'roles' => $formattedRoles,
                    'users' => $pagedFormattedUsers,
                    'pagination' => [
                        'total' => $total,
                        'per_page' => $perPage,
                        'current_page' => $page,
                        'last_page' => $lastPage,
                        'from' => $from,
                        'to' => $to,
                    ],
                    'summary' => [
                        'total_roles' => $formattedRoles->count(),
                        'total_users' => $total,
                        'status_filter' => $status,
                        'tenant_id' => $tenantId,
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            \Log::error('UserRoleController::getAllUsersAndRoles error', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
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
            $tenantId = $request->header('X-Tenant-ID');
            if (!$tenantId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Tenant identification required',
                    'errors' => ['tenant_id' => 'X-Tenant-ID header is missing']
                ], 400);
            }

            // Get statistics
            $roleStats = Role::selectRaw('status, COUNT(*) as count')
                ->groupBy('status')
                ->get()
                ->keyBy('status');

            // Get employee stats
            $employeeStats = EmployeeProfile::where('status', 'ACTIVE')
                ->where(function($query) use ($tenantId) {
                    $query->where('tenant_id', $tenantId) // For therapist
                          ->orWhereHas('role', function($roleQuery) {
                              // For other roles (sale, salon-manager, receptionist), get all
                              $roleQuery->whereIn('name', ['sale', 'salon-manager', 'receptionist']);
                          });
                })
                ->selectRaw('status, COUNT(*) as count')
                ->groupBy('status')
                ->get()
                ->keyBy('status');

            // Get admin stats
            $adminStats = Admin::where('status', 'ACTIVE')
                ->where('tenant_id', $tenantId)
                ->selectRaw('status, COUNT(*) as count')
                ->groupBy('status')
                ->get()
                ->keyBy('status');

            // Combine stats
            $userStats = $employeeStats->merge($adminStats);

            // Get role distribution
            $roleDistribution = Role::where('status', 'ACTIVE')
                ->withCount('employees')
                ->get()
                ->map(function ($role) {
                    return [
                        'role_id' => $role->id,
                        'role_name' => $role->name,
                        'display_name' => ucwords(str_replace('_', ' ', $role->name)),
                        'user_count' => $role->employees_count,
                    ];
                });

            return response()->json([
                'status' => 'success',
                'message' => 'Statistics retrieved successfully',
                'data' => [
                    'role_statistics' => [
                        'active' => $roleStats->get('ACTIVE')->count ?? 0,
                        'inactive' => $roleStats->get('INACTIVE')->count ?? 0,
                        'total' => $roleStats->sum('count'),
                    ],
                    'user_statistics' => [
                        'active' => $userStats->get('ACTIVE')->count ?? 0,
                        'inactive' => $userStats->get('INACTIVE')->count ?? 0,
                        'total' => $userStats->sum('count'),
                    ],
                    'role_distribution' => $roleDistribution,
                    'tenant_id' => $tenantId,
                ]
            ], 200);

        } catch (\Exception $e) {
            \Log::error('UserRoleController::getUsersAndRolesStats error', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve statistics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update a user's role and sync user permissions from the role
     *
     * @param Request $request
     * @param string $userId
     * @return JsonResponse
     */
    public function updateUserRole(Request $request, string $userId): JsonResponse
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

            // Validate role_id exists in the same tenant
            $payload = $request->validate([
                'role_id' => 'required|uuid|exists:roles_2,id',
            ]);

            // Double-check that the role belongs to the tenant
            $roleExists = Role2::where('id', $payload['role_id'])
                ->where('tenant_id', $tenantId)
                ->exists();
            
            if (!$roleExists) {
                return response()->json([
                    'success' => false,
                    'message' => 'Role not found in this tenant',
                    'errors' => ['role_id' => ['Role not found in this tenant']]
                ], 404);
            }

            $newRoleId = $payload['role_id'];
            $grantedBy = $request->header('X-User-Id');
            Log::info('updateUserRole', ['grantedBy' => $grantedBy]);

            // Kiểm tra quyền admin - chỉ admin mới được update role
            if (!$grantedBy) {
                return response()->json([
                    'success' => false,
                    'message' => 'X-User-Id header is required',
                ], 401);
            }

            // Check if grantedBy exists in admins table
            // $adminExists = Admin::where('id', $grantedBy)->exists();
            // Log::info('admin_exists', ['granted_by' => $grantedBy, 'exists' => $adminExists]);
            // if (!$adminExists) {
            //     return response()->json([
            //         'success' => false,
            //         'message' => 'Unauthorized: Invalid admin ID',
            //     ], 403);
            // }

            // Tìm user trong cả employee_profiles và admins - filter by tenant
            $employee = EmployeeProfile::where('id', $userId)
                ->where('tenant_id', $tenantId)
                ->first();
            $user = null;
            $userType = null;
            
            if ($employee) {
                $user = $employee;
                $userType = 'employee';
            } else {
                $admin = Admin::where('id', $userId)
                    ->where('tenant_id', $tenantId)
                    ->first();
                if ($admin) {
                    $user = $admin;
                    $userType = 'admin';
                }
            }
            
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not found',
                ], 404);
            }

            // Get new role to check code
            $newRole = Role2::findOrFail($newRoleId);
            
            // Get current role of user
            $currentRole = null;
            if ($userType === 'employee' && $user->new_role_id) {
                $currentRole = Role2::find($user->new_role_id);
            } elseif ($userType === 'admin') {
                // Admin users have BOD role (code = 'bod')
                $currentRole = Role2::where('code', 'bod')
                    ->where('tenant_id', $tenantId)
                    ->first();
            }

            // Block role change if current role is therapist or new role is therapist
            $isCurrentRoleTherapist = $currentRole && strtolower($currentRole->code ?? '') === 'therapist';
            $isNewRoleTherapist = strtolower($newRole->code ?? '') === 'therapist';

            if ($isCurrentRoleTherapist || $isNewRoleTherapist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot change role: therapist role changes are not allowed',
                    'errors' => [
                        'role_id' => [
                            $isCurrentRoleTherapist 
                                ? 'Cannot change role from therapist' 
                                : 'Cannot change role to therapist'
                        ]
                    ]
                ], 403);
            }
            
            DB::beginTransaction();

            try {
                // Update user role (both old and new role systems)
                // Reuse $newRole that was already fetched for validation
                $role2 = $newRole;
                $role = Role::where('name', $role2->name)->first();

                // Update role based on user type
                if ($userType === 'employee') {
                    $user->update([
                        'role_id' => $role?->id,
                        'new_role_id' => $role2->id,
                    ]);
                } else {
                    // For admin users, bảng admins không có role_id và new_role_id
                    // Chỉ sync permissions, không update role trong bảng admins
                    Log::info('Admin role update skipped - admins table does not have role_id/new_role_id columns', [
                        'admin_id' => $user->id,
                        'role_id' => $role2->id
                    ]);
                }

                // Sync permissions from new role
                $this->syncUserPermissionsFromRole($user, $role2->id, $grantedBy);

                DB::commit();

                // Load relationships for response (only for employees)
                if ($userType === 'employee') {
                    $user->load(['role', 'role2']);
                }

                return response()->json([
                    'success' => true,
                    'message' => 'User role updated and permissions synced successfully',
                    'data' => [
                        'user' => [
                            'id' => $user->id,
                            'name' => $user->name ?? ($user->first_name ?? '' . ' ' . $user->last_name ?? ''),
                            'email' => $user->email,
                            'user_type' => $userType,
                            'role_name' => $userType === 'employee' ? $user->role2?->name : 'BOD',
                            'role_code' => $userType === 'employee' ? $user->role2?->code : 'bod',
                        ],
                        'role' => [
                            'id' => $role2->id,
                            'name' => $role2->name,
                            'code' => $role2->code,
                        ]
                    ]
                ]);

            } catch (\Exception $e) {
                DB::rollback();
                throw $e;
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'User not found',
            ], 404);
        } catch (\Throwable $e) {
            Log::error('UserRoleController@updateUserRole error', [
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
                'user_id' => $userId,
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to update user role',
            ], 500);
        }
    }

    /**
     * Get user access level based on permissions
     *
     * @param string $userId
     * @return string
     */
    private function getUserAccessLevel(string $userId): string
    {
        try {
            // Check if user exists in user_permissions_2 table
            $userPermissions = DB::table('user_permissions_2')
                ->where('user_id', $userId)
                ->pluck('permission_id')
                ->toArray();

            // If no permissions found, return 'give_access'
            if (empty($userPermissions)) {
                return 'give_access';
            }

            // Get all permissions from permissions_2 table
            $allPermissions = Permission2::active()
                ->where('level', '>=', 3)
                ->pluck('id')
                ->toArray();
            
            // If user has all permissions, return 'full_access'
            if (count($userPermissions) === count($allPermissions) && 
                empty(array_diff($allPermissions, $userPermissions))) {
                return 'full_access';
            }

            // If user has some permissions, return 'edit_access'
            return 'edit_access';

        } catch (\Exception $e) {
            Log::warning('Failed to get user access level', [
                'user_id' => $userId,
                'error' => $e->getMessage(),
            ]);
            return 'give_access';
        }
    }

    /**
     * Sync user permissions from role (replace all existing permissions)
     * 
     * This method:
     * 1. Deletes ALL old user permissions
     * 2. Clones ALL permissions from the new role
     *
     * @param EmployeeProfile|Admin $user
     * @param string $roleId
     * @param string|null $grantedBy
     * @return void
     */
    private function syncUserPermissionsFromRole($user, string $roleId, ?string $grantedBy = null): void
    {
        try {
            // 1. Delete ALL old user permissions
            DB::table('user_permissions_2')
                ->where('user_id', $user->id)
                ->delete();

            // 2. Get ALL permissions from the new role
            $rolePermissionIds = DB::table('role_permissions_2')
                ->where('role_id', $roleId)
                ->pluck('permission_id')
                ->unique()
                ->toArray();

            // 3. Clone all role permissions to user permissions
            if (!empty($rolePermissionIds)) {
                $now = now();
                $rows = array_map(function ($pid) use ($user, $grantedBy, $now) {
                    return [
                        'user_id' => $user->id,
                        'permission_id' => $pid,
                        'granted_by' => $grantedBy,
                        'created_at' => $now,
                    ];
                }, $rolePermissionIds);

                DB::table('user_permissions_2')->insert($rows);
            }
        } catch (\Throwable $e) {
            Log::warning('Failed to sync user permissions from role', [
                'user_id' => $user->id,
                'role_id' => $roleId,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
