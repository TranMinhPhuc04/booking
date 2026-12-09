<?php

namespace App\Http\Controllers\Api\RevenueTarget;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

use Eds\EdsPackage\Services\RevenueTargetService;
use Eds\EdsPackage\Services\AdminService;
use Eds\EdsPackage\Http\Controllers\BaseController;

class RevenueTargetController extends BaseController
{
    protected $RevenueTargetService;

    public function __construct(AdminService $RevenueTargetService)
    {
        $this->RevenueTargetService = $RevenueTargetService;
    }


 public function getAllRevenueTargetMonthly(Request $request)
    {

        $RevenueTargets = $this->RevenueTargetService->getAllRevenueTargetMonthly($request);

         return      $RevenueTargets;
    }

    // Get all service groups
 public function getAllRevenueTargetYearly(Request $request)
    {

        $RevenueTargets = $this->RevenueTargetService->getAllRevenueTargetYearly($request);

       return       $RevenueTargets;
    }
 public function getAllRevenueTargetWeekly(Request $request)
    {

        $RevenueTargets = $this->RevenueTargetService->getAllRevenueTargetWeekly($request);

         return       $RevenueTargets;
    }
    // Store a new storeMonthlyTarget
    public function storeMonthlyTarget(Request $request)
    {
        \Log::info('=== GATEWAY storeMonthlyTarget START ===', [
            'request_data' => $request->all(),
            'headers' => $request->headers->all()
        ]);
        
        try {
            $RevenueTargets = $this->RevenueTargetService->storeMonthlyTarget($request->all());
            
            \Log::info('=== GATEWAY storeMonthlyTarget SUCCESS ===', [
                'response' => $RevenueTargets
            ]);
            
            return $RevenueTargets;
        } catch (\Exception $e) {
            \Log::error('=== GATEWAY storeMonthlyTarget ERROR ===', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all()
            ]);
            
            return response()->json([
                'error' => 'Gateway error',
                'message' => $e->getMessage(),
                'status_code' => 500
            ], 200);
        }
    }
    public function updateMonthlyTarget(Request $request)
    {
   

        $RevenueTargets = $this->RevenueTargetService->updateMonthlyTarget($request->all());

         return  $RevenueTargets;
    }
    

    // Update a specific service group
    public function update(Request $request, $id)
    {
  

        $RevenueTarget = $this->RevenueTargetService->updateRevenueTarget($request->all(), $id);

       return  $RevenueTarget;
    }

    // Delete a service group
    public function destroy($id)
    {
        $RevenueTarget = $this->RevenueTargetService->deleteRevenueTarget($id);

        return $this->response($RevenueTarget);
    }
}
