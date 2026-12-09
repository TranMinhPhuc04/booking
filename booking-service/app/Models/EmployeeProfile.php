<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;


class EmployeeProfile extends Model
{
    use HasFactory, SoftDeletes, HasUuids;
    protected $connection = 'tenant_db'; // Kết nối đến edr_admin
    protected $keyType = 'string';
    public $incrementing = false;

    protected $table = 'employee_profiles';

    protected $fillable = [
        'id',
        'admin_id',
        'tenant_id',
        'brand_id',
        'first_name',
        'last_name',
        'date_of_birth',
        'gender',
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
        'specialty',
        'contact',
        'skills',
        'years_of_experience',
        'certification_details',
        'status',
        'availability',
    ];

    protected $casts = [
        'id' => 'string',
        'is_verified' => 'boolean',
        'date_of_birth' => 'date',
        'skills' => 'array',
        'contact' => 'array',
        'availability' => 'array',
    ];

    protected $hidden = [
        'date_of_birth',
        'gender',
        'payment_method',
        'account_number',
        'bank_name',
        'swift_code',
        'is_verified',
        'created_at',
        'updated_at',
        'deleted_at',
        'admin_id',
        'created_by_admin_id',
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
        return $this->belongsTo(\App\Models\Role2::class, 'new_role_id');
    }

    public function scopeWithRole($query, $roleName)
    {
        return $query->whereHas('role', function ($q) use ($roleName) {
            $q->where('name', $roleName);
        });
    }

    public function services()
    {
        return $this->hasManyThrough(
            Service::class,
            EmployeeService::class,
            'employee_artist_profile_id', // Foreign key in EmployeeService to EmployeeProfile
            'id', // Primary key in Service
            'id', // Primary key in EmployeeProfile
            'service_id' // Foreign key in EmployeeService to Service
        );
    }
}
