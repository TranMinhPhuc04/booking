<?php
// app/Http/Resources/QuizQuestionResource.php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class QuizQuestionResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id'                   => $this->id,
            'tenant_id'            => $this->tenant_id,
            'brand_id'             => $this->brand_id,
            'quiz_id'              => $this->quiz_id,
            'question'             => $this->question,
'is_required' => $this->is_required,
            'question_type'        => $this->question_type,
            'options'              => $this->options,
            'status'               => $this->status,
            'created_by_admin_id'  => $this->created_by_admin_id,
            'created_at'           => $this->created_at->toDateTimeString(),
            'updated_at'           => $this->updated_at->toDateTimeString(),
        ];
    }
}
