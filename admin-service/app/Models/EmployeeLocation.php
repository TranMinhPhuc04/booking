<?php

namespace App\Models;

use App\Models\Location;
use App\Models\EmployeeProfile;
use App\Models\Admin;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Eds\EdsPackage\Traits\TenantScoped;

class EmployeeLocation extends Model
{
    use HasFactory, HasUuids;
    protected $table = 'employee_locations';
    protected $primaryKey = 'id';
    protected $keyType = 'string';
    public $incrementing = false;
    protected $fillable = [
        'id',
        'location_id',
        'therapist_id',
        'created_by_admin_id',
    ];
    protected $casts = [
        'id' => 'string',
        'location_id' => 'string',
        'therapist_id' => 'string',
        'created_by_admin_id' => 'string',
    ];

    /**
     * Define the relationship to the location.
     *
     * @return \Illuminate\Database\Eloquent\Relations\BelongsTo
     */
    public function location()
    {
        return $this->belongsTo(Location::class, 'location_id');
    }

    /**
     * Define the relationship to the employee profile.
     *
     * @return \Illuminate\Database\Eloquent\Relations\BelongsTo
     */
    public function employeeProfile()
    {
        return $this->belongsTo(EmployeeProfile::class, 'therapist_id');
    }
    /**
     * Define the relationship to the admin who created the record.
     *
     * @return \Illuminate\Database\Eloquent\Relations\BelongsTo
     */
    public function createdByAdmin()
    {
        return $this->belongsTo(Admin::class, 'created_by_admin_id');
    }
}
