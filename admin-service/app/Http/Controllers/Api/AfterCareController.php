<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AfterCare;
use Illuminate\Http\Request;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;
use Eds\EdsPackage\Models\Tenant;

class AfterCareController extends Controller
{
    /**
     * Lấy company_id từ tenant header X-Tenant-ID hoặc tenant hiện tại
     */
    private function getCompanyIdForCurrentTenant(Request $request = null)
    {
        // Check cả hai case: X-Tenant-ID và X-Tenant-Id
        $tenantId = null;
        if ($request) {
            $tenantId = $request->header('X-Tenant-ID') 
                     ?? $request->header('X-Tenant-Id')
                     ?? $request->header('x-tenant-id');
        }
        
        if ($tenantId) {
            // Lấy tenant từ header, sử dụng connection tenant_manager
            try {
                // Thử dùng Tenant model với connection tenant_manager
                $tenant = Tenant::on('tenant_manager')->withoutGlobalScopes()->find($tenantId);
                if ($tenant && $tenant->company_id) {
                    return $tenant->company_id;
                }
                
                // Fallback: query trực tiếp bằng DB facade nếu model không hoạt động
                $companyId = DB::connection('tenant_manager')
                    ->table('tenants')
                    ->where('id', $tenantId)
                    ->whereNull('deleted_at')
                    ->value('company_id');
                    
                if ($companyId) {
                    return $companyId;
                }
            } catch (\Exception $e) {
                \Log::warning('AfterCareController::getCompanyIdForCurrentTenant - Error querying tenant', [
                    'tenant_id' => $tenantId,
                    'error' => $e->getMessage()
                ]);
            }
        }
        
        // Fallback về tenant hiện tại nếu không có header
        $tenant = Tenant::current();
        if (!$tenant) {
            return null;
        }
        
        return $tenant->company_id;
    }

