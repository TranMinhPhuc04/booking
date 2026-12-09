<?php

namespace App\Http\Controllers\Api\AfterCare;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Eds\EdsPackage\Models\Tenant;

use Eds\EdsPackage\Services\AdminService;
use Eds\EdsPackage\Http\Controllers\BaseController;

class AfterCareController extends BaseController
{
    protected $adminService;

    public function __construct(AdminService $adminService)
    {
        $this->adminService = $adminService;
    }

    // Get all after cares
    public function index(Request $request)
    {
        // Debug tenant context
        $headerTenantId = $request->header('X-Tenant-ID') ?? $request->header('X-Tenant-Id');
        $currentTenant = Tenant::current();
        $jwtUser = $request->attributes->get('jwt_user');
        
        Log::debug('AfterCareController::index - Tenant Context', [
            'header_x_tenant_id' => $headerTenantId,
            'current_tenant_id' => $currentTenant?->id,
            'jwt_user_tenant_id' => $jwtUser?->tenant_id,
            'request_headers' => [
                'X-Tenant-ID' => $request->header('X-Tenant-ID'),
                'X-Tenant-Id' => $request->header('X-Tenant-Id'),
            ],
        ]);

        // Đảm bảo header X-Tenant-ID được set đúng trước khi gọi service
        if ($currentTenant && !$request->hasHeader('X-Tenant-ID') && !$request->hasHeader('X-Tenant-Id')) {
            $request->headers->set('X-Tenant-ID', (string) $currentTenant->id);
        }


        return $this->adminService->getAllAfterCares($request);
    }

    // Store a new after care
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'slug' => 'nullable|string',
            'company_id' => 'nullable|string',
        ]);

        $afterCare = $this->adminService->storeAfterCare($request->all());

        return $this->response($afterCare);
    }

    // Show a specific after care
    public function show($id)
    {
        $afterCare = $this->adminService->showAfterCare($id);

        return $this->response($afterCare);
    }

    // Update a specific after care
    public function update(Request $request, $id)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'slug' => 'nullable|string',
            'company_id' => 'nullable|string',
        ]);

        $afterCare = $this->adminService->updateAfterCare($request->all(), $id);

        return $this->response($afterCare);
    }

    // Delete an after care
    public function destroy($id)
    {
        $afterCare = $this->adminService->deleteAfterCare($id);

        
        return $this->response($afterCare);
    }

    // Get after care by slug (public route)
    public function showBySlug($slug)
    {
        $afterCare = $this->adminService->showAfterCareBySlug($slug);

        return $this->response($afterCare);
    }
}

