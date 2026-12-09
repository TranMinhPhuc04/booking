<?php

namespace App\Http\Requests\Auth;

use Eds\EdsPackage\Http\Requests\BaseRequest;

class LoginRequest extends BaseRequest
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
        return [

            'password' => 'required|string',
            'account' => 'required|string',
        ];
    }
    public function validateAccount()
    {
        $account = $this->input('account');
        // Check if account is email or username
        if (filter_var($account, FILTER_VALIDATE_EMAIL)) {
            // If it's an email, validate it exists in the database
            return ['email' => 'required|email|exists:users,email'];
        } else {
            // If it's not an email, treat it as a username and validate it exists in the database
            return ['username' => 'required|string|exists:users,username'];
        }
    }
}
