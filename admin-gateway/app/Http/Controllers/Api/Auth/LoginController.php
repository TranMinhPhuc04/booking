<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Tymon\JWTAuth\Facades\JWTAuth;
use App\Models\Admin;
use App\Models\EmployeeProfile;
use Illuminate\Support\Facades\Auth;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Support\Facades\Log;

class LoginController extends Controller
{
    protected $adminService;

    public function __construct(AdminService $adminService)
    {
        $this->adminService = $adminService;
    }

    public function __invoke(Request $request)
    {
        $request->validate([
            'identity' => 'required|string',
            'password' => 'required|string',
        ]);

        $user = null;

        // 1. Ưu tiên kiểm tra Admin
        $admin = Admin::where('email', $request->identity)->first();
        if ($admin && Hash::check($admin->hash . '.' . $request->password, $admin->password)) {
            $user = $admin;
        }

        // 2. Nếu không phải Admin → check Employee
        if (! $user) {
            $employee = EmployeeProfile::with('role')
                ->where(function ($query) use ($request) {
                    $query->where('username', $request->identity)
                        ->orWhere('email', $request->identity);
                })
                ->first();

            if (! $employee || ! Hash::check($employee->hash . '.' . $request->password, $employee->password)) {
                return response()->json([
                    'error' => 'Login failed',
                    'message' => 'Invalid credentials'
                ], 401);
            }

            $user = $employee;
        }

        Auth::shouldUse('api');

        // ✅ Load role & locations sau khi xác định user
        $locations = [];
        $permissions = [];

        if ($user instanceof EmployeeProfile) {
            // Load role2 (new role system using new_role_id)
            $user->loadMissing(['role2']);

            $locations = [];

            if (strtolower($user->role2?->name) === 'therapist') {
                $user->loadMissing('locations');

                $locations = $user->locations->map(function ($loc) {
                    return [
                        'id'   => $loc->id,
                        'name' => $loc->name,
                    ];
                })->values();
            }

            try {
                $permissionsResponse = $this->adminService->getUserPermissions($user->id);
                if ($permissionsResponse && isset($permissionsResponse['data'])) {
                    $permissions = $permissionsResponse['data'];
                 
                }
            } catch (\Exception $e) {
                // Log error but don't fail login
                \Log::error('Failed to fetch permissions for user_id: ' . $user->id, ['error' => $e->getMessage()]);
            }
        } else {
            try {
                Log::info('Fetching permissions for user_id: ' . $user->id);
                $permissionsResponse = $this->adminService->getUserPermissions($user->id);
                if ($permissionsResponse && isset($permissionsResponse['data'])) {
                    $permissions = $permissionsResponse['data'];
                 
                }
            } catch (\Exception $e) {
                \Log::error('Failed to fetch permissions for user_id: ' . $user->id, ['error' => $e->getMessage()]);
            }
        }

        $token = JWTAuth::fromUser($user);
        $payload = JWTAuth::setToken($token)->getPayload();

        // Enrich permissions with active_page at level 1 (support both shapes)
        if (is_array($permissions)) {
            if (isset($permissions['permissions']) && is_array($permissions['permissions'])) {
                $permissions['permissions'] = $this->addActivePageAtLevel1($permissions['permissions']);
            } elseif (isset($permissions['data']['permissions']) && is_array($permissions['data']['permissions'])) {
                $permissions['data']['permissions'] = $this->addActivePageAtLevel1($permissions['data']['permissions']);
            }
        }

        // Get role name and code
        if ($user instanceof EmployeeProfile) {
            $roleName = $user->role2?->name;
            $roleCode = $user->role2?->code;
        } else {
            // For Admin, get role from JWT payload
            $roleName = $payload->get('role') ?? 'admin';
            $roleCode = strtolower(str_replace(' ', '_', $roleName));
        }
        
        return response()->json([
            'message'     => 'Login successful',
            'token'       => $token,
            'user'        => array_merge(
                [
                    'id'   => $user->id, // employee_id
                    'name' => $user->name ?? $user->first_name . ' ' . $user->last_name,
                    'role' => $roleName,
                    'role_code' => $roleCode,
                ],
                // ✅ Chỉ merge thêm nếu là therapist
                (strtolower($roleName) === 'therapist') ? [
                    'locations' => $locations,
                ] : []
            ),
            'role_permissions' => $permissions,
        ]);
    }

