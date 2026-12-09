<?php
// app/Models/ConsentForm.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class ConsentForm extends Model
{
    use SoftDeletes;

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'company_id',
        'name',
        'description',
        'position',
        'favorite'
    ];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($m) {
            if (empty($m->id)) {
                $m->id = (string) Str::uuid();
            }
        });
    }

    // Quan hệ về company
    public function company()
    {
        return $this->belongsTo(Company::class, 'company_id');
    }

    // Một consent form có nhiều quiz questions
    public function quizQuestions()
    {
        return $this->hasMany(QuizQuestion::class, 'consent_form_id')
            ->orderBy('created_at');
    }
}
