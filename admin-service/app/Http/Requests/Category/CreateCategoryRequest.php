<?php

namespace App\Http\Requests\Category;

use Eds\EdsPackage\Http\Requests\BaseRequest;

class CreateCategoryRequest extends BaseRequest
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
            //
            'name' => 'required|string',
            'parent_id' => 'nullable',
            'status' => 'required|in:ACTIVE,INACTIVE',
            'cate_type' => 'required|in:PRODUCT,SERVICE',
            'brand_id' => 'required|string|exists:brands,id',
        ];
    }
}
