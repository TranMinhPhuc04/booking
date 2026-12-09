<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use App\Models\Service;


class Location extends Model
{
    use HasFactory, HasUuids, TenantScoped;

    protected $connection = 'admin_db';
  	protected $table = 'locations'; // Bảng trong edr_admin

    protected $fillable = ['id', 'name', 'address'];


}
