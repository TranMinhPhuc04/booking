<?php

namespace App\Http\Requests\Service;

use Illuminate\Foundation\Http\FormRequest;

class ServiceUpdateRequest extends FormRequest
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
            'name' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'category' => 'nullable|string',
            'duration' => 'nullable|string',
            'status' => 'nullable|in:ACTIVE,INACTIVE',
            'max_price' => 'nullable|string',
            'min_price' => 'nullable|string',
            'tag' => 'nullable|array',
            'image_of_service' => 'nullable|string',  // Kiểm tra image_of_service là base64
            'brand_id' => 'nullable|string|exists:brands,id',

            'service_type' => 'nullable|string|in:touch-up,treatment',

            /*             'locations' => 'nullable|array',
            'therapists' => 'nullable|array', */
        ];
    }
}
