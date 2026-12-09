<?php

namespace App\Models;

use App\Models\EmployeeProfile;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Role extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'roles';
    protected $keyType = 'string';
    public $incrementing = false;
    protected $fillable = [
        'tenant_id',
        'name',
        'status',
        'deleted_at',
        'created_by_admin_id',
        'is_super_admin',
        'guard_name',
        'created_at',
        'updated_at',
        'view',
        'add',
        'edit',
        'delete',
        'approve',
    ];

    protected $casts = [
        'is_super_admin' => 'boolean',
        'view'           => 'boolean',
        'add'            => 'boolean',
        'edit'           => 'boolean',
        'delete'         => 'boolean',
        'approve'        => 'boolean',
    ];

    // nếu muốn lọc theo tenant:
    public function scopeOfTenant($q, $tenantId)
    {
        return $q->where('tenant_id', $tenantId);
    }

    public function employees()
    {
        return $this->hasMany(EmployeeProfile::class, 'role_id');
    }
}
