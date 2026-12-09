<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Tymon\JWTAuth\Facades\JWTAuth;
use Tymon\JWTAuth\Exceptions\JWTException;

class ResolveUserPayload
{
    /**
     * Nếu request có header Authorization: Bearer <token>:
     * 1) xác thực token, lấy model User
     * 2) lấy payload (sub, role, permissions…)
     * 3) chỉ đính khi role thuộc ['therapist','sale']
     */
    public function handle(Request $request, Closure $next)
    {
        try {

            if ($token = JWTAuth::getToken()) {
                // authenticate & lấy payload
                $user    = JWTAuth::authenticate($token);
                $payload = JWTAuth::setToken($token)->getPayload()->toArray();

                // nếu role là therapist hoặc sale mới attach
                if (in_array($payload['role'] ?? '', ['therapist', 'sale'], true)) {
                    // đính model user
                    $request->attributes->set('jwt_user', $user);
                    // đính toàn bộ payload
                    $request->attributes->set('jwt_payload', $payload);
                    // cho phép auth()->user() trả đúng
                    $request->setUserResolver(fn() => $user);
                }
            }
        } catch (JWTException $e) {
            // không có token hoặc invalid token -> bỏ qua, không abort
        }

        return $next($request);
    }
}
