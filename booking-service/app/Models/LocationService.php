<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class LocationService extends Model
{
    //
    use TenantScoped, HasUuids;
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'location_service';

    /**
     * The primary key associated with the table.
     *
     * @var string
     */
    protected $primaryKey = 'id';

    /**
     * Indicates if the IDs are auto-incrementing.
     *
     * @var bool
     */
    public $incrementing = false;

    /**
     * The data type of the primary key.
     *
     * @var string
     */
    protected $keyType = 'string';

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    protected $fillable = [
        'tenant_id',
        'brand_id',
        'location_id',
        'service_id',
    ];

    /**
     * Relationships.
     */

    // Location relationship
    public function location()
    {
        return $this->belongsTo(Location::class, 'location_id');
    }

    // Service relationship
    public function service()
    {
        return $this->belongsTo(Service::class, 'service_id');
    }
}
