<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class ResetPasswordController extends Controller
{
    private $fixedPincode = '123456'; // Pincode cố định để test

    /**
     * Gửi mã PIN đặt lại mật khẩu (Mock API, không gửi email).
     */
    public function sendResetPincode(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email|exists:users,email',
            ]);

            return response()->json([
                'status_code' => 200,
                'message' => 'pincode_sent',
                'pincode' => $this->fixedPincode, // Trả về mã PIN cố định để test
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status_code' => 500,
                'message' => 'error_pincode',
                'error' => $e->getMessage(),
            ], 500);
        }
    }


    /**
     * Đặt lại mật khẩu bằng mã PIN cố định.
     */
    public function resetPassword(Request $request)
    {
        $request->validate([
            'pincode' => 'required',
            'email' => 'required|email|exists:users,email',
            'password' => 'required|min:6|confirmed',
        ]);

        if ($request->pincode !== $this->fixedPincode) {
            return response()->json([
                'status_code' => 400,
                'message' => 'invalid_pincode',
            ], 400);
        }

        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json([
                'status_code' => 400,
                'message' => 'user_not_found',
            ], 400);
        }

        DB::beginTransaction();
        try {
            $user->update([
                'password' => Hash::make($request->password),
            ]);

            DB::commit();

            return response()->json([
                'status_code' => 200,
                'message' => 'password_reset_success',
            ], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status_code' => 500,
                'message' => 'password_reset_failed',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
