<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateUserRequest extends FormRequest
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
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|email|unique:employee_profiles,email',
            'password' => 'required|string|min:8|confirmed',
            'password_confirmation' => 'required|string|min:8',
            'role_id' => 'required|uuid|exists:roles_2,id',
            'brand_id' => 'nullable|uuid|exists:brands,id',
            'date_of_birth' => 'nullable|date|before:today',
            'gender' => 'nullable|in:male,female,other',
            'contact' => 'nullable|array',
            'contact.phone' => 'nullable|string|max:20',
            'contact.address' => 'nullable|string|max:500',
            'skills' => 'nullable|array',
            'skills.*' => 'string|max:100',
            'specialty' => 'nullable|string|max:255',
            'years_of_experience' => 'nullable|integer|min:0|max:50',
            'certification_details' => 'nullable|string|max:1000',
            'status' => 'nullable|string|in:active,inactive',
            'working_type' => 'nullable|string|in:full_time,part_time,contract',
            'rate_per_hour' => 'nullable|numeric|min:0|max:999999.99',
            'availability' => 'nullable|array',
            'availability.*.day' => 'required|string|in:monday,tuesday,wednesday,thursday,friday,saturday,sunday',
            'availability.*.start_time' => 'required|date_format:H:i',
            'availability.*.end_time' => 'required|date_format:H:i|after:availability.*.start_time',
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'first_name.required' => 'First name is required',
            'first_name.max' => 'First name cannot exceed 255 characters',
            'last_name.required' => 'Last name is required',
            'last_name.max' => 'Last name cannot exceed 255 characters',
            'email.required' => 'Email is required',
            'email.email' => 'Please provide a valid email address',
            'email.unique' => 'This email is already registered',
            'password.required' => 'Password is required',
            'password.min' => 'Password must be at least 8 characters',
            'password.confirmed' => 'Password confirmation does not match',
            'password_confirmation.required' => 'Password confirmation is required',
            'role_id.required' => 'Role is required',
            'role_id.uuid' => 'Invalid role format',
            'role_id.exists' => 'Selected role does not exist',
            'brand_id.uuid' => 'Invalid brand format',
            'brand_id.exists' => 'Selected brand does not exist',
            'date_of_birth.date' => 'Please provide a valid date',
            'date_of_birth.before' => 'Date of birth must be before today',
            'gender.in' => 'Gender must be male, female, or other',
            'contact.array' => 'Contact information must be an object',
            'contact.phone.max' => 'Phone number cannot exceed 20 characters',
            'contact.address.max' => 'Address cannot exceed 500 characters',
            'skills.array' => 'Skills must be an array',
            'skills.*.string' => 'Each skill must be a string',
            'skills.*.max' => 'Each skill cannot exceed 100 characters',
            'specialty.max' => 'Specialty cannot exceed 255 characters',
            'years_of_experience.integer' => 'Years of experience must be a number',
            'years_of_experience.min' => 'Years of experience cannot be negative',
            'years_of_experience.max' => 'Years of experience cannot exceed 50',
            'certification_details.max' => 'Certification details cannot exceed 1000 characters',
            'status.in' => 'Status must be active or inactive',
            'working_type.in' => 'Working type must be full_time, part_time, or contract',
            'rate_per_hour.numeric' => 'Rate per hour must be a number',
            'rate_per_hour.min' => 'Rate per hour cannot be negative',
            'rate_per_hour.max' => 'Rate per hour cannot exceed 999999.99',
            'availability.array' => 'Availability must be an array',
            'availability.*.day.required' => 'Day is required for each availability entry',
            'availability.*.day.in' => 'Day must be a valid day of the week',
            'availability.*.start_time.required' => 'Start time is required',
            'availability.*.start_time.date_format' => 'Start time must be in HH:MM format',
            'availability.*.end_time.required' => 'End time is required',
            'availability.*.end_time.date_format' => 'End time must be in HH:MM format',
            'availability.*.end_time.after' => 'End time must be after start time',
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'first_name' => 'first name',
            'last_name' => 'last name',
            'email' => 'email address',
            'password' => 'password',
            'password_confirmation' => 'password confirmation',
            'role_id' => 'role',
            'brand_id' => 'brand',
            'date_of_birth' => 'date of birth',
            'gender' => 'gender',
            'contact.phone' => 'phone number',
            'contact.address' => 'address',
            'specialty' => 'specialty',
            'years_of_experience' => 'years of experience',
            'certification_details' => 'certification details',
            'status' => 'status',
            'working_type' => 'working type',
            'rate_per_hour' => 'rate per hour',
            'availability' => 'availability',
        ];
    }
}
