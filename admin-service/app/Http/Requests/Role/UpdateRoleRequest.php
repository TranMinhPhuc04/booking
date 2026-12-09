<?php

namespace App\Http\Requests\Role;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRoleRequest extends FormRequest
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
        $roleId = $this->route('role');
        $tenantId = $this->header('X-Tenant-ID');
        
        return [
            'name' => 'sometimes|required|string|max:150',
            'code' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                'regex:/^[a-z0-9_]+$/',
                Rule::unique('roles_2', 'code')
                    ->ignore($roleId)
                    ->where(function ($query) use ($tenantId) {
                        return $query->where('tenant_id', $tenantId);
                    })
            ],
            'description' => 'nullable|string',
            'status' => 'nullable|in:ACTIVE,DEACTIVE,BANNED',
            'is_system' => 'nullable|boolean',
            'is_super_admin' => 'nullable|boolean',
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
            'code.required' => 'Mã role là bắt buộc',
            'code.max' => 'Mã role không được vượt quá 100 ký tự',
            'code.regex' => 'Mã role chỉ được chứa chữ thường, số và dấu gạch dưới',
            'code.unique' => 'Mã role đã tồn tại trong tenant này',
            'status.in' => 'Trạng thái phải là ACTIVE, DEACTIVE hoặc BANNED',
            'is_system.boolean' => 'Trường is_system phải là true hoặc false',
            'is_super_admin.boolean' => 'Trường is_super_admin phải là true hoặc false',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation()
    {
        $this->merge([
            'is_system' => $this->boolean('is_system'),
            'is_super_admin' => $this->boolean('is_super_admin'),
        ]);
    }
}
