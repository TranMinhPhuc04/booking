<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;

class BookingStatusHistory extends Model
{
    //
    use TenantScoped;

    protected $connection = 'booking_db';
}
