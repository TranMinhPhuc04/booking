<?php

namespace App\Models;

use App\Models\ServiceBooking;
use App\Models\Location;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    //
    use TenantScoped;
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';
    protected $connection = 'booking_db';
public function serviceBookings()
{
    return $this->hasMany(ServiceBooking::class, 'booking_id');
}
    public function location()
    {
        return $this->belongsTo(Location::class, 'location_id');
    }

}
