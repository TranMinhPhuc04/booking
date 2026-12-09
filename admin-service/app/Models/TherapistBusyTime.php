<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class TherapistBusyTime extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $table = 'therapist_busy_times';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'therapist_id',
        'from_time',
        'to_time',
        'description',
        'prevent_online_booking',
    ];

    protected $casts = [
        'from_time' => 'datetime',
        'to_time' => 'datetime',
        'prevent_online_booking' => 'boolean',
    ];

    public function therapist()
    {
        return $this->belongsTo(EmployeeProfile::class, 'therapist_id');
    }
}

