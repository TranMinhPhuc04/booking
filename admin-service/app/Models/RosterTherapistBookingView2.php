<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RosterTherapistBookingView2 extends Model
{
    protected $connection = 'booking_db';
    use HasFactory;
    protected $table = 'roster_therapist_booking_view2'; // let table name is view
    public $timestamps = false; // Because view dont have timestamps

    protected $casts = [
        'roster_id' => 'string',
        'location_id' => 'string',
        'employee_id' => 'string',
        'service_bookings' => 'array',
        'work_hours' => 'array',
        'break_time' => 'array',
        'tenant_id' => 'string',
        'days_off' => 'array',
        'total_revenue' => 'double',
    ];
}
