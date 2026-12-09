<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use App\Models\Service;


class Location extends Model
{
    use HasFactory, HasUuids, TenantScoped;

    protected $connection = 'mysql';

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'name',
        'address',
        'contact',
        'business_hours',
        'brand_id',
        'status',
        'lat',
        'long',
        'created_by_admin_id',
    ];
    protected $hidden = [
        'tenant_id',
        'created_by_admin_id',
    ];
    protected $casts = [
        'address' => 'array',
        'contact' => 'array',
        'business_hours' => 'array',
    ];

    /**
     * Many-to-Many relationship with Service through the LocationService pivot table.
     */
    public function services()
    {
        return $this->belongsToMany(Service::class, 'location_services', 'location_id', 'service_id')
            ->withTimestamps();
    }

 public function location()
    {
        return $this->hasMany(Location::class, 'location_id');
    }

    /**
     * One-to-Many relationship with LocationService.
     */
    public function locationServices()
    {
        return $this->hasMany(LocationService::class, 'location_id');
    }

    /**
     * Many-to-Many relationship with Therapist.
     */
    public function therapists()
    {
        return $this->belongsToMany(EmployeeProfile::class, 'employee_locations', 'location_id', 'therapist_id');
    }

    /**
     * Check for pending bookings (example placeholder method).
     */
    public function hasPendingBookings()
    {
        // Logic to check for pending bookings
        return false; // Replace with actual logic
    }
}
