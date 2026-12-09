<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Permission2 extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $table = 'permissions_2';

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'parent_id',
        'name',
        'code',
        'type',
        'level',
        'description',
        'is_active',
        'can_view',
        'can_create',
        'can_edit',
        'can_delete',
        'can_manage',
        'active_page',
    ];

    protected $casts = [
        'is_active'    => 'boolean',
        'can_view'     => 'boolean',
        'can_create'   => 'boolean',
        'can_edit'     => 'boolean',
        'can_delete'   => 'boolean',
        'can_manage'   => 'boolean',
        'level'        => 'integer',
        'active_page'  => 'boolean',
    ];

    public function parent()
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children()
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function roles()
    {
        return $this->belongsToMany(Role2::class, 'role_permissions_2', 'permission_id', 'role_id');
    }


    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}


