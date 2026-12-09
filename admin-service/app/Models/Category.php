<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;


class Category extends Model
{
    //


    protected $connection = 'booking_db';

    use TenantScoped, HasUuids;

    protected $fillable = [
        'name',
        'status',
        'cate_type',
        'tenant_id',
        'brand_id',
    ];



    public function parent()
    {
        return $this->belongsTo(Category::class, 'parent_id');
    }

    /**
     * Define a self-referencing children relationship.
     */
    public function children()
    {
        return $this->hasMany(Category::class, 'parent_id');
    }


    public function services()
    {
        return $this->hasMany(Service::class, 'category_id'); // Một category có nhiều service
    }
}
