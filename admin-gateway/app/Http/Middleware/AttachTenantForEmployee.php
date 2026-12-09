<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Support\Facades\Auth;
use Tymon\JWTAuth\Facades\JWTAuth;

class AttachTenantForEmployee
{
    public function handle(Request $request, Closure $next): Response
    {
        try {
            // Các route bỏ qua không cần JWT
            if ($request->is('api/auth/*')  || $request->is('api/employee/login') || $request->is('api/employee/register')) {
                return $next($request);
            }


            if ($request->hasHeader('X-Tenant-ID') && $request->header('Client-App') === 'booking-fe') {
                $tenantId = $request->header('X-Tenant-ID');
            } else {
                if (!$request->bearerToken()) {
                    return response()->json(['error' => 'Missing Authorization Token'], 303);
                }

                try {
                    Auth::shouldUse('emp-api');
                    $user  = JWTAuth::parseToken()->authenticate();




                    if (!$user || !$user->tenant_id) {
                        return response()->json(['error' => 'Unauthorized Employee Attach'], 303);
                    }

                    $tenantId = $user->tenant_id;
                    if (!$request->hasHeader('X-Tenant-ID')) {
                        $request->headers->set('X-Tenant-ID', $tenantId);
                    }
                } catch (JWTException $e) {
                    return response()->json(['error' => 'Invalid or expired token'], 401);
                }
            }

            // Validate Tenant
            $tenant = Tenant::find($tenantId);
            if (!$tenant) {
                return response()->json(['error' => 'Tenant not found'], 204);
            }

            $tenant->makeCurrent();

            return $next($request);
        } catch (\Exception $e) {
            // Log lỗi để debug
            \Log::error('Tenant Middleware Error: ' . $e->getMessage());

            return response()->json([
                'error' => 'Missing Authorization Token',
                'key' => 'tn_token_invalid',
                'message' => 'An unexpected error occurred while processing your request '
            ], 500);
        }
    }
}