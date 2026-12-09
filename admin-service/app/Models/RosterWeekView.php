<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RosterWeekView extends Model
{
    protected $connection = 'booking_db';

    use HasFactory;

    protected $table = 'roster_week_view'; // let table name is view

    public $timestamps = false; // Because view dont have timestamps

    protected $casts = [
        'location_id' => 'string',
        'week' => 'array',
        'employees' => 'array',
    ];
}
