<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Support\Facades\Auth;
use Tymon\JWTAuth\Facades\JWTAuth;
use Tymon\JWTAuth\Exceptions\JWTException;

class AttachTenantFromAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        // 1. Bypass public routes
        if (
            $request->is('api/auth/*') ||
            $request->is('api/payment/*') || $request->is('payment/*')||
            $request->is('login') || 
            $request->is('admin/resetPassword') || 
            $request->is('register')
        ) {
            return $next($request);
        }

        $tenantId = null;
        $user     = null;

        // 2. Booking-FE (giữ nguyên)
        if (
            $request->hasHeader('X-Tenant-ID') &&
            $request->header('Client-App') === 'booking-fe'
        ) {
            $tenantId = $request->header('X-Tenant-ID');
            
            // Forward X-User-Id header from request for booking-fe
            if ($request->hasHeader('X-User-Id')) {
                $mockUser = new \stdClass();
                $mockUser->id = $request->header('X-User-Id');
                $mockUser->role_id = 'booking-fe';
                
                $request->attributes->set('jwt_user', $mockUser);
                $request->attributes->set('jwt_role', 'booking-fe');
                $request->attributes->set('jwt_payload', new \stdClass());
            }

        } else {
            // 3. Admin & Sale: cần token
            if (! $request->bearerToken()) {
                return response()->json(['error'=>'Missing Authorization Token'], 401);
            }

            try {
                Auth::shouldUse('api');
                $user = JWTAuth::parseToken()->authenticate();

                // Bắt buộc user->tenant_id gốc không null
                if (! $user || ! $user->tenant_id) {
                    return response()->json(['error'=>'User unauthorized or not associated with a tenant'], 403);
                }

                // Lấy list tenant được phép
                $allowedTenants = $user->tenants->pluck('id')->toArray();

                // Nếu header X-Tenant-ID có -> switch tenant
                if ($request->hasHeader('X-Tenant-ID')) {
                    $switchTo = $request->header('X-Tenant-ID');
                    if (! in_array($switchTo, $allowedTenants, true)) {
                        return response()->json(['error'=>'Access to this tenant denied'], 403);
                    }
                    $tenantId = $switchTo;
                } else {
                    // fallback về tenant gốc
                    $tenantId = $user->tenant_id;
                }

                // Luôn set header cho downstream
                $request->headers->set('X-Tenant-ID', $tenantId);

                // Attach user info
                $request->attributes->set('jwt_user',    $user);
                $request->attributes->set('jwt_payload', JWTAuth::getPayload());
                $request->attributes->set('jwt_role',    $user->role_id ?? null);

            } catch (JWTException $e) {
                return response()->json(['error'=>'Invalid or expired token'], 401);
            }
        }

// 4. Khởi tạo context tenant
$tenant = Tenant::find($tenantId);
if (! $tenant) {
    return response()->json(['error'=>'Tenant not found'], 404);
}
$tenant->makeCurrent();

// ✅ Gắn thông tin vào response header
$response = $next($request);
if ($user) {
    $response->headers->set('X-User-ID', $user->id);
    $response->headers->set('X-User-Role', $user->role_id ?? 'unknown');
    $response->headers->set('X-Tenant-ID', $tenantId ?? 'none');
}
return $response;

    }
}
