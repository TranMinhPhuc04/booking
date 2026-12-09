<?php

namespace App\Http\Requests\Service;

use Illuminate\Foundation\Http\FormRequest;

class ServiceCreateRequest extends FormRequest
{
    /**
     * Xác định xem người dùng có quyền gửi yêu cầu này không.
     *
     * @return bool
     */
    public function authorize()
    {
        return true; // Hoặc tùy chỉnh quyền truy cập của bạn
    }

    /**
     * Lấy các quy tắc xác thực cho yêu cầu.
     *
     * @return array
     */
    public function rules()
    {
        return [
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'category' => 'required|array',
            'duration' => 'required|string',
            'max_price' => 'required|numeric',
            'min_price' => 'required|numeric',
            'locations' => 'required|array',
            'therapists' => 'required|array',
            'status' => 'nullable|string',
            'image_of_service' => 'required|string',  // Kiểm tra image_of_service là base64
            'brand_id' => 'required',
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
            'name.required' => 'Service name is required.',
            'description.required' => 'Description is required.',
            'category.required' => 'Service category is required.',
            'image_of_service.required' => 'Service image is required.',
            'image_of_service.string' => 'The image must be a valid base64 encoded string.',
            'brand_id' => 'required',
        ];
    }
}
