<?php
// app/Models/QuizQuestion.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Support\Str;

class QuizQuestion extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'quiz_questions';
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'note',
        'position',
        'is_required',
        'company_id',
        'consent_form_id',
        'question',
        'question_type',
        'options',
        'status',
        'created_by_admin_id',
    ];

    protected $casts = [
        'options' => 'array',
    ];

    // Tự động sinh UUID nếu chưa có
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->{$model->getKeyName()})) {
                $model->{$model->getKeyName()} = (string) Str::uuid();
            }
        });
    }
    public function company()
    {
        return $this->belongsTo(Company::class);
    }
}
