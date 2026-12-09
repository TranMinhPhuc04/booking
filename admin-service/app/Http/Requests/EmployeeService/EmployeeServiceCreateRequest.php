<?php

namespace App\Http\Requests\EmployeeService;

use Illuminate\Foundation\Http\FormRequest;

class EmployeeServiceCreateRequest extends FormRequest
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
            //
            'service_id' => 'required|string|exists:booking_db.services,id',
            'employee_artist_profile_id' => 'required|exists:therapists,id', // or 'employee_id' if you use Employee model
            'brand_id' => 'required|string|exists:brands,id',
        ];
    }
}
