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
        /*         $tenantId = Tenant::current()->id; */
        return [
            // email unique but with tenant_id
            /*        'email' => 'required|email|unique:users,email,NULL,id,tenant_id,' . $tenantId, */

            'email' => 'required|string',
            'password' => 'required|string|min:6',
        ];
    }
}
