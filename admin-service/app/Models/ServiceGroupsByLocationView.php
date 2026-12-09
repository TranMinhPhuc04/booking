<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ServiceGroupsByLocationView extends Model
{
    protected $connection = 'booking_db';
    use HasFactory;
    protected $table = 'service_groups_by_location_view'; // let table name is view
    public $timestamps = false; // Because view dont have timestamps

    protected $casts = [
        'id' => 'string',
        'tenant_id' => 'string',
        'name' => 'string',
        'location_id' => 'string',
        'location_name' => 'string',
    ];
}
