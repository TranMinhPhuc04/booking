<?php

namespace App\Http\Controllers\Api\Service;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Eds\EdsPackage\Services\AdminService;
use Eds\EdsPackage\Http\Controllers\BaseController;
use Illuminate\Support\Facades\Log;

class ServiceController extends BaseController
{
    protected $adminService;

    public function __construct(AdminService $adminService)
    {
        $this->adminService = $adminService;
    }


   public function index(Request $request)
{
    $Service = $this->adminService->getAdminService($request);
    return $this->response($Service);
}

    public function getListService(Request $request)
    {
        
        return $this->response($this->adminService->getAdminServiceList($request));
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $Service = $this->adminService->storeAdminService($request->all());
        // Return a JSON response
        return $this->response($Service);
    }
  public function importServices(Request $request)
    {
        $Services = $this->adminService->importServices($request->all());
        // Return a JSON response
        return $this->response($Services);
    }


    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //

        $Service = $this->adminService->showAdminService($id);
        // Return a JSON response
        return $this->response($Service);
    }


    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $service)
    {
        //
        $Service = $this->adminService->updateAdminService($request->all(), $service);
        // Return a JSON response
        return $this->response($Service);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $service)
    {
        //


        $Service = $this->adminService->deleteAdminService($service);
        // Return a JSON response
        return $this->response($Service);
    }
    public function import(Request $request)
    {
        $Service = $this->adminService->importServices($request->all());
        // Return a JSON response
        return $this->response($Service);
    }



}
