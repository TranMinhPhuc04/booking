<?php

namespace App\Http\Controllers\Api\ServiceGroup;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

use Eds\EdsPackage\Services\ServiceGroupService;
use Eds\EdsPackage\Services\AdminService;
use Eds\EdsPackage\Http\Controllers\BaseController;

class ServiceGroupController extends BaseController
{
    protected $serviceGroupService;

    public function __construct(AdminService $serviceGroupService)
    {
        $this->serviceGroupService = $serviceGroupService;
    }

    // Get all service groups
    public function index()
    {

        $serviceGroups = $this->serviceGroupService->getAllServiceGroups();

        return $this->response($serviceGroups);
    }
    public function getServicesByGroupId($groupId)
    {
        // Truy vấn các dịch vụ thuộc nhóm dịch vụ
        $serviceGroup = ServiceGroup::findOrFail($groupId);
        return $serviceGroup->services;  // Giả sử rằng mối quan hệ giữa ServiceGroup và Service đã được định nghĩa
    }
    // Store a new service group
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
        ]);

        $serviceGroup = $this->serviceGroupService->storeServiceGroup($request->all());

        return $this->response($serviceGroup);
    }

    // Show a specific service group
    public function show($id)
    {
        $serviceGroup = $this->serviceGroupService->showServiceGroup($id);

        return $this->response($serviceGroup);
    }
   // Show a specific service group
    public function showServiceGroupLocation($id)
    {
        $serviceGroup = $this->serviceGroupService->showServiceGroupLocation($id);

        return   $serviceGroup;
    }

    // Update a specific service group
    public function update(Request $request, $id)
    {
        $request->validate([
            'name' => 'required|string|max:255',
        ]);

        $serviceGroup = $this->serviceGroupService->updateServiceGroup($request->all(), $id);

        return $this->response($serviceGroup);
    }

    // Delete a service group
    public function destroy($id)
    {
        $serviceGroup = $this->serviceGroupService->deleteServiceGroup($id);

        return $this->response($serviceGroup);
    }
}
