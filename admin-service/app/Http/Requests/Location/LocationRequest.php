<?php

namespace App\Http\Requests\Location;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;
class LocationRequest extends FormRequest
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
        $rules = [
            'name' => 'nullable|string',
        //    'brand_id' => 'nullable|string',
            'address' => 'nullable|array',
            'timezone' => 'nullable|string',

            'contact' => 'nullable|array',
            'business_hours' => 'nullable|array',
            'created_by_admin_id' => 'nullable|exists:admins,id',
            'status' => 'nullable|in:ACTIVE,INACTIVE',
            'lat' => 'nullable|numeric',
            'long' => 'nullable|numeric',
        ];

        if ($this->isMethod('patch') || $this->isMethod('put')) {
            foreach ($rules as $key => $value) {
                $rules[$key] = str_replace('required', 'nullable', $value);
            }
        }

        return $rules;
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
