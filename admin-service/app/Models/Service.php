<?php

namespace App\Models;

use App\Models\ServiceGroup;
use App\Models\Location;
use App\Models\EmployeeService;
use App\Models\LocationService;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\SoftDeletes;

class Service extends Model
{
    use HasFactory, HasUuids, TenantScoped, SoftDeletes;

    protected $connection = 'booking_db';
    protected $table = 'services';

    protected $fillable = [
        'name',
        'image_of_service',
        'price',
        'duration',
        'deposit',
        'description',
        'brand_id',
        'category_id',
        'status',
        'tag',
        'created_by_admin_id',
        'service_group_id', // Add the service_group_id here
        'service_type', // Add the service_type here
        'tenant_id',
        'visibility',
        'beforeTouchUpDate',
        'consent_form_link',

        'is_complementary',
        'service_type',

    ];
    protected $hidden = [
        "tenant_id",
        'brand_id',
        'created_by_admin_id',
        "created_at",
        "updated_at",
        "deleted_at"
    ];

    protected $casts = [
        'id' => 'string',
        'tag' => 'array',
        'is_complementary' => 'boolean',
    ];

    /**
     * Relationship with ServiceGroup (Level 1).
     */
    public function serviceGroup()
    {
        return $this->belongsTo(ServiceGroup::class, 'service_group_id');
    }

    public function locations()
    {
        return $this->belongsToMany(Location::class, 'location_services', 'service_id', 'location_id')
            ->withTimestamps();
    }

    /**
     * One-to-Many relationship with EmployeeService.
     */
    public function employeeServices()
    {
        return $this->hasMany(EmployeeService::class, 'service_id');
    }

    /**
     * One-to-Many relationship with LocationService.
     */
    public function locationServices()
    {
        return $this->hasMany(LocationService::class, 'service_id');
    }
}
