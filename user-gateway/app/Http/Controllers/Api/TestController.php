<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class TestController extends Controller
{
    public function store(Request $request)
    {
        // Validate the incoming request
        $validatedData = $request->validate([
            'tenant_id' => 'required|integer',
            'name' => 'required|string',
            'image_of_service' => 'required|string',
            'max_price' => 'required|numeric',
            'min_price' => 'required|numeric',
            'time' => 'required|integer',
            'description' => 'required|string',
            'created_by_admin_id' => 'required|integer',
        ]);

        // Return the validated data as a response
        return response()->json([
            'status' => 'success',
            'data' => $validatedData,
        ]);
    }
}
