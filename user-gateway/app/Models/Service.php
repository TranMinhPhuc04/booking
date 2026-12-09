<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    //
    use TenantScoped;


    protected $fillable = [
        'name',
        'image_of_service',
        'price',
        'duration',
        'description',
        'brand_id',
        'category_id',
        'status',
        'tag',
        'created_by_admin_id',
        'service_group_id', // Add the service_group_id here
        'tenant_id'
    ];
    protected $hidden=[
        "tenant_id",
        'brand_id',
        'created_by_admin_id',
        "created_at",
        "updated_at",
        "deleted_at"
    ];

    protected $casts = [
        'id' => 'string',
        'tag' => 'array',
    ];
}
