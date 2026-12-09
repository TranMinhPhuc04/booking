<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Mail\CustomLinkMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;
use Tymon\JWTAuth\Facades\JWTAuth;
use App\Models\EmployeeProfile;
use App\Models\Role;
use Illuminate\Support\Str;
use Exception;
use Illuminate\Support\Facades\Validator;
use App\Models\EmailOtp;
use Illuminate\Support\Facades\Mail;
use App\Mail\OtpRegisterMail;
use App\Models\UserPermission2;
use App\Models\Role2;

class EmployeeAuthController extends Controller
{
    public function register(Request $request)
    {
        try {
            // If updating therapist, allow same email for that therapist
            $therapistId = $request->input('therapist_id');
            $emailRule = 'required|email|unique:employee_profiles,email';
            if ($request->role === 'therapist' && $therapistId) {
                $emailRule = 'required|email|unique:employee_profiles,email,' . $therapistId;
            }
            
            $request->validate([
                'role'         => ['required', Rule::in(['therapist', 'sale', 'receptionist', 'salon-manager'])],
                'email'        => $emailRule,
                'password'     => 'required|string|min:8',
                'therapist_id' => 'required_if:role,therapist|exists:employee_profiles,id',
                'first_name'   => 'required_if:role,sale|string',
                'last_name'    => 'required_if:role,sale|string',
                'tenant_id'    => 'required_if:role,sale|exists:tenants,id',
            ]);

            DB::beginTransaction();

            // 1) Hash password
            $hashRandom     = Str::random(6);
            $combined       = $hashRandom . '.' . $request->password;
            $hashedPassword = Hash::make($combined);

            $data = [
                'email'    => $request->email,
                'hash'     => $hashRandom,
                'password' => $hashedPassword,
            ];

            // Tìm role_id dựa trên role name
            $role = \App\Models\Role::whereRaw('LOWER(name) = ?', [strtolower($request->role)])->first();
            if (!$role) {
                throw new \Exception("Role '{$request->role}' not found");
            }

            // Determine Tenant ID for role lookup and prepare user object if it's a therapist
            $tenantId = $request->tenant_id;
            $user = null;
            if ($request->role === 'therapist') {
                $user = EmployeeProfile::findOrFail($request->therapist_id);
                $tenantId = $user->tenant_id;
            }

            $newRoleId = \App\Models\Role2::where('tenant_id', $tenantId)
                ->whereRaw('LOWER(code) = ?', [strtolower($request->role)])
                ->first();
            if (!$newRoleId) {
                throw new \Exception("Role '{$request->role}' not found for the specified tenant");
            }

            if ($request->role === 'therapist') {
                // 2a) Cập nhật lại therapist cũ
                $user->update($data);
                // Gán role_id dựa trên role name
                $user->role_id = $role->id;
                $user->new_role_id = $newRoleId->id;
                $user->save();
            } else {
                // 2b) Tạo mới sale
                $user = EmployeeProfile::create(array_merge($data, [
                    'id'         => Str::uuid()->toString(),
                    'first_name' => $request->first_name,
                    'last_name'  => $request->last_name,
                    'tenant_id'  => $request->tenant_id,
                    // Gán role_id dựa trên role name
                    'role_id'    => $role->id,
                    'new_role_id' => $newRoleId->id,
                ]));
            }

            // 2d) Assign user to tenant via tenant_user table (for many-to-many relationship)
            DB::table('tenant_user')->insertOrIgnore([
                'user_id' => $user->id,
                'tenant_id' => $tenantId,
                'role' => $newRoleId->code,  // Store role code from roles_2 table
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // 2c) Clone role_permissions_2 -> user_permissions_2 for this user
            try {
                $permissionIds = DB::table('role_permissions_2')
                    ->where('role_id', $user->new_role_id)
                    ->pluck('permission_id')
                    ->toArray();
                
           
                if (!empty($permissionIds)) {
                    $now = now();
                    $rows = array_map(function ($pid) use ($user, $now) {
                        return [
                            'user_id' => $user->id,
                            'permission_id' => $pid,
                            'granted_by' => null,
                            'created_at' => $now,
                        ];
                    }, $permissionIds);

                    DB::table('user_permissions_2')->insertOrIgnore($rows);
                }
            } catch (\Throwable $e) {
                Log::warning('Failed cloning role permissions to user permissions', [
                    'user_id' => $user->id,
                    'role2_id' => $user->new_role_id,
                    'error' => $e->getMessage(),
                ]);
            }

            // 3) Đăng nhập & tạo token
            Auth::login($user);
            $token = JWTAuth::fromUser($user);

            DB::commit();

            return response()->json([
                'message' => 'Register successful',
                'token'   => $token,
                'user'    => [
                    'id'         => $user->id,
                    'email'      => $user->email,
                    'first_name' => $user->first_name,
                    'last_name'  => $user->last_name,
                    'role_id'    => $user->role_id,
                    'new_role_id' => $user->new_role_id,
                ],
            ], 201);
        } catch (ValidationException $e) {
            DB::rollBack();
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (ModelNotFoundException $e) {
            DB::rollBack();
            return response()->json([
                'error'   => 'Not Found',
                'message' => $e->getMessage(),
            ], 404);
        } catch (Exception $e) {
            DB::rollBack();
            Log::error('Employee register error', ['exception' => $e]);
            return response()->json([
                'error'   => 'Registration failed',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    public function getUnregisteredTherapists(Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');

        // Build query
    $query = EmployeeProfile::query()
    ->where('tenant_id', $tenantId)
    ->where(function($q) {
        $q->whereNull('password')
          ->orWhere('password', '');
    })
    ->whereHas('role', fn($q) => $q->where('name', 'therapist'));

        // Lấy danh sách
        $therapists = $query->get(['id', 'first_name', 'contact', 'last_name', 'tenant_id']);

        // Kiểm tra empty
        if ($therapists->isEmpty()) {
            return response()->json([
                'message' => 'No unregistered therapists found.'
            ], 204); // 204 No Content hoặc 404 nếu bạn muốn
        }

        // Trả về kết quả
        return response()->json($therapists);
    }
  public function resetPassword(Request $request)
    {
        // 1) Validate input
        $validator = Validator::make($request->all(), [
            'email'                 => 'required|email|exists:employee_profiles,email',
            'password'              => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            // 2) Tìm user theo email
            $user = EmployeeProfile::where('email', $request->email)->firstOrFail();

            // 3) Hash password mới theo cơ chế hiện tại
            $hashRandom     = Str::random(6);
            $combined       = $hashRandom . '.' . $request->password;
            $hashedPassword = Hash::make($combined);

            // 4) Cập nhật vào database
            $user->update([
                'hash'     => $hashRandom,
                'password' => $hashedPassword,
            ]);

            // 5) (Tuỳ chọn) ghi log
            Log::info("Password reset for user_id={$user->id}, email={$user->email}");

            return response()->json([
                'message' => 'Password has been reset successfully.',
            ], 200);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'error'   => 'User not found',
                'message' => $e->getMessage(),
            ], 404);
        } catch (Exception $e) {
            Log::error('Password reset error', ['exception' => $e]);
            return response()->json([
                'error'   => 'Reset failed',
                'message' => 'An unexpected error occurred.',
            ], 500);
        }
    }

    public function sendOtp(Request $request)
    {
        try {
            // 1) Validate request
            $request->validate([
                'email' => 'required|email|exists:employee_profiles,email',
            ]);

            $email         = $request->email;
            $expiryMinutes = 2;

            // 2) Lấy tên khách từ bảng employee_profiles
            $user = EmployeeProfile::where('email', $email)
                ->select(['first_name', 'last_name'])
                ->firstOrFail();

            $customerName = trim("{$user->first_name} {$user->last_name}") ?: 'Valued Customer';

            // 3) Generate OTP & expiration
            $otp       = Str::upper(Str::random(6));
            $expiresAt = Carbon::now()->addMinutes($expiryMinutes);

            // 4) Store or update in DB
            EmailOtp::updateOrCreate(
                ['email' => $email],
                ['otp' => $otp, 'expires_at' => $expiresAt]
            );

            // 5) Send email (sync)
            Mail::send(new OtpRegisterMail($otp, $customerName, $expiryMinutes));

            Log::info("OTP sent to {$email} (name: {$customerName}), expires at {$expiresAt}");

            return response()->json([
                'message' => "OTP has been sent to {$email}. It will expire in {$expiryMinutes} minutes.",
            ], 200);
        } catch (ModelNotFoundException $e) {
            // Email không tồn tại trong bảng employee_profiles
            return response()->json([
                'error' => 'User not found.',
            ], 404);
        } catch (ValidationException $e) {
            throw $e; // Laravel sẽ tự trả về 422 với thông báo
        } catch (Exception $e) {
            Log::error('Failed to send OTP email', ['exception' => $e]);
            return response()->json([
                'error' => 'Failed to send OTP email. Please try again later.',
            ], 500);
        }
    }
    public function sendCustomLink(Request $request)
    {
        // 1) Validate that we have a real email and a valid URL
        $request->validate([
            'email' => 'required|email',
            'url'   => 'required|url',
        ]);

        $email = $request->input('email');
        $user = EmployeeProfile::where('email', $email)
            ->select(['first_name', 'last_name'])
            ->firstOrFail();
        $inviterName = trim("{$user->first_name} {$user->last_name}") ?: 'Valued Customer';

        $brandName = \Eds\EdsPackage\Models\Tenant::current()->name ?? 'Your Brand'; // Lấy tên thương hiệu từ Tenant
        $acceptUrl = $request->input('url');

        // 2) Send the mail immediately (sync). If you want to queue it, use ->queue()
        Mail::to($email)
            ->send(new CustomLinkMail($brandName, $inviterName, $acceptUrl));


        return response()->json([
            'message' => "Custom link has been sent to {$email}.",
        ], 200);
    }

    /**
     * 2) Verify the OTP for registration (or any other flow).
     */
    public function verifyOtp(Request $request)
    {
        // 2.1) Validate input
        $request->validate([
            'email' => 'required|email',
            'otp'   => 'required|string|size:6',
        ]);

        $record = EmailOtp::where('email', $request->email)->first();

        // 2.2) Check existence, match, and expiry
        if (
            ! $record
            || $record->otp !== $request->otp
            || Carbon::now()->gt($record->expires_at)
        ) {
            throw ValidationException::withMessages([
                'otp' => ['The provided OTP is invalid or has expired.'],
            ]);
        }

        // 2.3) Optionally delete to prevent reuse
        $record->delete();

        // 2.4) Return success (you can include any payload you need)
        return response()->json([
            'message' => 'OTP verified successfully.',
        ], 200);
    }

    public function editProfile(Request $request)
    {
        try {
            $user = Auth::user();
            if (! $user) {
                $user = JWTAuth::parseToken()->authenticate();
            }

            if (! $user) {
                return response()->json([
                    'error' => 'Unauthenticated'
                ], 401);
            }

            $validated = $request->validate([
                'first_name' => 'sometimes|string',
                'last_name'  => 'sometimes|string',
                'contact'    => 'sometimes|nullable|string',
                'email'      => [
                    'sometimes',
                    'email',
                    Rule::unique('employee_profiles', 'email')->ignore($user->id),
                ],
            ]);

            $user->fill($validated);
            $user->save();

            return response()->json([
                'message' => 'Profile updated successfully',
                'user'    => [
                    'id'         => $user->id,
                    'email'      => $user->email,
                    'first_name' => $user->first_name,
                    'last_name'  => $user->last_name,
                    'contact'    => $user->contact ?? null,
                ],
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Edit profile error', ['exception' => $e]);
            return response()->json([
                'error'   => 'Update failed',
                'message' => 'An unexpected error occurred.',
            ], 500);
        }
    }
}
