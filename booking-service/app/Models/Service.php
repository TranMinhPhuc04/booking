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
        'tenant_id',
        'visibility',
        'consent_form_link',
        'beforeTouchUpDate',
        'service_type',
              "deleted_at"
    ];
    protected $hidden=[
        "tenant_id",
        'brand_id',
        'created_by_admin_id',
        "created_at",
        "updated_at",
  
    ];

    protected $casts = [
        'id' => 'string',
        'tag' => 'array',
        'service_type' => 'string',
    ];
public function serviceGroup()
{
    return $this->belongsTo(ServiceGroup::class, 'service_group_id');
}
}
