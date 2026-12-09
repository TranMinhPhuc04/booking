<?php

namespace App\Http\Requests\TherapistBusyTime;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Contracts\Validation\Validator;

class UpdateTherapistBusyTimeRequest extends FormRequest
{
    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        return [
            'therapist_id' => 'sometimes|required|string|exists:employee_profiles,id',
            'from_time' => 'sometimes|required|date_format:Y-m-d H:i:s',
            'to_time' => 'sometimes|required|date_format:Y-m-d H:i:s|after:from_time',
            'description' => 'nullable|string',
            'prevent_online_booking' => 'nullable|boolean',
        ];
    }

    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'status' => 'error',
            'message' => 'Validation failed',
            'errors' => $validator->errors(),
        ], 422));
    }
}

