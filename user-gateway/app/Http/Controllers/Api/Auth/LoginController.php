<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\Request;
use App\Models\User;
use Tymon\JWTAuth\Facades\JWTAuth;
use Illuminate\Support\Facades\Auth;

class LoginController extends Controller
{
    /**
     * Handle the login request.
     */
    public function login(LoginRequest $request)
    {
        $credentials = ['password' => $request->password];

        // Kiểm tra đăng nhập bằng email hoặc username
        if (filter_var($request->account, FILTER_VALIDATE_EMAIL)) {
            $credentials['email'] = $request->account;
        } else {
            $credentials['username'] = $request->account;
        }

        if (!$token = JWTAuth::attempt($credentials)) {
            return response()->json([
                'error' => 'Login failed',
                'message' => 'Invalid credentials',
            ], 401);
        }

        return response()->json([
            'status_code' => 200,
            'message' => 'User logged in successfully',
            'token' => $token,
        ], 200);
    }

    /**
     * Get the authenticated user.
     */
    public function getMe(Request $request)
    {
        try {
            $user = JWTAuth::parseToken()->authenticate();
            if (!$user) {
                return response()->json(['error' => 'User not found'], 404);
            }
        } catch (\Exception $e) {
            return response()->json(['error' => 'Token is invalid'], 401);
        }

        // Ẩn các trường không cần thiết
        $user = $user->makeHidden([
            'email_verified_at',
            'created_at',
            'updated_at',
            'tenant_id',
            'deleted_at',
        ]);

        return response()->json(['user' => $user]);
    }

    /**
     * Logout user (invalidate the token).
     */
    public function logout()
    {
        try {
            JWTAuth::invalidate(JWTAuth::getToken());
            return response()->json(['message' => 'User successfully logged out'], 200);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to logout'], 500);
        }
    }
}