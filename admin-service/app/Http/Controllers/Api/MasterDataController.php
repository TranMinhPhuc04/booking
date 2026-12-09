<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Helpers\MasterDataHelper;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class MasterDataController extends Controller
{
    /**
     * Get all business types
     * GET /api/master-data/business-types
     */
    public function getBusinessTypes(): JsonResponse
    {
        try {
            $businessTypes = MasterDataHelper::getBusinessTypes();
            
            return response()->json([
                'success' => true,
                'data' => $businessTypes,
                'count' => count($businessTypes)
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get business types: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get business type by ID
     * GET /api/master-data/business-types/{id}
     */
    public function getBusinessType($id): JsonResponse
    {
        try {
            $businessType = MasterDataHelper::getBusinessType($id);
            
            if (!$businessType) {
                return response()->json([
                    'success' => false,
                    'message' => 'Business type not found'
                ], 404);
            }
            
            return response()->json([
                'success' => true,
                'data' => $businessType
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get business type: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get business type by slug
     * GET /api/master-data/business-types/slug/{slug}
     */
    public function getBusinessTypeBySlug($slug): JsonResponse
    {
        try {
            $businessType = MasterDataHelper::getBusinessTypeBySlug($slug);
            
            if (!$businessType) {
                return response()->json([
                    'success' => false,
                    'message' => 'Business type not found'
                ], 404);
            }
            
            return response()->json([
                'success' => true,
                'data' => $businessType
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get business type: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get service groups by business type
     * GET /api/master-data/business-types/{id}/service-groups
     */
    public function getServiceGroupsByBusinessType($id): JsonResponse
    {
        try {
            $serviceGroups = MasterDataHelper::getServiceGroupsByBusinessType($id);
            
            return response()->json([
                'success' => true,
                'data' => $serviceGroups,
                'count' => count($serviceGroups)
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get service groups: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get all services
     * GET /api/master-data/services
     */
    public function getServices(Request $request): JsonResponse
    {
        try {
            $services = MasterDataHelper::getServices();
            
            // Apply filters if provided
            if ($request->has('business_type_id')) {
                $services = MasterDataHelper::getServicesByBusinessType($request->business_type_id);
            }
            
            if ($request->has('service_group_id')) {
                $services = MasterDataHelper::getServicesByServiceGroup($request->service_group_id);
            }
            
            if ($request->has('tags')) {
                $tags = is_array($request->tags) ? $request->tags : explode(',', $request->tags);
                $services = MasterDataHelper::getServicesByTags($tags);
            }
            
            if ($request->has('search')) {
                $services = MasterDataHelper::searchServices($request->search);
            }
            
            if ($request->has('min_price') && $request->has('max_price')) {
                $services = MasterDataHelper::getServicesByPriceRange(
                    $request->min_price, 
                    $request->max_price
                );
            }
            
            if ($request->has('min_duration') && $request->has('max_duration')) {
                $services = MasterDataHelper::getServicesByDurationRange(
                    $request->min_duration, 
                    $request->max_duration
                );
            }
            
            return response()->json([
                'success' => true,
                'data' => $services,
                'count' => count($services),
                'filters_applied' => $request->all()
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get services: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get service by ID
     * GET /api/master-data/services/{id}
     */
    public function getService($id): JsonResponse
    {
        try {
            $service = MasterDataHelper::getService($id);
            
            if (!$service) {
                return response()->json([
                    'success' => false,
                    'message' => 'Service not found'
                ], 404);
            }
            
            return response()->json([
                'success' => true,
                'data' => $service
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get service: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get service by slug
     * GET /api/master-data/services/slug/{slug}
     */
    public function getServiceBySlug($slug): JsonResponse
    {
        try {
            $service = MasterDataHelper::getServiceBySlug($slug);
            
            if (!$service) {
                return response()->json([
                    'success' => false,
                    'message' => 'Service not found'
                ], 404);
            }
            
            return response()->json([
                'success' => true,
                'data' => $service
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get service: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get complete service hierarchy
     * GET /api/master-data/hierarchy
     */
    public function getServiceHierarchy(): JsonResponse
    {
        try {
            $hierarchy = MasterDataHelper::getServiceHierarchy();
            
            return response()->json([
                'success' => true,
                'data' => $hierarchy,
                'count' => count($hierarchy)
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get service hierarchy: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Search services
     * GET /api/master-data/services/search?q={query}
     */
    public function searchServices(Request $request): JsonResponse
    {
        try {
            $query = $request->get('q', '');
            
            if (empty($query)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Search query is required'
                ], 400);
            }
            
            $services = MasterDataHelper::searchServices($query);
            
            return response()->json([
                'success' => true,
                'data' => $services,
                'count' => count($services),
                'query' => $query
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to search services: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Refresh master data cache
     * POST /api/master-data/refresh
     */
    public function refresh(): JsonResponse
    {
        try {
            MasterDataHelper::refresh();
            
            return response()->json([
                'success' => true,
                'message' => 'Master data cache refreshed successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to refresh master data: ' . $e->getMessage()
            ], 500);
        }
    }
}
