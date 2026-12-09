<?php

namespace App\Http\Requests\Service;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class ServiceCreateRequest extends FormRequest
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
            'name' => 'required|string|max:255',

            // 'description' => 'nullable|string',
            // 'category_id' => 'required|string',
            // 'duration' => 'required|integer',
            // 'price' => 'required|numeric',
            // 'tag' => 'nullable|array',
            // 'image_of_service' => 'nullable|string',
            // 'created_by_admin_id' => 'required|uuid|exists:admins,id',
            // 'service_group_id' => 'required|string|exists:booking_db.service_groups,id',
            // 'visibility' => 'nullable|string|in:public,private',
            // 'is_complementary' => 'nullable|boolean',

        ];
    }
    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'message' => 'Validation failed',
            'errors' => $validator->errors(),
            'code' => 2
        ], 200));
    }
}
