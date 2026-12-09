<?php

namespace App\Http\Requests\Auth;

use Eds\EdsPackage\Http\Requests\BaseRequest;
use Eds\EdsPackage\Models\Tenant;

class RegisterRequest extends BaseRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        // $tenantId = Tenant::current()->id;
        return [
            // email unique but with tenant_id
            // 'email' => 'required|email|unique:users,email,NULL,id,tenant_id,' . $tenantId,
            'username' => 'required|string|max:255|unique:users,username',
            'email' => 'required|string|email|max:255|unique:users,email',
            'password' => 'required|string|min:6',
            // 'first_name' => 'required|string|max:255',
            // 'last_name' => 'required|string|max:255',
            // 'phone' => 'required|string|max:20',
        ];
    }
    public function messages(): array
    {
        return [
            'username.required' => 'Username is required.',
            'username.unique' => 'Username already exists.',
            'email.required' => 'Email is required.',
            'email.unique' => 'Email already exists.',
            'password.required' => 'Password is required.',
            'password.min' => 'Password must be at least 8 characters.',
            // 'first_name.required' => 'First name is required.',
            // 'last_name.required' => 'Last name is required.',
            // 'phone.required' => 'Phone number is required.',

        ];
    }
}
