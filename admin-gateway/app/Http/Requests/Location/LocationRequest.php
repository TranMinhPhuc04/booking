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
            'name' => 'required|string',

            'address' => 'required|array',
            'address.street' => 'required|string',
            'address.city' => 'required|string',
            'address.state' => 'required|string',
            'address.postal_code' => 'required|string',
            'address.country' => 'required|string',

            'contact' => 'required|array',
            'contact.phone_number' => 'required|string',
            'contact.email' => 'required|email',

            'business_hours' => 'required|array',
            'business_hours.*' => 'array',
            'business_hours.*.status' => 'required|in:on,off',
            'business_hours.*.hours' => 'nullable|string',

            'services' => 'array',
            'services.*' => 'exists:booking_db.services,id',

            'therapists' => 'array',
            'therapists.*' => 'exists:employee_profiles,id',

            'lat' => 'nullable|numeric|between:-90,90',
            'long' => 'nullable|numeric|between:-180,180',

            'status' => 'required|in:ACTIVE,INACTIVE',
            'created_by_admin_id' => 'required|uuid|exists:admins,id',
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
