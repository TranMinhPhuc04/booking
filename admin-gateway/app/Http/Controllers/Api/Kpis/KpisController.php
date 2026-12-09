<?php

namespace App\Http\Controllers\Api\Kpis;

use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Eds\EdsPackage\Services\UserService;
use PhpParser\Node\Stmt\TryCatch;

class KpisController extends Controller
{
    // Ensure all functions are properly closed
    public function index(Request $request)
    {
        $KpisService = new UserService();
        $Kpis = $KpisService->getKpis($request);

        return response($Kpis);
    }


    public function show(string $id)
    {
        $KpisService = new UserService();
        $Kpis = $KpisService->getKpisById($id);

        if (isset($Kpis['error'])) {
            return response()->json(['error' => 'Kpis not found'], 404);
        }

        return response($Kpis);
    }
	 
    public function store(Request $request)
    {
        $KpisService = new UserService();
        $Kpis = $KpisService->storeKpis($request->all());
        return response()->json($Kpis, 201);
    }
    
    public function update(Request $request, string $id)
    {
        $KpisService = new UserService();
        $Kpis = $KpisService->updateKpis($request->all(), $id);
        return response($Kpis);
    }
    
    public function destroy(Request $request, string $id)
    {
        $KpisService = new UserService();
        
        // Get filter params
        $saleId = $request->input('saleId');
        $locationId = $request->input('locationId');
        $year = $request->input('year');
        
        // Pass params to service
        $Kpis = $KpisService->deleteKpis($id, $saleId, $locationId, $year);
        
        return response($Kpis);
    }

    public function destroyBulk(Request $request)
    {
        $KpisService = new UserService();
        
        // Get filter params
        $saleId = $request->input('saleId');
        $locationId = $request->input('locationId');
        $year = $request->input('year');
        $month = $request->input('month');
        $months = $request->input('months'); // có thể là array hoặc chuỗi comma
        
        // Pass params to service for bulk delete
        $Kpis = $KpisService->deleteKpisBulk($saleId, $locationId, $year, $month, $months);
        
        return response($Kpis);
    }
    
    public function import(Request $request)
    {
        
            $KpisService = new UserService();
            $Kpis = $KpisService->storeKpisImport($request->all());

            return response()->json($Kpis, 201);
      
    }

    public function getAllSalesByStatus(string $status)
    {
        $UserService = new UserService();
        $sales = $UserService->getAllSalesByStatus($status);

        return response($sales);
    }

    /**
     * Change sale status (ACTIVE/INACTIVE)
     */
    public function changeSaleStatus(Request $request, string $saleId)
    {
        $UserService = new UserService();
        $payload = $request->only(['status']);
        $result = $UserService->changeSaleStatus($saleId, $payload);
        return response($result);
    }

    /**
     * Change KPI active status for all KPIs of a sale
     * PATCH /api/kpis/status/by-sale?saleId=...  body: { active: boolean }
     */
    public function changeKpiStatusBySale(Request $request)
    {
        $request->validate([
            'saleId' => 'required|string',
            'active' => 'required|boolean',
        ]);

        $UserService = new UserService();
        $saleId = $request->query('saleId');
        $payload = ['active' => $request->boolean('active')];
        $result = $UserService->changeKpiStatusBySale($saleId, $payload);

        return response($result);
    }
	public function getKpisTimeRemaining(Request $request)
	{
		// Debug: Log request params
		\Log::info('getKpisTimeRemaining called with params:', $request->all());
		
		$KpisService = new UserService();
		$Kpis = $KpisService->getKpisTimeRemaining($request);

		// Debug: Log response
		\Log::info('getKpisTimeRemaining response:', $Kpis);

		return response($Kpis);
	}

	/**
	 * Delete all KPIs by saleId, locationId and tenantId
	 */
	public function removeKpisBySale(Request $request)
	{
		Log::info('Admin Gateway - removeKpisBySale called with params:', $request->all());
		
		$KpisService = new UserService();
		$result = $KpisService->removeKpisBySale($request);

		return response($result);
	}

	/**
	 * Reset popup tracking - clear all popup states
	 */
	public function resetPopupTracking()
	{
		Log::info('Admin Gateway - resetPopupTracking called');
		
		$KpisService = new UserService();
		$result = $KpisService->resetPopupTracking();

		return response($result);
	}

   
}
