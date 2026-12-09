<?php

namespace App\Models;

use Eds\EdsPackage\Models\Tenant;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
// ← thêm
use Illuminate\Support\Str;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class EmployeeProfile extends Authenticatable implements JWTSubject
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
        'email',
        'brand_id',
        'first_name',
        'last_name',
        'date_of_birth',
        'gender',
        'created_by_employee_id',
        'avatar',
        'payment_method',
        'account_number',
        'bank_name',
        'swift_code',
        'is_verified',
        'created_at',
        'updated_at',
        'deleted_at',
        'created_by_admin_id',
        'role_id',
        'new_role_id',
        'specialty',
        'contact',
        'skills',
        'years_of_experience',
        'certification_details',
        'status',
        'availability',
        'working_type',
        'tenant_id',
        'rate_per_hour',
        'therapist_id',      // nếu cần
        'username',
        'hash',      // thêm để update/create
        'password',          // thêm để update/create
        'tenant_id',
    ];

    protected $casts = [
        'id'                   => 'string',
        'is_verified'          => 'boolean',
        'date_of_birth'        => 'date',
        'skills'               => 'array',
        'contact'              => 'array',
        'bookingtime_avai'     => 'array',
        'availability'         => 'array',
    ];

    protected $hidden = [
        'created_at',
        'updated_at',
        'deleted_at',
        'admin_id',
        'created_by_admin_id',


        'brand_id',
        'password',           // nên ẩn luôn password
    ];

    protected $appends = ['name'];

    public function getNameAttribute()
    {
        return $this->first_name . ' ' . $this->last_name;
    }

    // === Thêm 2 method của JWTSubject ===
    protected static function booted()
    {
        static::saving(function ($model) {
            if ($t = Tenant::current()) {
                $model->tenant_id = $t->id;
            }
        });
    }

    // Quan hệ many-to-many với Tenant
    public function tenants()
    {
        return $this->belongsToMany(
            Tenant::class,
            'tenant_user',
            'user_id',
            'tenant_id'
        )
            ->withPivot('role')
            ->withTimestamps();
    }

    /**
     * Trả về giá trị khóa chính sẽ lưu trong sub claim.
     */
    public function getJWTIdentifier()
    {
        return $this->getKey();
    }


    public function getJWTCustomClaims(): array
    {
        return [
            'role_id'     => $this->new_role_id,
            'role'        => $this->role2?->name,
            'role_code'   => $this->role2?->code,
            'permissions' => [],
        ];
    }



    // Quan hệ...
    public function role()
    {
        return $this->belongsTo(Role::class);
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
}
