<?php

namespace App\Models;

use App\Models\EmployeeProfile;
use App\Models\Service;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class EmployeeService extends Model
{
    //
    use HasFactory, HasUuids, SoftDeletes;

    protected $connection = 'booking_db';
    protected $table = 'employee_services';


    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    protected $fillable = [
        'employee_artist_profile_id',
        'brand_id',
        'service_id',
    ];


    /**
     * Relationships (define as needed)
     */
    public function employeeProfile()
    {
        return $this->belongsTo(EmployeeProfile::class, 'employee_artist_profile_id');
    }


    public function service()
    {
        return $this->belongsTo(Service::class, 'service_id');
    }
}
