<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Roster extends Model
{
    use HasFactory, TenantScoped;

    protected $fillable = [
        'therapist_id',
        'location_id',
        'work_hours',
        'break_time',
        'days_off'
    ];

    protected $casts = [
        'work_hours' => 'array',
        'break_time' => 'array',
        'days_off' => 'array'
    ];

    public function therapist()
    {
        return $this->belongsTo(Therapist::class, 'therapist_id');
    }

    public function location()
    {
        return $this->belongsTo(Location::class);
    }
}
