<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Tymon\JWTAuth\Facades\JWTAuth;
use App\Models\Admin;
use App\Models\EmployeeProfile;
use App\Models\EmployeeLocation;
use App\Models\Location;
use App\Models\Role2;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PermissionController extends Controller
{
    protected $adminService;

    public function __construct(AdminService $adminService)
    {
        $this->adminService = $adminService;
    }

    /**
     * Get permissions from JWT token
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     * 
     * @api {get} /api/auth/permissions Get User Permissions
     * @apiName GetPermissions
     * @apiGroup Auth
     * @apiDescription Get user permissions by parsing JWT token
     * 
     * @apiHeader {String} Authorization Bearer {jwt_token}
     * 
     * @apiSuccess {Boolean} success Success status
     * @apiSuccess {Object} permissions User permissions object
     * @apiSuccess {Object} user User information
     * @apiSuccess {String} user.id User ID
     * @apiSuccess {String} user.name User name
     * @apiSuccess {String} user.role_name User role name
     * @apiSuccess {String} user.role_code User role code
     * @apiSuccess {String} user.type User type (employee/admin)
     * 
     * @apiError {String} error Error message
     * @apiError {String} message Detailed error message
     * 
     * @apiErrorExample {json} Error-Response:
     *     HTTP/1.1 401 Unauthorized
     *     {
     *       "error": "Token expired",
     *       "message": "JWT token has expired"
     *     }
     */
    public function getPermissions(Request $request)
    {
        try {
            // Parse JWT token and get user
            $user = JWTAuth::parseToken()->authenticate();
            
            if (!$user) {
                return response()->json([
                    'error' => 'User not found',
                    'message' => 'Invalid token or user not found'
                ], 404);
            }

            $permissions = [];

            if ($user instanceof EmployeeProfile) {
                $user->loadMissing(['role', 'role2']);

                // Get permissions from user_permissions_2 via employee id
                try {
                    $permissionsResponse = $this->adminService->getUserPermissions($user->id);
                  

                    // Normalize response
                    if ($permissionsResponse && isset($permissionsResponse['data']['permissions'])) {
                        $permissions = $permissionsResponse['data']['permissions'];
                    } elseif ($permissionsResponse && isset($permissionsResponse['data'])) {
                        $permissions = $permissionsResponse['data'];
                    } else {
                        $permissions = ['*'];
                    }
                } catch (\Exception $e) {
                    \Log::error('Failed to fetch permissions for user_id: ' . $user->id, ['error' => $e->getMessage()]);
                    return response()->json([
                        'error' => 'Failed to fetch permissions',
                        'message' => 'Unable to retrieve user permissions'
                    ], 500);
                }
            } else {
                // Admin có roleUuid cố định
                // $roleUuid = 'b255ab7a-9768-11f0-8f89-bc24110477f7';
                try {
                    $permissionsResponse = $this->adminService->getUserPermissions($user->id);
                   

                    // Normalize response
                    if ($permissionsResponse && isset($permissionsResponse['data']['permissions'])) {
                        $permissions = $permissionsResponse['data']['permissions'];
                    } elseif ($permissionsResponse && isset($permissionsResponse['data'])) {
                        $permissions = $permissionsResponse['data'];
                    } else {
                        $permissions = ['*'];
                    }
                } catch (\Exception $e) {
                    \Log::error('Failed to fetch permissions for admin role_uuid: ' . $roleUuid, ['error' => $e->getMessage()]);
                    $permissions = ['*']; // fallback nếu có lỗi
                }
            }

            // Ensure active_page at level 1 for UI consumption
            if (is_array($permissions)) {
                $permissions = $this->addActivePageAtLevel1($permissions);
            }

            // Get user locations from employee_location table
            $userLocations = [];
            $brandId = $request->header('X-Tenant-ID') ?? ($user instanceof EmployeeProfile ? $user->tenant_id : null);
            if ($brandId && $user->id) {
                try {
                    // Query employee_locations table directly to get location_ids by therapist_id and brand_id
                    $assignedLocationIds = DB::table('employee_locations')
                        ->where('therapist_id', $user->id)
                        ->where('brand_id', $brandId)
                        ->pluck('location_id')
                        ->unique()
                        ->filter()
                        ->values()
                        ->toArray();

                    if (!empty($assignedLocationIds)) {
                        $locations = Location::withoutGlobalScope('tenant')
                            ->whereIn('id', $assignedLocationIds)
                            ->get();

                        $userLocations = $locations->map(function ($location) {
                            return [
                                'id' => $location->id,
                                'name' => $location->name,
                                'brand_id' => $location->brand_id ?? $location->tenant_id,
                                'address' => $location->address ?? [],
                                'contact' => $location->contact ?? [],
                                'business_hours' => $location->business_hours ?? [],
                                'status' => $location->status ?? 'ACTIVE',
                                'created_at' => $location->created_at?->toIso8601String(),
                                'updated_at' => $location->updated_at?->toIso8601String(),
                                'timezone' => $location->timezone ?? null,
                                'lat' => $location->lat ?? null,
                                'long' => $location->long ?? null,
                            ];
                        })->values()->toArray();
                    }
                } catch (\Exception $e) {
                    \Log::error('Failed to fetch user locations', [
                        'user_id' => $user->id,
                        'brand_id' => $brandId,
                        'error' => $e->getMessage()
                    ]);
                }
            }

            return response()->json([
                'success' => true,
                'permissions' => $permissions,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name ?? $user->first_name . ' ' . $user->last_name,
                    'role_name' => $user instanceof EmployeeProfile ? $user->role2?->name : 'BOD',
                    'role_code' => $user instanceof EmployeeProfile ? $user->role2?->code : 'bod',
                    // 'type' => $user instanceof EmployeeProfile ? 'employee' : 'admin'
                ],
                'user_locations' => $userLocations
            ]);

        } catch (\Tymon\JWTAuth\Exceptions\TokenExpiredException $e) {
            return response()->json([
                'error' => 'Token expired',
                'message' => 'JWT token has expired'
            ], 401);
        } catch (\Tymon\JWTAuth\Exceptions\TokenInvalidException $e) {
            return response()->json([
                'error' => 'Token invalid',
                'message' => 'JWT token is invalid'
            ], 401);
        } catch (\Tymon\JWTAuth\Exceptions\JWTException $e) {
            return response()->json([
                'error' => 'Token error',
                'message' => 'JWT token error: ' . $e->getMessage()
            ], 401);
        } catch (\Exception $e) {
            \Log::error('PermissionController error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'error' => 'Internal server error',
                'message' => 'An unexpected error occurred'
            ], 500);
        }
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