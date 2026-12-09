<?php

namespace App\Http\Controllers\Api\Category;

use Eds\EdsPackage\Http\Controllers\BaseController;
use Eds\EdsPackage\Services\AdminService;
use Illuminate\Http\Request;

class CategoryController extends BaseController
{
    /**
     * Display a listing of the resource.
     */
    protected $adminService;

    public function __construct(AdminService $adminService)
    {
        $this->adminService = $adminService;
    }


    public function index()
    {
        //
        $categories = $this->adminService->getAdminCategories();

        // Return a JSON response
        return $this->response($categories);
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
        //
        $categories = $this->adminService->storeAdminCategory($request->all());
        // Return a JSON response
        return $this->response($categories);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //

        $categories = $this->adminService->showAdminCategories($id);
        // Return a JSON response
        return $this->response($categories);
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
    public function update(Request $request, $ad_category)
    {
        //
        $categories = $this->adminService->updateAdminCategory($request->all(), $ad_category);
        // Return a JSON response
        return $this->response($categories);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $ad_category)
    {
        //


        $categories = $this->adminService->deleteAdminCategory($ad_category);
        // Return a JSON response
        return $this->response($categories);
    }
}
