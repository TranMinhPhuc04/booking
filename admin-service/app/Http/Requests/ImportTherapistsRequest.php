<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ImportTherapistsRequest extends FormRequest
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
     */
    public function rules(): array
    {
        return [
            'therapists' => 'required|array',
            'therapists.*.first_name' => 'required|string|max:255',
            'therapists.*.last_name' => 'nullable|string|max:255',
            'therapists.*.gender' => 'nullable|in:MALE,FEMALE,OTHER',
            'therapists.*.date_of_birth' => 'nullable|date',
            'therapists.*.contact' => 'nullable|array',
            'therapists.*.contact.phone_number' => 'nullable|string',
            'therapists.*.contact.email' => 'nullable|email',
            'therapists.*.skills' => 'nullable|array',
            'therapists.*.specialty' => 'nullable|string|max:255',
            'therapists.*.certification_details' => 'nullable|string',
            'therapists.*.years_of_experience' => 'nullable|integer|min:0',
            'therapists.*.payment_method' => 'nullable|string|max:255',
            'therapists.*.account_number' => 'nullable|string|max:255',
            'therapists.*.bank_name' => 'nullable|string|max:255',
            'therapists.*.swift_code' => 'nullable|string|max:255',
            'therapists.*.services' => 'required|array',
            'therapists.*.services.*' => 'uuid',
            'therapists.*.locations' => 'nullable|array',
            'therapists.*.locations.*' => 'uuid|exists:locations,id',
            'therapists.*.availability' => 'nullable|array',
            'therapists.*.working_type' => 'nullable|in:fulltime,parttime',
            'therapists.*.rate_per_hour' => 'nullable|numeric|min:0',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'therapists.required' => 'Danh sách therapists là bắt buộc.',
            'therapists.array' => 'Therapists phải là một mảng.',
            'therapists.*.first_name.required' => 'Tên là bắt buộc.',
            'therapists.*.services.required' => 'Services là bắt buộc cho mỗi therapist.',
            'therapists.*.services.array' => 'Services phải là một mảng.',
        ];
    }
} 