<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserPermission2 extends Model
{
    use HasFactory, TenantScoped;
    
    protected $connection = 'mysql';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $table = 'user_permissions_2';

    protected $fillable = [
        'user_id',
        'permission_id',
        'granted_by',
        'created_at',
    ];

    protected $casts = [
        'user_id' => 'string',
        'permission_id' => 'string',
        'granted_by' => 'string',
    ];

    protected $hidden = [
        'created_at',
    ];

    /**
     * Relationship with EmployeeProfile (user)
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(EmployeeProfile::class, 'user_id');
    }

    /**
     * Relationship with Permission2
     */
    public function permission(): BelongsTo
    {
        return $this->belongsTo(Permission2::class, 'permission_id');
    }

    /**
     * Relationship with Admin (granted_by)
     */
    public function grantedBy(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'granted_by');
    }
}
