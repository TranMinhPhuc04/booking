<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Role2 extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'roles_2';

    protected $fillable = [
        'id',
        'tenant_id',
        'name',
        'code',
        'description',
        'status',
        'is_system',
        'is_super_admin',
        'deleted_at',
        'created_at',
        'updated_at',
    ];

    protected $casts = [
        'id' => 'string',
        'is_system' => 'boolean',
        'is_super_admin' => 'boolean',
        'deleted_at' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    protected $keyType = 'string';
    public $incrementing = false;

    // Scope để lọc theo tenant
    public function scopeOfTenant($query, $tenantId)
    {
        return $query->where('tenant_id', $tenantId);
    }

    // Scope để lọc theo status
    public function scopeActive($query)
    {
        return $query->where('status', 'ACTIVE');
    }

    // Scope để lọc roles không phải system
    public function scopeNonSystem($query)
    {
        return $query->where('is_system', false);
    }

    // Quan hệ với employees
    public function employees()
    {
        return $this->hasMany(EmployeeProfile::class, 'role_id');
    }

    // Accessor để lấy tên role với format đẹp
    public function getDisplayNameAttribute()
    {
        return ucwords(str_replace('_', ' ', $this->name));
    }

    // Method để kiểm tra role có phải system role không
    public function isSystemRole()
    {
        return $this->is_system;
    }

    // Method để kiểm tra role có phải super admin không
    public function isSuperAdmin()
    {
        return $this->is_super_admin;
    }

    // Method để kiểm tra role có active không
    public function isActive()
    {
        return $this->status === 'ACTIVE';
    }
}
