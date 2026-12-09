<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;
class CustomerProfile extends Model
{


 use HasFactory, SoftDeletes;
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'user_id',
    'tenant_id',
        'first_name',
        "email",
        'last_name',
        'date_of_birth',
        'gender',
	'total_spent',
        'avatar',
        'phone_number',
    ];
}
