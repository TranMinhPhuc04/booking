<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Location extends Model
{
    use HasFactory;


    // Define the table name if it's not the plural form of the model

    // You can add custom methods or other relationships as needed

    // Định nghĩa bảng (mặc định Laravel sẽ tự động lấy tên bảng là số nhiều của tên model)
    protected $connection = 'tenant_db'; // Kết nối đến edr_admin
    protected $table = 'locations'; // Bảng trong edr_admin

    protected $fillable = ['id', 'name', 'address'];
}