    // Get all after cares
    public function index(Request $request)
    {
        try {
            $companyId = $this->getCompanyIdForCurrentTenant($request);
            
            // Debug logging
            \Log::debug('AfterCareController::index', [
                'tenant_id_from_header' => $request->header('X-Tenant-ID') ?? $request->header('X-Tenant-Id'),
                'company_id' => $companyId,
                'all_headers' => $request->headers->all()
            ]);
            
            
            if (!$companyId) {
                \Log::warning('AfterCareController::index - No company_id found');
                return response()->json([
                    'data' => [
                        'after_cares' => [],
                        'status_code' => 200
                    ]
                ], 200);
            }
            
            $afterCares = AfterCare::where('company_id', $companyId)->get();
            
            \Log::debug('AfterCareController::index - Found after cares', [
                'company_id' => $companyId,
                'count' => $afterCares->count()
            ]);

            return response()->json([
                'data' => [
                    'after_cares' => $afterCares,
                    'status_code' => 200
                ]
            ], 200);
        } catch (\Exception $e) {
            \Log::error('AfterCareController::index - Exception', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'message' => 'An error occurred while fetching After Cares',
                'error' => $e->getMessage(),
                'status_code' => 500
            ], 500);
        }
    }

    // Get after care by slug (public route)
    public function showBySlug(Request $request, $slug)
    {
        try {
            $companyId = $this->getCompanyIdForCurrentTenant($request);
            
            $query = AfterCare::where('slug', $slug)
                ->whereNull('deleted_at');
            
            // Nếu có tenant, filter theo company_id
            if ($companyId) {
                $query->where('company_id', $companyId);
            }
            
            $afterCare = $query->firstOrFail();

            return response()->json([
                'after_care' => $afterCare,
                'status_code' => 200
            ], 200);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'After Care not found',
                'error' => 'After Care not found',
                'status_code' => 404
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while fetching the After Care',
                'error' => $e->getMessage(),
                'status_code' => 500
            ], 200);
        }
    }

    // Store a new after care
    public function store(Request $request)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255|unique:booking_db.after_cares,name',
                'type' => 'nullable|string|max:255',
                'description' => 'nullable|string',
                'slug' => 'nullable|string',
                'company_id' => 'nullable|string',
            ]);

            // Nếu không có company_id, lấy company_id từ tenant header
            $companyId = $request->input('company_id');
            if (!$companyId) {
                $companyId = $this->getCompanyIdForCurrentTenant($request);
            } else {
                // Kiểm tra company_id có khớp với tenant từ header không
                $tenantCompanyId = $this->getCompanyIdForCurrentTenant($request);
                if ($tenantCompanyId && $companyId !== $tenantCompanyId) {
                    return response()->json([
                        'message' => 'Company does not belong to current tenant',
                        'error' => 'Company does not belong to current tenant',
                        'status_code' => 403
                    ], 403);
                }
            }

            $afterCare = AfterCare::create([
                'name' => $request->input('name'),
                'type' => $request->input('type'),
                'description' => $request->input('description'),
                'slug' => $request->input('slug'),
                'company_id' => $companyId,
            ]);

            return response()->json([
                'message' => 'After Care created successfully',
                'data' => $afterCare,
                'status_code' => 201,
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'error' => 'Validation failed',
                'errors' => $e->errors(),
                'status_code' => 422,
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'An error occurred while creating the After Care',
                'error' => $e->getMessage(),
                'status_code' => 500,
            ], 500);
        }
    }

    // Show a specific after care
    public function show(Request $request, $id)
    {
        try {
            $afterCare = AfterCare::findOrFail($id);
            
            $companyId = $this->getCompanyIdForCurrentTenant($request);
            if ($companyId && $afterCare->company_id !== $companyId) {
                return response()->json([
                    'message' => 'After Care not found or access denied',
                    'error' => 'After Care not found or access denied',
                    'status_code' => 404
                ], 404);
            }

            return response()->json([
                'after_care' => $afterCare,
                'status_code' => 200
            ], 200);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'After Care not found',
                'error' => 'After Care not found',
                'status_code' => 404
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while fetching the After Care',
                'error' => $e->getMessage(),
                'status_code' => 500
            ], 500);
        }
    }

    // Update a specific after care
    public function update(Request $request, $id)
    {
        try {
            $afterCare = AfterCare::findOrFail($id);
            
            $companyId = $this->getCompanyIdForCurrentTenant($request);
            if ($companyId && $afterCare->company_id !== $companyId) {
                return response()->json([
                    'message' => 'After Care not found or access denied',
                    'error' => 'After Care not found or access denied',
                    'status_code' => 404
                ], 404);
            }

            $request->validate([
                'name' => 'required|string|max:255|unique:booking_db.after_cares,name,' . $id,
                'type' => 'nullable|string|max:255',
                'description' => 'nullable|string',
                'slug' => 'nullable|string',
                'company_id' => 'nullable|string',
            ]);

            // Kiểm tra company_id mới có khớp với tenant từ header không
            if ($request->has('company_id') && $request->input('company_id') !== $afterCare->company_id) {
                $newCompanyId = $request->input('company_id');
                $tenantCompanyId = $this->getCompanyIdForCurrentTenant($request);
                if ($tenantCompanyId && $newCompanyId !== $tenantCompanyId) {
                    return response()->json([
                        'message' => 'Company does not belong to current tenant',
                        'error' => 'Company does not belong to current tenant',
                        'status_code' => 403
                    ], 403);
                }
            }

            $afterCare->update([
                'name' => $request->input('name'),
                'type' => $request->input('type'),
                'description' => $request->input('description'),
                'slug' => $request->input('slug'),
                'company_id' => $request->input('company_id') ?? $afterCare->company_id,
            ]);

            return response()->json([
                'message' => 'After Care updated successfully',
                'data' => $afterCare,
                'status_code' => 200,
            ], 200);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'After Care not found',
                'status_code' => 404,
            ], 404);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'error' => 'Validation failed',
                'errors' => $e->errors(),
                'status_code' => 422,
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'An error occurred while updating the After Care',
                'error' => $e->getMessage(),
                'status_code' => 500,
            ], 500);
        }
    }

    // Delete a after care
    public function destroy(Request $request, $id)
    {
        try {
            $afterCare = AfterCare::findOrFail($id);
            
            $companyId = $this->getCompanyIdForCurrentTenant($request);
            if ($companyId && $afterCare->company_id !== $companyId) {
                return response()->json([
                    'message' => 'After Care not found or access denied',
                    'error' => 'After Care not found or access denied',
                    'status_code' => 404
                ], 404);
            }
            
            $afterCare->delete();

            return response()->json([
                'message' => 'After Care deleted successfully',
                'status_code' => 200
            ], 200);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'After Care not found',
                'error' => 'After Care not found',
                'status_code' => 404
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'An error occurred while deleting the After Care',
                'error' => $e->getMessage(),
                'status_code' => 500
            ], 500);
        }
    }
}

