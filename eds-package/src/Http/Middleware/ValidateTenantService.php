<?php

namespace Eds\EdsPackage\Http\Middleware;

use Eds\EdsPackage\Models\Tenant;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class ValidateTenantService
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $id = $request->header('X-Tenant-Id');
        
        if ($id) {
            // Find the tenant by domain
            $tenant = Tenant::where('id', $id)->first();

            if ($tenant) {
                $tenant->makeCurrent();
            }
        }

        return $next($request);
    }
}
