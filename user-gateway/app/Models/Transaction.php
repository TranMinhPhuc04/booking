<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Transaction extends Model
{
    use HasFactory;
    protected $fillable = [
        'payment_intent_id',
        'amount',
        'session_id',
        'currency',
	'tenant_id',
        'status',
    ];
}
