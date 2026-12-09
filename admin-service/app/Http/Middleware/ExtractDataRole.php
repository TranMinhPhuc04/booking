<?php
// app/Http/Middleware/ExtractRoleName.php
namespace App\Http\Middleware;

use Closure;
use App\Models\Role;

class ExtractDataRole
{
    public function handle($request, Closure $next)
    {
        // Lấy roleId từ header


        $userId = $request->header('X-User-Id');
        $roleId = $request->header('X-User-Role-Id');
        $tenantId = $request->header('X-Tenant-ID');


        // Tìm role trong database
        $role = Role::ofTenant($tenantId)->findOrFail($roleId);

        // Lưu tên role vào request
        $request->attributes->set('role_name', $role->name);
        $request->attributes->set('user-id', $userId);
        return $next($request);
    }
}
