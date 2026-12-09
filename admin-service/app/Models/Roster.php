<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Roster extends Model
{
    use TenantScoped;
    use HasFactory, HasUuids;
    
    protected $connection = 'booking_db';
    protected $table = 'rosters';   
    protected $fillable = [
        'id',
        'therapist_id',
        'location_id',
        'work_hours',
        'break_time',
        'days_off',
        'created_at',
        'updated_at',
    ];
    protected $hidden = [
        'created_at',
        'updated_at'
    ];
    protected $casts = [
        'id' => 'string',
        'work_hours' => 'array',
        'break_time' => 'array',
        'days_off' => 'array',
    ];
}
