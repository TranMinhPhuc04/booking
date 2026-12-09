<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;

class BookingRequest extends Model
{
    //
    use TenantScoped;

    protected $connection = 'booking_db';
}