    /**
     * Get authenticated user info with permissions
     */
    public function getMe(Request $request)
    {
        try {
            $user = JWTAuth::parseToken()->authenticate();
            
            if (!$user) {
                return response()->json(['error' => 'User not found'], 404);
            }

            $locations = [];
            $permissions = [];

            if ($user instanceof EmployeeProfile) {
                $user->loadMissing(['role2']);

                // if (strtolower($user->role2?->name) === 'therapist') {
                //     $user->loadMissing('locations');
                //     $locations = $user->locations->map(function ($loc) {
                //         return [
                //             'id'   => $loc->id,
                //             'name' => $loc->name,
                //         ];
                //     })->values();
                // }

                // Get permissions from employee profile through user_id   
                try {
                    $permissionsResponse = $this->adminService->getUserPermissions($user->id);
                    if ($permissionsResponse && isset($permissionsResponse['data'])) {
                        $permissions = $permissionsResponse['data'];
                    }
                } catch (\Exception $e) {
                    \Log::error('Failed to fetch permissions for user_id: ' . $user->id, ['error' => $e->getMessage()]);
                }
            } else {
                // Admin có roleUuid cố định
                $roleUuid = 'b255ab7a-9768-11f0-8f89-bc24110477f7'; // admin role_uuid
                if ($roleUuid) {
                    try {
                        $permissionsResponse = $this->adminService->getRolePermissions($roleUuid);
                        if ($permissionsResponse && isset($permissionsResponse['data'])) {
                            $permissions = $permissionsResponse['data'];
                        }
                    } catch (\Exception $e) {
                        \Log::error('Failed to fetch permissions for role_uuid: ' . $roleUuid, ['error' => $e->getMessage()]);
                    }
                }                
            }

            // Enrich permissions with active_page at level 1 (support both shapes)
            if (is_array($permissions)) {
                if (isset($permissions['permissions']) && is_array($permissions['permissions'])) {
                    $permissions['permissions'] = $this->addActivePageAtLevel1($permissions['permissions']);
                } elseif (isset($permissions['data']['permissions']) && is_array($permissions['data']['permissions'])) {
                    $permissions['data']['permissions'] = $this->addActivePageAtLevel1($permissions['data']['permissions']);
                }
            }

            // Get role name and code
            if ($user instanceof EmployeeProfile) {
                $roleName = $user->role2?->name;
                $roleCode = $user->role2?->code;
            } else {
                // For Admin, get role from JWT payload
                $payload = JWTAuth::parseToken()->getPayload();
                $roleName = $payload->get('role') ?? 'admin';
                $roleCode = strtolower(str_replace(' ', '_', $roleName));
            }
            
            return response()->json([
                'user' => array_merge(
                    [
                        'id'   => $user->id,
                        'name' => $user->name ?? $user->first_name . ' ' . $user->last_name,
                        'role' => $roleName,
                        'role_code' => $roleCode,
                    ],
                    // Only add locations if therapist
                    (strtolower($roleName) === 'therapist') ? [
                        'locations' => $locations,
                    ] : []
                ),
                'permissions' => $permissions,
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => 'Token is invalid'], 401);
        }
    }

    /**
     * Map old numeric role_id to UUID for admin-service
     */
    private function mapOldRoleIdToUuid($oldRoleId)
    {
        $roleMappings = [
            '1' => 'b255ab10-9768-11f0-8f89-bc24110477f7', // therapist -> Therapist/Artist
            '2' => 'b255c459-9768-11f0-8f89-bc24110477f7', // sale -> Salesperson (VN)
            '3' => 'b255a9af-9768-11f0-8f89-bc24110477f7', // admin -> Admin
            '15' => 'b255aa33-9768-11f0-8f89-bc24110477f7', // salon-manager -> Salon Manager
            '16' => 'b255aaa1-9768-11f0-8f89-bc24110477f7', // receptionist -> Receptionist
        ];

        return $roleMappings[$oldRoleId] ?? null;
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
}
