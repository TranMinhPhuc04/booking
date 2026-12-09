<?php

namespace App\Models;

use App\Models\Location;
use App\Models\Service;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class LocationService extends Model
{

    protected $connection = 'booking_db';
    protected $table = 'location_services';  // Chỉ định tên bảng nếu khác mặc định

    use HasUuids, HasFactory;

    public $incrementing = false;


    protected $keyType = 'string';

    protected $fillable = [
        'brand_id',
        'location_id',
        'service_id',
    ];

    /**
     * Relationships.
     */
    public function location()
    {
        return $this->belongsTo(Location::class, 'location_id');
    }

    public function service()
    {
        return $this->belongsTo(Service::class, 'service_id'); // Ensure 'service_id' is correct
    }
}
