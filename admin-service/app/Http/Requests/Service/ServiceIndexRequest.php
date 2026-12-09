<?php

namespace App\Http\Requests\Service;

use Illuminate\Foundation\Http\FormRequest;

class ServiceIndexRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Lấy các quy tắc xác thực cho yêu cầu.
     *
     * @return array
     */
    public function rules()
    {
        return [
            'location_id' => 'nullable|string',  // Kiểm tra location_id có tồn tại và là số nguyên |exists:locations,id
            'category_id' => 'nullable|string',  // Kiểm tra category_id có tồn tại và là số nguyên |exists:categories,id
            'keyword' => 'nullable|string|max:255',  // Kiểm tra keyword có thể là chuỗi và tối đa 255 ký tự
            'status' => 'nullable|string|in:ACTIVE,INACTIVE',  // Kiểm tra status có thể là 'ACTIVE' hoặc 'INACTIVE'
            'page' => 'nullable|integer|min:1',  // Kiểm tra page là số nguyên và lớn hơn hoặc bằng 1
            'per_page' => 'nullable|integer|min:1|max:100',  // Kiểm tra per_page là số nguyên và trong khoảng 1-100
        ];
    }

    /**
     * Lấy các thông điệp lỗi xác thực tùy chỉnh.
     *
     * @return array
     */
    public function messages()
    {
        return [
            'location_id.exists' => 'The selected location ID is invalid.',
            'category_id.exists' => 'The selected category ID is invalid.',
            'status.in' => 'The status must be either ACTIVE or INACTIVE.',
            'per_page.max' => 'Per page must be less than or equal to 100.',
        ];
    }
}
