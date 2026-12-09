<?php

namespace App\Http\Controllers\Api;


use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\EmployeeService;
use App\Models\Service;
use App\Models\Therapist; // or Employee if you're using that model
use App\Http\Requests\EmployeeService\EmployeeServiceCreateRequest;

class EmployeeServiceController extends Controller
{
    // Display a listing of the employee services
    public function index()
    {
        $employeeServices = EmployeeService::with('therapist', 'service')->get();
        return response()->json($employeeServices);
    }

    // Store a newly created employee service in storage
    public function store(EmployeeServiceCreateRequest $request)
    {
        try {

            // Create the EmployeeService record
            $employeeService = EmployeeService::create($request->all());

            // Return a success response with the created data
            return response()->json([
                'message' => 'Employee_Service_created_successfully',
                'data' => $employeeService
            ], 201);
        } catch (\Exception $e) {
            // Catch any exceptions and return a failure response with error details
            return response()->json([
                'message' => 'An error occurred while creating the Employee Service',
                'error' => $e->getMessage()
            ], 500); // Internal Server Error
        }
    }

    // Display the specified employee service
    public function show($id)
    {
        $employeeService = EmployeeService::with('therapist', 'service')->findOrFail($id);
        return response()->json($employeeService);
    }

    // Update the specified employee service in storage
    public function update(Request $request, $id)
    {
        $request->validate([
            'service_id' => 'required|exists:services,id',
            'employee_id' => 'required|exists:therapists,id', // or 'employee_id' if you use Employee model
        ]);

        $employeeService = EmployeeService::findOrFail($id);
        $employeeService->update($request->all());
        return response()->json([
            'message' => 'Employee_Service_updated_successfully',
            'data' => $employeeService
        ]);
    }

    // Remove the specified employee service from storage
    public function destroy($id)
    {
        $employeeService = EmployeeService::findOrFail($id);
        $employeeService->delete();
        return response()->json([
            'message' => 'Employee Service deleted successfully'
        ]);
    }
}
