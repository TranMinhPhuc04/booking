<?php

namespace Eds\EdsPackage\Http\Middleware;

use Eds\EdsPackage\Models\Tenant;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ValidateTenant
{
    public function handle(Request $request, Closure $next): Response
    {
   if ($request->is('api/stripe/webhook')) {
        return $next($request);
    }
        // Ưu tiên lấy tenant_id từ header hoặc query
        $tenantId = $request->header('X-Tenant-Id') ?? $request->query('tenant_id');

        if ($tenantId) {
            $tenant = Tenant::find($tenantId);

            if (!$tenant) {
                return response()->json([
                    'error' => 'Tenant not found by ID'
                ], Response::HTTP_NOT_FOUND);
            }

            $tenant->makeCurrent();
            return $next($request);
        }

        // Nếu không có tenant_id, ưu tiên lấy frontendDomain
        $frontendDomain = $request->header('X-Frontend-SubDomain');

        // Nếu không có, lấy từ `Referer` hoặc `Origin`
        if (!$frontendDomain) {
            $referer = $request->header('Referer') ?? $request->header('Origin');
            if ($referer) {
                $parsedUrl = parse_url($referer);
                $host = $parsedUrl['host'] ?? null;
                if ($host) {
                    $domainParts = explode('.', $host);
                    $frontendDomain = $domainParts[0] ?? null; // Lấy subdomain
                }
            }
        }

        // Nếu vẫn không có, lấy từ API host
        if (!$frontendDomain) {
            $fullHost = $request->getHost();
            $domainParts = explode('.', $fullHost);
            $frontendDomain = $domainParts[0] ?? null;
        }

        // Kiểm tra subdomain hợp lệ
        if (!$frontendDomain || !preg_match('/^[a-z0-9-]+$/', $frontendDomain)) {
            return response()->json([
                'error' => 'Invalid or missing subdomain'
            ], Response::HTTP_BAD_REQUEST);
        }

        // Kiểm tra subdomain có trong DB không
        $tenant = Tenant::where('domain', $frontendDomain)->first();
        if (!$tenant) {
            return response()->json([
                'error' => 'Tenant not found'
            ], Response::HTTP_NOT_FOUND);
        }

        $tenant->makeCurrent();

        return $next($request);
    }
}
