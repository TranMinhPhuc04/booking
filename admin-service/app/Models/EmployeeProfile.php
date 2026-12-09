<?php

namespace App\Models;


use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EmployeeProfile extends Model
{
    use HasFactory, SoftDeletes, TenantScoped;
    protected $connection = 'mysql';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $table = 'employee_profiles';

    protected $fillable = [
        'id',
        'admin_id',
        'color',
        'email',  // Thêm email field
        'brand_id',
        'first_name',
        'last_name',
        'date_of_birth',
        'gender',
        'avatar',
        'payment_method',  // Thêm vào
        'account_number',
        'bank_name',  // Thêm vào
        'swift_code',  // Thêm vào
        'is_verified',
        'created_at',
        'updated_at',
        'deleted_at',
        'created_by_admin_id',
        'role_id',
        'new_role_id',  // Thêm vào để hỗ trợ Role2
        'specialty',  // Thêm vào
        'contact',
        'skills',
        'years_of_experience',  // Thêm vào
        'certification_details',  // Thêm vào
        'status',
        'availability',
        'working_type',  // Thêm vào
        'rate_per_hour',  // Thêm vào
    ];


    protected $casts = [
        'id' => 'string',
        'is_verified' => 'boolean',
        'date_of_birth' => 'date',
        'skills' => 'array',
        'contact' => 'array',
        'tenant_id', // Ensure tenant_id is fillable
        'bookingtime_avai' => 'array',
        'availability' => 'array',
    ];

    protected $hidden = [

        'created_at',
        'updated_at',
        'deleted_at',
        'admin_id',
        'created_by_admin_id',
        'role_id',
        'admin_id',

        'tenant_id',
        'brand_id',
    ];

    protected $appends = ['name'];

    public function getNameAttribute()
    {
        return $this->first_name . ' ' . $this->last_name;
    }



    public function role()
    {
        return $this->belongsTo(Role::class, 'role_id');
    }

    public function role2()
    {
        return $this->belongsTo(Role2::class, 'new_role_id');
    }

    public function scopeWithRole($query, $roleName)
    {
        return $query->whereHas('role', function ($q) use ($roleName) {
            $q->where('name', $roleName);
        });
    }
    public function employeeServices()
    {
        return $this->hasMany(EmployeeService::class, 'employee_artist_profile_id');
    }
 public function availabilities(): HasMany
    {
        return $this->hasMany(TherapistAvailability::class, 'therapist_id', 'id');
    }
    public function busyTimes()
    {
        return $this->hasMany(TherapistBusyTime::class, 'therapist_id', 'id');
    }
    public function serviceBookings()
    {
        return $this->hasMany(ServiceBooking::class, 'therapist_id', 'id');
    }
    public function services()
    {
        return $this->belongsToMany(Service::class, 'employee_services', 'employee_artist_profile_id', 'service_id');
    }

    public function locations()
    {
        return $this->belongsToMany(Location::class, 'employee_locations', 'therapist_id', 'location_id');
    }

    public function userPermissions2()
    {
        return $this->hasMany(UserPermission2::class, 'user_id');
    }

    public function tenants()
    {
        return $this->belongsToMany(
            \Eds\EdsPackage\Models\Tenant::class,
            'tenant_user',
            'user_id',
            'tenant_id'
        )
            ->withPivot('role')
            ->withTimestamps();
    }
 public function scopeSearchTerms(Builder $query, string $term, array $creatorIds = []): Builder
    {
        return $query->where(function($q) use ($term, $creatorIds) {
            // 1. Therapist name
            $q->whereRaw("CONCAT(first_name,' ',last_name) LIKE ?", ["%{$term}%"])
            
              // 2. Hoặc qua serviceBookings
             ->orWhereHas('serviceBookings', function($sb) use ($term, $creatorIds) {
                 $sb->where(function($sub) use ($term, $creatorIds) {
                     // customer
                     $sub->whereHas('booking', fn($b) =>
                         $b->where('first_name','like', "%{$term}%")
                           ->orWhere('last_name','like', "%{$term}%")
                     )
                     // service name
                     ->orWhereHas('service', fn($s) =>
                         $s->where('name','like', "%{$term}%")
                     )
                     // creator (employee/admin)
                     ->orWhereIn('created_by_employee_id', $creatorIds)
                     // keyword (nếu bạn có thêm cột notes)
                     ->when($sub->getModel()->hasColumn('notes'), fn($k) =>
                         $k->orWhere('notes','like', "%{$term}%")
                     );
                 });
             });
        });
    }
}
