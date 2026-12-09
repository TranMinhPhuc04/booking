<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TherapistServicesView2 extends Model
{
    protected $connection = 'booking_db';

    use HasFactory;

    protected $table = 'therapist_services_view2'; // let table name is view

    public $timestamps = false; // Because view dont have timestamps

    protected $casts = [
        'id' => 'string',
        'services' => 'array',
        'locations' => 'array',
        'availability' => 'array',
        'contact' => 'array',
        'skills' => 'array',
    ];
}
