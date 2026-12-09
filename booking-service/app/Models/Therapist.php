<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Eds\EdsPackage\Traits\TenantScoped;


class Therapist extends Model
{
    use HasFactory, HasUuids;
    protected $connection = 'tenant_db'; // Kết nối đến edr_admin
    protected $table = 'employee_profiles'; // Bảng trong edr_admin

    protected $fillable = [
        'id',
        'admin_id',
        'tenant_id',
        'brand_id',
        'first_name',
        'last_name',
        'date_of_birth',
        'gender',
        'avatar',
        'payment_method',
        'account_number',
        'bank_name',
        'swift_code',
        'is_verified',
        'created_at',
        'updated_at',
        'deleted_at',
        'created_by_admin_id',
        'role_id',
        'specialty',
        'contact',
        'skills',
        'years_of_experience',
        'certification_details',
        'status',
        'availability',
    ];
}
