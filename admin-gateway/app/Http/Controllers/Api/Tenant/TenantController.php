<?php

namespace App\Http\Controllers\Api\Tenant;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\EmployeeProfile;
use Eds\EdsPackage\Models\Tenant;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Support\Facades\Log;
use App\Services\ImageUploadService;
use Illuminate\Http\JsonResponse;
use App\Models\Role2;
use App\Models\Location;
use Illuminate\Support\Facades\DB;
use Eds\EdsPackage\Services\UserService as EdsUserService;
use Tymon\JWTAuth\Facades\JWTAuth;

class TenantController extends Controller
{
    /**
     * Lấy danh sách tenant theo domain (sử dụng service)
     */
    public function getAllTenants(Request $request): JsonResponse
    {
        try {
            // Lấy access token từ request
            $token = $request->bearerToken();
            
            if ($token) {
                try {
                    // Parse token để lấy user
                    $user = JWTAuth::parseToken()->authenticate();
                    
                    // Kiểm tra nếu là Admin
                    if ($user instanceof Admin && $user->tenant_id) {
                        // Lấy tenant theo tenant_id của admin
                        $tenant = Tenant::find($user->tenant_id);
                        
                        if ($tenant && $tenant->is_trial == 1) {
                            // Nếu is_trial = 1, chỉ trả về đúng 1 tenant đó
                            return response()->json([
                                [
                                    'tenant_id' => $tenant->id,
                                    'name' => $tenant->name
                                ]
                            ]);
                        }
                    }
                } catch (\Exception $e) {
                    // Nếu parse token lỗi, tiếp tục logic mặc định
                    Log::debug('Failed to parse token in getAllTenants: ' . $e->getMessage());
                }
            }
            
            // Logic mặc định: trả về tất cả tenants với is_trial = false
            $tenants = Tenant::select('id as tenant_id', 'name')
                ->where('is_trial', false)
                ->orderBy('name')
                ->get();
                
            return response()->json($tenants);
        } catch (\Exception $e) {
            Log::error('getAllTenants error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Failed to retrieve tenants'
            ], 500);
        }
    }
    
    public function getAllUsers(Request $request): JsonResponse
    {
    $roleFilter = strtolower($request->query('role', ''));
    $userId     = $request->query('user_id');

    // 0. Nếu có user_id thì lấy tenants do user đó quản lý
    if ($userId) {
        $user = EmployeeProfile::with('tenants:id')
            ->find($userId)
            ?? Admin::with('tenants:id')
            ->find($userId);

        if (! $user) {
            return response()->json(['error' => 'User không tồn tại'], 404);
        }

        $tenantIds = $user->tenants->pluck('id')->all();
        if (empty($tenantIds)) {
            return response()->json([], 200); // user chưa quản lý tenant nào
        }
    }
    // 0b. Nếu không có user_id, fallback lấy tenant hiện tại hoặc tất cả tenants
    else {
        $currentTenant = \Eds\EdsPackage\Models\Tenant::current();
        if (! $currentTenant) {
            $tenantIds = \Eds\EdsPackage\Models\Tenant::pluck('id')->toArray();
        } else {
            $tenantIds = [$currentTenant->id];
        }
    }

    // Helper: lấy employees theo role (case-insensitive) + filter theo tenantIds qua pivot
    $getEmployeesByRole = function (string $roleName) use ($tenantIds) {
        $lowerRole = strtolower($roleName);
        $role = Role2::query()->whereRaw('LOWER(code) = ?', [$lowerRole])->orWhereRaw('LOWER(name) = ?', [$lowerRole])->first(['id','name','code']);

        $query = EmployeeProfile::withoutGlobalScopes()->with(['tenants:id,name', 'role2:id,name,code'])
            ->where(function ($q) use ($role, $lowerRole) {
                if ($role) {
                    // Match theo new_role_id
                    $q->where('employee_profiles.new_role_id', $role->id);
                }
                // Fallback: match theo tên role ở bảng roles_2 (quan hệ role2)
                $q->orWhereHas('role2', fn($r) =>
                    $r->whereRaw('LOWER(code) = ?', [$lowerRole])->orWhereRaw('LOWER(name) = ?', [$lowerRole])
                );
                // Fallback: match role qua pivot tenant_user.role
                $q->orWhereHas('tenants', fn($t) =>
                    $t->whereRaw('LOWER(tenant_user.role) = ?', [$lowerRole])
                );
            })
            // 🔑 Filter theo tenant: qua pivot HOẶC trực tiếp theo employee_profiles.tenant_id
            ->where(function ($tq) use ($tenantIds) {
                $tq->whereHas('tenants', fn($t) => $t->whereIn('tenants.id', $tenantIds))
                   ->orWhereIn('employee_profiles.tenant_id', $tenantIds);
            })
            ->whereNull('employee_profiles.deleted_at');

        $edsUserSvc = new EdsUserService();
        $employees = $query->get();
        
        // Load all tenant_user records for these employees and tenants
        $employeeIds = $employees->pluck('id')->toArray();
        $tenantUserMap = \App\Models\TenantUser::whereIn('user_id', $employeeIds)
            ->whereIn('tenant_id', $tenantIds)
            ->get()
            ->groupBy(function($item) {
                return $item->user_id . '_' . $item->tenant_id;
            });
        
        return $employees->map(function ($emp) use ($role, $lowerRole, $edsUserSvc, $tenantUserMap) {
            // Compute kpi_active per-tenant for sale role only
            $tenantsArr = $emp->tenants->map(function ($t) use ($emp, $tenantUserMap) {
                $key = $emp->id . '_' . $t->id;
                $tenantUser = $tenantUserMap->get($key)?->first();
                $kpiActive = $tenantUser ? (bool) $tenantUser->kpi_status : false;
                
                return [
                    'id'         => $t->id,
                    'name'       => $t->name,
                    'kpi_active' => $kpiActive,
                ];
            })->values()->all();
                return [
                    'id'         => $emp->id,
                    'first_name' => $emp->first_name,
                    'last_name'  => $emp->last_name,
                    'email'      => $emp->email,
                    'role'       => $emp->role2 ? $emp->role2->name : $lowerRole,
                    'tenants'    => $tenantsArr,
                    'active' => $emp -> status
                ];
            })->values()->all();
    };

    // 2. Lấy admins kèm tenants, filter theo tenantIds
    $admins = Admin::with('tenants:id,name')
        ->whereHas('tenants', fn($q) =>
            $q->whereIn('id', $tenantIds)
        )
        ->get()
        ->map(fn($admin) => [
            'id'         => $admin->id,
            'first_name' => $admin->name,
            'last_name'  => '',
            'email'      => $admin->email,
            'role'       => 'admin',
            'tenants'    => $admin->tenants->map(fn($t) => [
                'id'   => $t->id,
                'name' => $t->name,
            ])->values()->all(),
        ]);

    // 3. Áp filter role động
    if ($roleFilter === 'admin') {
        $allUsers = collect($admins);
    } elseif ($roleFilter !== '') {
        $allUsers = collect($getEmployeesByRole($roleFilter));
    } else {
        // Mặc định: lấy tất cả employees (trừ therapist) + admins
        $allEmployees = EmployeeProfile::withoutGlobalScopes()
            ->with(['tenants:id,name', 'role2:id,name,code'])
            ->where(function ($tq) use ($tenantIds) {
                $tq->whereHas('tenants', fn($t) => $t->whereIn('tenants.id', $tenantIds))
                   ->orWhereIn('employee_profiles.tenant_id', $tenantIds);
            })
            ->whereNull('employee_profiles.deleted_at')
            ->whereDoesntHave('role2', function($q) {
                $q->whereRaw('LOWER(code) = ?', ['therapist'])->orWhereRaw('LOWER(name) = ?', ['therapist']);
            })
            ->get();
        
        // Load all tenant_user records for these employees and tenants
        $employeeIds = $allEmployees->pluck('id')->toArray();
        $tenantUserMap = \App\Models\TenantUser::whereIn('user_id', $employeeIds)
            ->whereIn('tenant_id', $tenantIds)
            ->get()
            ->groupBy(function($item) {
                return $item->user_id . '_' . $item->tenant_id;
            });
        
        $allEmployees = $allEmployees->map(function ($emp) use ($tenantUserMap) {
            return [
                'id'         => $emp->id,
                'first_name' => $emp->first_name,
                'last_name'  => $emp->last_name,
                'email'      => $emp->email,
                'role'       => $emp->role2 ? $emp->role2->name : 'unknown',
                'tenants'    => $emp->tenants->map(function ($t) use ($emp, $tenantUserMap) {
                    $key = $emp->id . '_' . $t->id;
                    $tenantUser = $tenantUserMap->get($key)?->first();
                    $kpiActive = $tenantUser ? (bool) $tenantUser->kpi_status : false;
                    
                    return [
                        'id'         => $t->id,
                        'name'       => $t->name,
                        'kpi_active' => $kpiActive,
                    ];
                })->values()->all(),
            ];
        });
        
        $allUsers = $allEmployees->merge($admins);
    }

    // 4. Trả về JSON
    return response()->json($allUsers->values(), 200);
}



    public function getTenantByDomain(Request $request)
    {

        $tenantId = $request->input('tenant_focus');

        if ($tenantId) {
            $tenant = \Eds\EdsPackage\Models\Tenant::where('id', $tenantId)
                ->whereNull('deleted_at')
                ->first();

            if ($tenant) {
                return response()->json([
                    'id' => $tenant->id,
                    'name' => $tenant->name,
                    'address' => $tenant->address,
                    'logo' => $tenant->logo,
                    'phone_number' => $tenant->phone_number,
                    'email' => $tenant->email,
                    'website' => $tenant->website,
                    'endpoind_admin' => $tenant->endpoind_admin,
                    'endpoind_user' => $tenant->endpoind_user,
                    'deposit' => $tenant->deposit,  
                    'description' => $tenant->description,
                    'image_qr' => $tenant->image_qr,
                    'qr_payment' => $tenant->qr_payment,
                    'bank_info' => $tenant->bank_info,
                    'currency' => $tenant->currency,
                 
                   // 'domain' => $tenant->domain, 
                    // 'stripekey' => $tenant->stripekey,
                    // 'status ' => $tenant->status ,
                    // 'fb_page' => $tenant->fb_page,
                    // 'toc' => $tenant->toc,
                    // 'pac' => $tenant->pac,
                    // 'stripe_card_fee' => $tenant->stripe_card_fee,
                    // 'stripe_aferpay_fee' => $tenant->stripe_aferpay_fee,
                ]);
            }
        }


        $tenant = \Eds\EdsPackage\Models\Tenant::current();

        if ($tenant) {
            return response()->json([
                'id' => $tenant->id,
                'name' => $tenant->name,
                'address' => $tenant->address,
                'logo' => $tenant->logo,
                'phone_number' => $tenant->phone_number,
                'email' => $tenant->email,
                'website' => $tenant->website,
                'endpoind_admin' => $tenant->endpoind_admin,
                'endpoind_user' => $tenant->endpoind_user,
                'deposit' => $tenant->deposit,
                'description' => $tenant->description,
                'image_qr' => $tenant->image_qr,
                'qr_payment' => $tenant->qr_payment,
                'bank_info' => $tenant->bank_info,
                'currency' => $tenant->currency,
                // 'domain' => $tenant->domain,
                // 'stripe_card_fee' => $tenant->stripe_card_fee,
                // 'strip_aferpay_fee' => $tenant->stripe_afterpay_fee,
                // 'fb_page' => $tenant->fb_page,
                // 'stripekey' => $tenant->stripekey,
                // 'toc' => $tenant->toc,
                // 'pac' => $tenant->pac,
            ]);
        }


        return response()->json(['error' => 'Tenant not found'], 404);
    }

    /**
     * Gán một hoặc nhiều tenant kèm role cho Admin
     */
    public function attachSale(Request $request, EmployeeProfile $sale)
    {
        try {
            $data = $request->validate([
                'tenant_ids'   => 'required|array',
                'tenant_ids.*' => 'exists:tenants,id',
            ]);

            // Prepare [tenant_id => ['role'=>'sale'], ...]
            $sync = collect($data['tenant_ids'])
                ->mapWithKeys(fn($id) => [
                    $id => ['role' => 'sale']
                ])->toArray();

            $sale->tenants()->syncWithoutDetaching($sync);

            return response()->json([
                'message'    => 'Đã gán tenant cho sale (role=sale)',
                'tenant_ids' => $data['tenant_ids'],
                'sale_id'    => $sale->id,
            ], 200);
        } catch (\Exception $e) {
            Log::error('attachSale error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Lỗi khi gán tenant cho sale: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Bỏ gán một tenant khỏi sale
     * DELETE /sale/{sale}/tenants/{tenant}
     */
    public function detachSale(EmployeeProfile $sale, string $tenant)
    {
        try {
            $sale->tenants()->detach([$tenant]);

            return response()->json([
                'message'   => 'Đã bỏ gán tenant khỏi sale',
                'tenant_id' => $tenant,
                'sale_id'   => $sale->id,
            ], 200);
        } catch (\Exception $e) {
            Log::error('detachSale error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Lỗi khi bỏ gán tenant khỏi sale: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Gán một hoặc nhiều tenant cho admin (role = 'admin')
     * POST /admin/{admin}/tenants
     * Body: { "tenant_ids": ["uuid1","uuid2",...] }
     */
    public function attachAdmin(Request $request, Admin $admin)
    {
        try {
            $data = $request->validate([
                'tenant_ids'   => 'required|array',
                'tenant_ids.*' => 'exists:tenants,id',
            ]);

            $sync = collect($data['tenant_ids'])
                ->mapWithKeys(fn($id) => [
                    $id => ['role' => 'admin']
                ])->toArray();

            $admin->tenants()->syncWithoutDetaching($sync);

            return response()->json([
                'message'    => 'Đã gán tenant cho admin (role=admin)',
                'tenant_ids' => $data['tenant_ids'],
                'admin_id'   => $admin->id,
            ], 200);
        } catch (\Exception $e) {
            Log::error('attachAdmin error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Lỗi khi gán tenant cho admin: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Bỏ gán một tenant khỏi admin
     * DELETE /admin/{admin}/tenants/{tenant}
     */
    public function detachAdmin(Admin $admin, string $tenant)
    {
        try {
            $admin->tenants()->detach([$tenant]);

            return response()->json([
                'message'   => 'Đã bỏ gán tenant khỏi admin',
                'tenant_id' => $tenant,
                'admin_id'  => $admin->id,
            ], 200);
        } catch (\Exception $e) {
            Log::error('detachAdmin error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Lỗi khi bỏ gán tenant khỏi admin: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Liệt kê tenants kèm role của user hiện tại
     */
    public function index(Request $request)
    {
        try {
            // 1. Load user + tenants
            if ($request->has('user_id')) {
                $userId = $request->get('user_id');
                $user = Admin::withoutGlobalScopes()->find($userId)
                    ?? EmployeeProfile::withoutGlobalScopes()->find($userId);
                if (! $user) {
                    return response()->json(['error' => 'User not found'], 404);
                }
            } else {
                $user = $request->user();
            }

            // Load tenants relationship without global scopes
            $user->load(['tenants' => function ($query) {
                $query->withoutGlobalScopes();
            }]);

            // If employee has no tenants in pivot table, use tenant_id directly
            if ($user->tenants->isEmpty() && $user instanceof EmployeeProfile && $user->tenant_id) {
                $tenant = \Eds\EdsPackage\Models\Tenant::withoutGlobalScopes()->find($user->tenant_id);
                if ($tenant) {
                    $user->setRelation('tenants', collect([$tenant]));
                }
            }

            $tenantIds = $user->tenants->pluck('id')->all();
            $locationsByTenant = Location::withoutGlobalScopes()
                ->whereIn('tenant_id', $tenantIds)
                ->get()
                ->groupBy('tenant_id');

            // 4. Build kết quả, trả full array của từng Location
            $result = $user->tenants->map(function ($t) use ($locationsByTenant) {
                $locs = $locationsByTenant->get($t->id, collect());
                return [
                    'tenant_id' => $t->id,
                'domain'      => $t->domain,
       'name'      => $t->name,
       'status'      => $t->status,
       'is_trial'      => true,
       'description'      => $t->description,
                    'role'      => $t->pivot->role ?? null,
                    'logo'      => $t->logo,
                    'currency'  => $t->currency,
                    'locations' => $locs
                  
                        ->map(fn($loc) => $loc->toArray())
                        ->values()
                        ->all(),
                ];
            });


            return response()->json($result, 200);
        } catch (\Exception $e) {
            Log::error('index (me/tenants) error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Lỗi khi lấy danh sách tenant: ' . $e->getMessage()
            ], 500);
        }
    }





    /**
     * Cập nhật thông tin Tenant dựa trên tenant_focus từ request
     */
    public function updateTenantByDomain(Request $request)
    {
        try {
            // 1. Bắt tenant_focus từ request
            $tenantId = $request->input('tenant_focus');
            if (! $tenantId) {
                return response()->json(['error' => 'Tenant focus missing'], 400);
            }

            // 2. Tìm Tenant (chưa xóa)
            $tenant = Tenant::where('id', $tenantId)
                ->whereNull('deleted_at')
                ->first();

            if (! $tenant) {
                return response()->json(['error' => 'Tenant not found'], 404);
            }

            // 4. Các trường cho phép update (mass assignment)
            $fieldsToUpdate = [
                'name',
                'address',
                'phone_number',
                'logo',
                'email',
                'website',
                'domain',
	            'status',
                'description',
                'stripekey',
                'toc',
                'pac',
                'fb_api_key',
                'fb_api_client_id',
                'fb_page',
                'endpoind_admin',
                'endpoind_user',
            ];

            // 5. Lấy tất cả giá trị hợp lệ từ payload (JSON hoặc form-data)
            $updateData = $request->only($fieldsToUpdate);

            // 6. Fill và save (dù $updateData chỉ có 1 trường hoặc rỗng)
            if (! empty($updateData)) {
                $tenant->fill($updateData);
            }
            $tenant->save();

            // 7. Trả về response thành công
            return response()->json([
                'message' => 'Tenant updated successfully',
                'tenant'  => $tenant,
            ], 200);
        } catch (\Exception $e) {
            Log::error('updateTenantByDomain error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Lỗi khi cập nhật tenant: ' . $e->getMessage()
            ], 500);
        }
    }
    public function show(string $id): JsonResponse
    {
        try {
            $tenant = Tenant::findOrFail($id);

            return response()->json([
                'id' => $tenant->id,
                'name' => $tenant->name,
                'address' => $tenant->address,
                'logo' => $tenant->logo,
                'phone_number' => $tenant->phone_number,
                'email' => $tenant->email,
                'website' => $tenant->website,
                'endpoind_admin' => $tenant->endpoind_admin,
                'endpoind_user' => $tenant->endpoind_user,
                'deposit' => $tenant->deposit,  
                'description' => $tenant->description,
                'image_qr' => $tenant->image_qr,
                'qr_payment' => $tenant->qr_payment,
                'bank_info' => $tenant->bank_info,
                'currency' => $tenant->currency,
                // 'domain' => $tenant->domain, 
                // 'stripekey' => $tenant->stripekey,
                // 'status ' => $tenant->status ,
                // 'fb_page' => $tenant->fb_page,
                // 'toc' => $tenant->toc,
                // 'pac' => $tenant->pac,
                // 'stripe_card_fee' => $tenant->stripe_card_fee,
                // 'stripe_aferpay_fee' => $tenant->stripe_aferpay_fee,
            ]);
        } catch (\Exception $e) {
            Log::error('show tenant error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Không tìm thấy tenant hoặc có lỗi xảy ra'
            ], 404);
        }
    }

    /**
     * Cập nhật thông tin tenant
     * PUT /api/tenant-management/{id}
     */
    public function update(Request $request, string $id): JsonResponse
    {
        try {
            // 1. Tìm tenant theo ID
            $tenant = Tenant::where('id', $id)
                ->whereNull('deleted_at')
                ->first();

            if (!$tenant) {
                return response()->json(['error' => 'Tenant không tồn tại'], 404);
            }

            // 2. Lấy dữ liệu từ request (không validate)
            $validatedData = $request->only([
                'name',
                'address', 
                'phone_number',
                'email',
                'website',
                'domain',
                'status',
                'description',
                'fb_page',
                'endpoind_admin',
                'endpoind_user',
                'stripe_card_fee',
                'stripe_afterpay_fee',
                'deposit',
                'logo',
                'image_qr',
                'qr_payment',
                'bank_info',
                'currency',
            ]);

            // 3. Xử lý upload logo nếu có
            if ($request->hasFile('logo') && $request->file('logo')->isValid()) {
                // Upload file logo mới
                $imageService = new ImageUploadService();
                $validatedData['logo'] = $imageService->uploadFile($request->file('logo'), 'tenant/logos');
            } elseif ($request->has('logo') && !empty($request->input('logo'))) {
                // Cập nhật logo từ URL string (nếu có trong request)
                $validatedData['logo'] = $request->input('logo');
            }
            // Xử lý upload image_qr nếu có
            if ($request->hasFile('image_qr') && $request->file('image_qr')->isValid()) {
                // Upload file image_qr mới (form-data với file)
                $imageService = new ImageUploadService();
                $validatedData['image_qr'] = $imageService->uploadFile($request->file('image_qr'), 'tenant/images');
            } else {
                // Xử lý image_qr từ JSON hoặc form-data (string)
                // Nếu đã có trong validatedData từ $request->only(), giữ nguyên
                // Nếu chưa có, thử lấy từ request
                if (!isset($validatedData['image_qr']) || empty($validatedData['image_qr'])) {
                    $imageQrValue = $request->input('image_qr');
                    if (!empty($imageQrValue)) {
                        $validatedData['image_qr'] = $imageQrValue;
                    }
                }
            }
            
            // Xử lý upload qr_payment nếu có
            if ($request->hasFile('qr_payment') && $request->file('qr_payment')->isValid()) {
                // Upload file qr_payment mới (form-data với file)
                $imageService = new ImageUploadService();
                $validatedData['qr_payment'] = $imageService->uploadFile($request->file('qr_payment'), 'tenant/qr-payment');
            } else {
                // Xử lý qr_payment từ JSON hoặc form-data (string)
                // Nếu đã có trong validatedData từ $request->only(), giữ nguyên
                // Nếu chưa có, thử lấy từ request
                if (!isset($validatedData['qr_payment']) || empty($validatedData['qr_payment'])) {
                    $qrPaymentValue = $request->input('qr_payment');
                    if (!empty($qrPaymentValue)) {
                        $validatedData['qr_payment'] = $qrPaymentValue;
                    }
                }
            }

            // 4. Cập nhật thông tin tenant
            $tenant->fill($validatedData);
            $tenant->save();

            // 5. Trả về response thành công (không bao gồm các trường nhạy cảm)
            $responseData = [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'address' => $tenant->address,
                'logo' => $tenant->logo,
                'phone_number' => $tenant->phone_number,
                'email' => $tenant->email,
                'website' => $tenant->website,
                'domain' => $tenant->domain,
                'status' => $tenant->status,
                'description' => $tenant->description,
                'fb_page' => $tenant->fb_page,
                'endpoind_admin' => $tenant->endpoind_admin,
                'endpoind_user' => $tenant->endpoind_user,
                'stripe_card_fee' => $tenant->stripe_card_fee,
                'stripe_afterpay_fee' => $tenant->stripe_afterpay_fee,
                'deposit' => $tenant->deposit,
                'updated_at' => $tenant->updated_at,
                'image_qr' => $tenant->image_qr,
                'qr_payment' => $tenant->qr_payment,
                'bank_info' => $tenant->bank_info,
                'currency' => $tenant->currency,
            ];

            return response()->json([
                'message' => 'Tenant đã được cập nhật thành công',
                'data' => $responseData
            ], 200);

        } catch (\Exception $e) {
            Log::error('update tenant error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Lỗi khi cập nhật tenant: ' . $e->getMessage()
            ], 500);
        }
    }
}
