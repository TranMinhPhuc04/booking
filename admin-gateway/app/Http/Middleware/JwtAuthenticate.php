<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Tymon\JWTAuth\Facades\JWTAuth;
use Tymon\JWTAuth\Exceptions\JWTException;
use Eds\EdsPackage\Models\Tenant;

class JwtAuthenticate
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        try {
            // Parse và xác thực JWT
            $user = JWTAuth::parseToken()->authenticate();
            
            // Check if user exists
            if (!$user) {
                return response()->json(['error' => 'User not found'], 403);
            }

            // Check user status (only if status field exists)
            if (property_exists($user, 'status') && $user->status !== 'ACTIVE') {
                return response()->json([
                    'error' => 'User not authorized or inactive',
                    'status' => $user->status ?? 'null',
                    'user_id' => $user->id ?? 'null'
                ], 403);
            }

            // Set JWT user info into request attributes for BaseService
            $request->attributes->set('jwt_user', $user);
            $request->attributes->set('jwt_role', $user->role ?? 'user');
            $request->attributes->set('jwt_permissions', $user->permissions ?? []);

            $id = $user->tenant_id;

            $is_super_admin = $user->is_super_admin ?? 0;


            if ($id && $is_super_admin === 0) {
                // Find the tenant by domain
                $tenant = Tenant::where('id', $id)->first();

                if ($tenant) {
                    $tenant->makeCurrent();
                } else {
                    return response()->json([
                        'error' => 'Tenant not found'
                    ], Response::HTTP_NOT_FOUND);
                }
            }
        } catch (JWTException $e) {
            // Xử lý lỗi JWT
            return response()->json(['error' => 'Token is invalid or missing'], 401);
        }
        // Tiếp tục nếu xác thực thành công
        return $next($request);
    }
}
