<?php

namespace App\Http\Requests\Therapist;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Contracts\Validation\Validator;

class TherapistIndexRequest extends FormRequest
{
    public function authorize()
    {
        return true; 
    }

    public function rules()
    {
        $rules = [
            'first_name' => 'nullable|string',
            'last_name' => 'nullable|string',
            'tenant_id' => 'string',
            'brand_id' => 'string',
            'date_of_birth' => 'nullable',
            'gender' => 'nullable|in:MALE,FEMALE,OTHER',
            'payment_method' => 'nullable|string',
            'account_number' => 'nullable|string',
            'bank_name' => 'nullable|string',
            'swift_code' => 'nullable|string',
            'is_verified' => 'nullable|boolean',
            'created_by_admin_id' => 'nullable|string',
            'contact' => 'nullable|array',
            'years_of_experience' => 'nullable|integer',
            'certification_details' => 'nullable|string',
            'availability' => 'nullable',
            'status' => 'nullable|in:ACTIVE,INACTIVE',
            'specialty' => 'nullable|string',
            'services'=>'array',
            'services.*'=>'exists:booking_db.services,id',
            'locations'=>'array',
            'locations.*'=>'exists:locations,id',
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
