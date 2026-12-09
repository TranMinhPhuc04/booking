<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Spatie\Multitenancy\Contracts\IsTenant;
use Spatie\Multitenancy\Models\Concerns\ImplementsTenant;
use Spatie\Multitenancy\Models\Concerns\UsesLandlordConnection;

class Tenant extends Model implements IsTenant
{
    use UsesLandlordConnection;
    use ImplementsTenant;
    use HasFactory;
    
    protected $fillable = [
        'name',
        'address',
        'logo',
        'phone_number',
        'email',
        'website',
        'domain',
        'stripekey',
        'status',
        'description',
        'toc',
        'privateKeyStripe',
        'pac',
        'fb_page',
        'endpoind_admin',
        'endpoind_user',
        'booking_management_method',
        'bookable_staff',
        'is_trial',
        'company_id'
    ];
    
    protected $casts = [
        'id' => 'string',
        'logo' => 'string',
        'endpoind_admin' => 'string',
        'endpoind_user' => 'string',
        'bookable_staff' => 'string'
    ];

    public $incrementing = false;
    protected $keyType = 'string';

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->id)) {
                // Sử dụng UUID để tránh duplicate
                $model->id = (string) Str::uuid();
            }
        });
    }

    protected $hidden = [
        'privateKeyStripe',
    ];

    public function companies()
    {
        return $this->belongsToMany(Company::class, 'company_tenant', 'tenant_id', 'company_id')
            ->withTimestamps();
    }
}
