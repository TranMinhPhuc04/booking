<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Admin extends Model
{
    use SoftDeletes;

   protected $connection = 'admin_db'; // Kết nối đúng DB
    protected $table = 'admins'; // Tên bảng

    protected $fillable = [
        'name',
        'email',
        'password',
        'tenant_id',
        'status',
        'hash',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];
}
