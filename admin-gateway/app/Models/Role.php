<?php

namespace App\Models;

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
        'guard_name',
        'is_super_admin',
        // —— Thêm các cột permission ——
        'view',
        'add',
        'edit',
        'delete',
        'approve',
        'therapist',
        // —— Kết thúc ——
        'created_by_admin_id',
        'created_at',
        'updated_at',
        'deleted_at',
    ];

    protected $casts = [
        'is_super_admin' => 'boolean',
        // —— Cast các permission thành boolean ——
        'view'           => 'boolean',
        'add'            => 'boolean',
        'edit'           => 'boolean',
        'delete'         => 'boolean',
        'approve'        => 'boolean',
        // —— Kết thúc ——
    ];

    // Quan hệ tới employees
    public function employees()
    {
        return $this->hasMany(EmployeeProfile::class, 'role_id');
    }
    protected static function booted()
    {
        static::creating(function (Role $role) {
            if ($role->name === 'therapist') {
                // Therapist chỉ cần xem roster
                $role->view = true;
            }

            if ($role->name === 'Sale') {
                // Sale có full quyền trên roster
                $role->view    = true;
                $role->add     = true;
                $role->edit    = true;
                $role->delete  = true;
                $role->approve = true;
            }
        });
    }
    /**
     * Accessor để lấy mảng permission mà role này có.
     *
     * Usage: $role->permissions // ['view','edit',...]
     */
    public function getPermissionsAttribute(): array
    {
        $perms = [];
        foreach (['view', 'add', 'edit', 'delete', 'approve'] as $action) {
            if ($this->{$action}) {
                $perms[] = $action;
            }
        }
        return $perms;
    }
}
