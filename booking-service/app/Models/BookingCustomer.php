<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;

class BookingCustomer extends Model
{
    use TenantScoped;

    protected $fillable = [
        'id',
        'tenant_id',
        'booking_id',
        'customer_id',
        'customer_title',
        'customer_name',
        'customer_address',
        'customer_phone_number',
        'customer_email',
        'created_by_admin_id'
    ];
}
