<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TenantUser extends Model
{
    protected $table = 'tenant_user';

    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'tenant_id',
        'role',
        'user_id',
        'ip_address',
        'user_agent',
        'payload',
        'last_activity',
        'kpi_status',
    ];

    public $timestamps = false;

    // Nếu bạn dùng UUID cho user, và muốn truy cập quan hệ:
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
