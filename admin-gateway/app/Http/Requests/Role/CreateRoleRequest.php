<?php

namespace App\Http\Requests\Role;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateRoleRequest extends FormRequest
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
            'name' => 'required|string|max:150',
            'is_super_admin' => 'required|boolean',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Tên role là bắt buộc',
            'name.max' => 'Tên role không được vượt quá 150 ký tự',
            'is_super_admin.required' => 'Trường is_super_admin là bắt buộc',
            'is_super_admin.boolean' => 'Trường is_super_admin phải là true hoặc false',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation()
    {
        $this->merge([
            'is_super_admin' => $this->boolean('is_super_admin', false),
        ]);
    }
}


