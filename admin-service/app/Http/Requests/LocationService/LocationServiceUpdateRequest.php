<?php

namespace App\Http\Requests\LocationService;

use Illuminate\Foundation\Http\FormRequest;

class LocationServiceUpdateRequest extends FormRequest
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
            /*             'location_id' => 'required|string|exists:locations,id', // Explicitly set the connection|exists:locations,id', */
            'services' => 'required|array',
            'services.*' => 'string|exists:booking_db.services,id',
            'brand_id' => 'required|string|exists:brands,id',
        ];
    }
}
