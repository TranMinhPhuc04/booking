<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class EmailOtp extends Model
{
    protected $fillable = ['email', 'otp', 'expires_at'];
    public $timestamps = true;
    
    protected $casts = [
        'expires_at' => 'datetime',
    ];
}
