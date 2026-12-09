<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasPermissions;
use Spatie\Permission\Traits\HasRoles;
use Tymon\JWTAuth\Contracts\JWTSubject;
use Eds\EdsPackage\Models\Tenant;
// use Eds\EdsPackage\Traits\TenantScoped; // ❌ Removed: This trait auto-overrides tenant_id during creating/updating
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class Admin extends Authenticatable implements JWTSubject
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, HasApiTokens, HasRoles, HasUuids; // ✅ Removed TenantScoped

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        
        'name',
        'email',
        'password',
        'tenant_id',
        'status',
        'hash'
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            // Bỏ 'password' => 'hashed' vì password đã được hash trong controller
        ];
    }



    /**
     * Get the identifier for the JWT.
     *
     * @return mixed
     */
    public function getJWTIdentifier()
    {
        return $this->getKey(); // Trả về ID của người dùng
    }

    /**
     * Get the custom claims for the JWT.
     *
     * @return array
     */
    public function getJWTCustomClaims()
    {
        return [
            'role'        => 'BOD',
            'permissions' => ['*'], // hoặc danh sách permission cụ thể
        ];
    }
    /**
     * Boot method to save tenant_id.
     * COMMENTED OUT: tenant_id is now explicitly set during creation
     */
    // protected static function booted()
    // {
    //     static::saving(function ($model) {
    //         if ($t = Tenant::current()) {
    //             $model->tenant_id = $t->id;
    //         }
    //     });
    // }

    // Quan hệ belongsTo với Tenant (primary tenant_id)
    public function tenant()
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    // Quan hệ many-to-many với Tenant (pivot table tenant_user)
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
}
