<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class PaymentHistoryServiceBooking extends Model
{
    use HasFactory;

    protected $table = 'payment_history_service_bookings';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'booking_id',
        'transaction_id',
        'method',
        'amount',
'payment_name',
        'images',
    ];

    protected $casts = [
        'images' => 'array',
    ];
}