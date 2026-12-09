<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
 // 👉 Đổi đúng namespace của service

use Eds\EdsPackage\Services\BookingService;
class CustomerController extends Controller
{
    protected $BookingService;

    public function __construct(BookingService $BookingService)
    {
        $this->BookingService = $BookingService;
    }

    public function index(Request $request)
    {
        $customers = $this->BookingService->getAllCustomers($request);
        return response()->json($customers);
    }

    public function show(string $id)
    {
        $customer = $this->BookingService->showCustomer($id);

        if (isset($customer['error'])) {
            return response()->json(['error' => 'Customer not found'], 404);
        }

        return response()->json($customer);
    }

    public function store(Request $request)
    {
        try {
            $customer = $this->BookingService->storeCustomers($request->all());
            return response()->json($customer, 201);
        } catch (\Throwable $th) {
            Log::error("Error creating Customer: " . $th->getMessage());

            return response()->json([
                'error' => $th->getMessage(),
                'file' => $th->getFile(),
                'line' => $th->getLine(),
                'trace' => $th->getTraceAsString(),
            ], 500);
        }
    }

    public function update(Request $request, string $id)
    {
        $customer = $this->BookingService->updateCustomer($request->all(), $id);

        if (isset($customer['error'])) {
            return response()->json(['error' => 'Failed to update Customer'], 400);
        }

        return response()->json($customer);
    }

    public function destroy(string $id)
    {
        $customer = $this->BookingService->deleteCustomer($id);

        if (isset($customer['error'])) {
            return response()->json(['error' => 'Failed to delete Customer'], 400);
        }

        return response()->json(['message' => 'Customer deleted successfully'], 200);
    }
}
