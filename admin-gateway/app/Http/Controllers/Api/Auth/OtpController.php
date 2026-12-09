<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\EmailOtp;
use App\Models\Admin;
use App\Models\EmployeeProfile;
use App\Mail\OtpRegisterMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Hash;
use Tymon\JWTAuth\Facades\JWTAuth;
use Illuminate\Support\Str;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Eds\EdsPackage\Services\AdminService;

class OtpController extends Controller
{
    protected $adminService;

    public function __construct(AdminService $adminService)
    {
        $this->adminService = $adminService;
    }

    /**
     * Gửi OTP qua email
     */
    public function sendOtp(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email|max:255',
            ]);

            $email = $request->email;
            Log::info('[sendOtp] incoming request', [
                'email' => $email,
                'mailer' => config('mail.default'),
                'host' => data_get(config('mail.mailers'), config('mail.default').'.host')
            ]);
            
            // Kiểm tra email có tồn tại trong hệ thống không
            $admin = Admin::where('email', $email)->first();
            $employee = EmployeeProfile::where('email', $email)->first();
            
            if (!$admin && !$employee) {
                Log::warning('[sendOtp] email not found in system', ['email' => $email]);
                return response()->json([
                    'message' => 'Email not found in system',
                    'code' => 404
                ], 404);
            }

            // Xóa OTP cũ nếu có
            EmailOtp::where('email', $email)->delete();

            // Tạo OTP mới (6 chữ số)
            $otp = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            
            // Lưu OTP vào database (hết hạn sau 2 phút)
            $expiresAt = Carbon::now()->addMinutes(2);
            EmailOtp::create([
                'email' => $email,
                'otp' => $otp,
                'expires_at' => $expiresAt,
            ]);

            // Gửi email OTP
            $userName = $admin ? $admin->name : ($employee ? $employee->first_name . ' ' . $employee->last_name : 'User');
            try {
                Mail::to($email)->send(new OtpRegisterMail($otp, $userName, 2));
                Log::info('[sendOtp] mail dispatched successfully', [
                    'email' => $email,
                    'mailer' => config('mail.default')
                ]);
            } catch (TransportExceptionInterface $e) {
                Log::error('[sendOtp] mail transport failed', [
                    'email' => $email,
                    'mailer' => config('mail.default'),
                    'host' => data_get(config('mail.mailers'), config('mail.default').'.host'),
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString(),
                ]);
                return response()->json([
                    'message' => 'Failed to send OTP email (Transport error)',
                    'code' => 500
                ], 500);
            } catch (\Throwable $e) {
                Log::error('[sendOtp] unexpected error when sending mail', [
                    'email' => $email,
                    'mailer' => config('mail.default'),
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString(),
                ]);
                return response()->json([
                    'message' => 'Failed to send OTP email',
                    'code' => 500
                ], 500);
            }

            return response()->json([
                'message' => 'OTP has been sent to your email',
                'code' => 200,
               
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Invalid data',
                'errors' => $e->errors(),
                'code' => 422
            ], 422);
        } catch (\Exception $e) {
            Log::error('Send OTP failed', [
                'email' => $request->email ?? 'unknown',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'An error occurred while sending OTP',
                'code' => 500
            ], 500);
        }
    }

    /**
     * Verify OTP và trả về token
     */
    public function verifyOtp(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email|max:255',
                'otp' => 'required|string|size:6',
            ]);

            $email = $request->email;
            $otp = $request->otp;

            // Tìm OTP trong database
            $emailOtp = EmailOtp::where('email', $email)
                ->where('otp', $otp)
                ->where('expires_at', '>', Carbon::now())
                ->first();

            if (!$emailOtp) {
                return response()->json([
                    'message' => 'Invalid or expired OTP',
                    'code' => 400
                ], 400);
            }

            // Tìm user trong hệ thống
            $user = Admin::where('email', $email)->first();
            if (!$user) {
                $user = EmployeeProfile::with('role')->where('email', $email)->first();
            }

            if (!$user) {
                return response()->json([
                    'message' => 'User not found',
                    'code' => 404
                ], 404);
            }

            // Xóa OTP đã sử dụng
            $emailOtp->delete();

            // Tạo JWT token
            $token = JWTAuth::fromUser($user);
            $payload = JWTAuth::setToken($token)->getPayload();

            // Load thông tin cần thiết
            $locations = [];
            $permissions = [];

            if ($user instanceof EmployeeProfile) {
                $user->loadMissing(['role']);
                
                if (strtolower($user->role?->name) === 'therapist') {
                    $user->loadMissing('locations');
                    $locations = $user->locations->map(function ($loc) {
                        return [
                            'id' => $loc->id,
                            'name' => $loc->name,
                        ];
                    })->values();
                }

                // Get permissions from role
                if ($user->role_id) {
                    try {
                        $permissionsResponse = $this->adminService->getRolePermissions($user->role_id);
                        if ($permissionsResponse && isset($permissionsResponse['data']['permissions'])) {
                            $permissions = $permissionsResponse['data']['permissions'];
                        }
                    } catch (\Exception $e) {
                        \Log::error('Failed to fetch permissions for role: ' . $user->role_id, ['error' => $e->getMessage()]);
                    }
                }
            } else {
                // Admin has all permissions
                $permissions = ['*'];
            }

            Log::info('OTP verified successfully', ['email' => $email, 'user_id' => $user->id]);

            return response()->json([
                'message' => 'OTP verification successful',
                'token' => $token,
                'user' => array_merge(
                    [
                        'id' => $user->id,
                        'name' => $user->name ?? $user->first_name . ' ' . $user->last_name,
                        'email' => $user->email,
                        'role' => $payload->get('role'),
                    ],
                    // Chỉ merge locations nếu là therapist
                    (strtolower($payload->get('role')) === 'therapist') ? [
                        'locations' => $locations,
                    ] : []
                ),
                'permissions' => $permissions,
                'code' => 200
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Invalid data',
                'errors' => $e->errors(),
                'code' => 422
            ], 422);
        } catch (\Exception $e) {
            Log::error('Verify OTP failed', [
                'email' => $request->email ?? 'unknown',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'An error occurred while verifying OTP',
                'code' => 500
            ], 500);
        }
    }

    /**
     * Resend OTP (resend OTP)
     */
    public function resendOtp(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email|max:255',
            ]);

            $email = $request->email;

            // Kiểm tra email có tồn tại trong hệ thống không
            $admin = Admin::where('email', $email)->first();
            $employee = EmployeeProfile::where('email', $email)->first();
            
            if (!$admin && !$employee) {
                return response()->json([
                    'message' => 'Email not found in system',
                    'code' => 404
                ], 404);
            }

            // Xóa OTP cũ nếu có
            EmailOtp::where('email', $email)->delete();

            // Tạo OTP mới
            $otp = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            
            // Lưu OTP vào database
            $expiresAt = Carbon::now()->addMinutes(2);
            EmailOtp::create([
                'email' => $email,
                'otp' => $otp,
                'expires_at' => $expiresAt,
            ]);

            // Gửi email OTP
            $userName = $admin ? $admin->name : ($employee ? $employee->first_name . ' ' . $employee->last_name : 'User');
            Mail::to($email)->send(new OtpRegisterMail($otp, $userName, 2));

            Log::info('OTP resent successfully', ['email' => $email]);

            return response()->json([
                'message' => 'New OTP has been sent to your email',
                'code' => 200
            ], 200);

        } catch (\Exception $e) {
            Log::error('Resend OTP failed', [
                'email' => $request->email ?? 'unknown',
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'message' => 'An error occurred while resending OTP',
                'code' => 500
            ], 500);
        }
    }
}
