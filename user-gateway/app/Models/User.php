<?php

namespace App\Models;

use Illuminate\Support\Str;
use Eds\EdsPackage\Models\Tenant;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Tymon\JWTAuth\Contracts\JWTSubject; // ✅ Thêm interface này

class User extends Authenticatable implements JWTSubject
{
    use HasFactory, Notifiable, HasApiTokens, SoftDeletes, TenantScoped;

    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
    'email',
    'username',
    'password',
    'tenant_id',
    'status',
    'first_name', // ✅ Thêm trường này
    'last_name',  // ✅ Thêm trường này
    'phone',      // ✅ Thêm trường này
];


    /**
     * Lấy định danh duy nhất cho JWT (ID người dùng).
     */
    public function getJWTIdentifier()
    {
        return $this->getKey(); // ✅ Trả về ID của user
    }

    /**
     * Trả về các claim tùy chỉnh cho JWT (nếu cần).
     */
    public function getJWTCustomClaims()
    {
        return [];
    }

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function tenant()
    {
        return $this->belongsTo(Tenant::class);
    }

    protected static function booted()
    {
        static::saving(function ($model) {
            $tenant = Tenant::current();
            if ($tenant) {
                $model->tenant_id = $tenant->id;
            }
        });

        static::creating(function ($user) {
            $user->id = (string) Str::uuid(); // ✅ Tạo UUID cho user
        });

        static::updating(function ($model) {
            $tenant = Tenant::current();
            if ($tenant) {
                $model->tenant_id = $tenant->id;
            }
        });
    }
}
