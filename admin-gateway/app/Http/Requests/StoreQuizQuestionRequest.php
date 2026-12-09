<?php


namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreQuizQuestionRequest extends FormRequest
{
    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        return [
            'tenant_id'            => 'nullable|uuid',
            'brand_id'             => 'nullable|uuid',
            'quiz_id'              => 'required|uuid|exists:quizzes,id',
            'question'             => 'required|string',
            'question_type'        => 'required|in:single,multiple,text',
            'options'              => [
                'array',
                'required_if:question_type,single',
                'required_if:question_type,multiple',
            ],
            'options.*'            => 'string',
            'status'               => 'required|in:active,inactive',
            'created_by_admin_id'  => 'nullable|uuid|exists:admins,id',
        ];
    }
}
