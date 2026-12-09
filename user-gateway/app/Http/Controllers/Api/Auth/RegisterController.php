<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class RegisterController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function register(RegisterRequest $request)
    {
        DB::beginTransaction();
        try {
  $user = User::create([
    'username' => $request->username,
    'email' => $request->email,
    'password' => Hash::make($request->password),
    'status' => 'ACTIVE',
    'first_name' => $request->first_name, 
    'last_name' => $request->last_name,   
    'phone' => $request->phone,           
]);
        

            Auth::login($user);


            DB::commit();

            return response()->json([
                'status_code' => 200,
                'message' => 'User registered successfully',
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status_code' => 500,
                'error' => 'Registration failed',
                'message' => $e->getMessage(),
            ], 500);
        }
    }
}
