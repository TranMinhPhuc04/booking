<?php

namespace App\Models;


use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TherapistDailyTarget extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id',
        'brand_id',
        'location_id',
        'therapist_id',
        'therapist_name',
        'target_date',
        'target_amount',
    ];
}
