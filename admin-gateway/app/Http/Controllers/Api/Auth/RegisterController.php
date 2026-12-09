<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\CustomerProfile;
use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use App\Models\EmployeeProfile;
use Illuminate\Support\Str;
use Eds\EdsPackage\Http\Controllers\BaseController;
use Tymon\JWTAuth\Facades\JWTAuth;
use Illuminate\Support\Facades\Log;

class RegisterController extends BaseController
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(RegisterRequest $request)
    {
        DB::beginTransaction();

        
        $hashRandom = Str::random(6);
        $combinedString =  $hashRandom . '.' . $request->password;
        $hashedPassword = Hash::make($combinedString);

        // ✅ Tạo user kèm tenant_id
        $user = Admin::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => $hashedPassword,
            'status' => 'ACTIVE',
            'hash' => $hashRandom,
            'tenant_id' => $request->tenant_id // <-- Thêm tenant_id từ request
        ]);

        Auth::login($user);
        $token = JWTAuth::fromUser($user);
        DB::commit();

        $data = [
            'message' => 'User registered and logged in successfully',
            'user' => $user,
            'token' => $token,
        ];

        return $this->response($data);
    }
  public function resetPassword(Request $request)
    {
        try {
            // 1. Validate đầu vào
            $data = $request->validate([
                'new_password' => 'required|string|min:8',
                'user_id'      => 'nullable|uuid',
            ]);

            // 2. Xác định user_id
            $userId = $data['user_id'] ?? Auth::id();
            Log::info('[resetPassword] determined user_id', ['user_id' => $userId]);

            if (! $userId) {
                Log::warning('[resetPassword] no user_id and not authenticated');
                return response()->json(['message' => 'Unauthenticated', 'code' => 401], 401);
            }

            // 3. Bỏ tenant‐scope và tìm user
            Log::debug('[resetPassword] fetching Admin without tenant-scope', ['admin_id' => $userId]);
            $user = Admin::withoutGlobalScopes() // hoặc withoutGlobalScope(TenantScope::class)
                         ->find($userId);
 $userType = 'admin';
        if (! $user) {
            Log::info('[resetPassword] user not found in Admin, fallback to EmployeeProfile');
            $user = EmployeeProfile::withoutGlobalScopes()->find($userId);
            $userType = 'employee_profile';
        }

            if (! $user) {
            Log::error('[resetPassword] user not found in both Admin and EmployeeProfile', ['user_id' => $userId]);
            return response()->json(['message' => 'user_not_found', 'code' => 404], 404);
        }

            // 4. Sinh hashRandom mới và hash password
            $hashRandom     = Str::random(6);
            $combinedString = $hashRandom . '.' . $data['new_password'];
            $hashedPassword = Hash::make($combinedString);
            Log::debug('[resetPassword] new hash/password generated', [
                'hashRandom' => $hashRandom,
            ]);

            // 5. Cập nhật và save
            $user->password = $hashedPassword;
            $user->hash     = $hashRandom;
            $user->save();
            Log::info('[resetPassword] password saved successfully', ['admin_id' => $userId]);

            return response()->json([
                'message' => 'password_reset_successfully',
                'code'    => 200,
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            // Để Laravel tự quay ra 422 với error details
            Log::warning('[resetPassword] validation failed', [
                'errors'  => $e->errors(),
                'payload' => $request->all(),
            ]);
            throw $e;

        } catch (\Throwable $e) {
            // Log chi tiết để debug
            Log::error('[resetPassword] unexpected error', [
                'message' => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
                'payload' => $request->all(),
            ]);

            return response()->json([
                'message' => 'password_reset_failed',
                'code'    => 500,
            ], 500);
        }
    }

    public function changePassword(Request $request)
    {
        try {
            $data = $request->validate([
                'old_password'         => 'required|string',
                'new_password'         => 'required|string|min:8',
                'confirm_new_password' => 'required|string|same:new_password',
            ]);

            if ($data['new_password'] === $data['old_password']) {
                return response()->json(['message' => 'new_password_same_as_old', 'code' => 400], 400);
            }

            $user = JWTAuth::parseToken()->authenticate();

            if (! $user) {
                Log::warning('[changePassword] unauthenticated request');
                return response()->json(['message' => 'unauthenticated', 'code' => 401], 401);
            }

            $currentHash = $user->hash ?? null;
            if (! $currentHash || ! Hash::check($currentHash . '.' . $data['old_password'], $user->password)) {
                Log::warning('[changePassword] old password incorrect', ['user_id' => $user->id ?? null]);
                return response()->json(['message' => 'old_password_incorrect', 'code' => 400], 400);
            }

            $hashRandom     = Str::random(6);
            $combinedString = $hashRandom . '.' . $data['new_password'];

            $user->password = Hash::make($combinedString);
            $user->hash     = $hashRandom;
            $user->save();

            Log::info('[changePassword] password updated successfully', ['user_id' => $user->id]);

            return response()->json([
                'message' => 'password_changed_successfully',
                'code'    => 200,
            ], 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::warning('[changePassword] validation failed', [
                'errors'  => $e->errors(),
                'payload' => $request->all(),
            ]);
            throw $e;
        } catch (\Throwable $e) {
            Log::error('[changePassword] unexpected error', [
                'message' => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
                'payload' => $request->all(),
            ]);

            return response()->json([
                'message' => 'password_change_failed',
                'code'    => 500,
            ], 500);
        }
    }


    public function updateProfile(Request $request)
    {
        try {
            // 1. Validate input
            $data = $request->validate([
                'user_id'    => 'nullable|uuid',
                'name'       => 'nullable|string|max:255',   // map -> first_name nếu employee_profile
                'last_name'  => 'nullable|string|max:255',
                'email'      => 'nullable|email',
                'phone'      => 'nullable|string|max:50',    // chỉ áp dụng cho Admin
              
            ]);

            // 2. Xác định user_id
            $userId = $data['user_id'] ?? Auth::id();
            Log::info('[updateProfile] determined user_id', ['user_id' => $userId]);

            if (!$userId) {
                Log::warning('[updateProfile] no user_id and not authenticated');
                return response()->json(['message' => 'Unauthenticated', 'code' => 401], 401);
            }

            // 3. Bỏ tenant-scope và tìm user ở Admin trước, rồi EmployeeProfile
            Log::debug('[updateProfile] fetching Admin without tenant-scope', ['admin_id' => $userId]);
            $user = Admin::withoutGlobalScopes()->find($userId);
            $userType = 'admin';

            if (!$user) {
                Log::info('[updateProfile] user not found in Admin, fallback to EmployeeProfile');
                $user = EmployeeProfile::withoutGlobalScopes()->find($userId);
                $userType = 'employee_profile';
            }

            if (!$user) {
                Log::error('[updateProfile] user not found in both Admin and EmployeeProfile', ['user_id' => $userId]);
                return response()->json(['message' => 'user_not_found', 'code' => 404], 404);
            }

            // 4. Update các field cho phép
            if ($userType === 'admin') {
                // Admin có cột name/email/phone/avatar
                foreach (['name', 'email', 'phone', 'avatar'] as $field) {
                    if (array_key_exists($field, $data) && $data[$field] !== null) {
                        $user->{$field} = $data[$field];
                    }
                }
            } else {
                // EmployeeProfile: không có 'name', dùng 'first_name'
                if (array_key_exists('name', $data) && $data['name'] !== null) {
                    $user->first_name = $data['name'];
                }
                if (array_key_exists('last_name', $data)) {
                $user->last_name = $data['last_name']; // cho phép null => xóa last_name
            }
                  foreach (['email','avatar'] as $field) {
                if (array_key_exists($field, $data)) {
                    $user->{$field} = $data[$field]; // cho phép null
                }
            }
            }

            // 5. Lưu
            $user->save();
            Log::info('[updateProfile] profile updated successfully', [
                'user_id' => $userId,
                'user_type' => $userType
            ]);

            return response()->json([
                'message' => 'profile_updated_successfully',
                'code'    => 200,
                'user'    => $user,
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::warning('[updateProfile] validation failed', [
                'errors'  => $e->errors(),
                'payload' => $request->all(),
            ]);
            throw $e;

        } catch (\Throwable $e) {
            Log::error('[updateProfile] unexpected error', [
                'message' => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
                'payload' => $request->all(),
            ]);

            return response()->json([
                'message' => 'profile_update_failed',
                'code'    => 500,
            ], 500);
        }
    }
}
