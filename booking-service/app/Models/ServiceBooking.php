<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ServiceBooking extends Model
{
    //
    use HasFactory, TenantScoped, HasUuids, SoftDeletes;
    // Disable auto-increment for UUID
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'booking_id',
        'therapist_id',
        'service_id',
        'price',
        'status',
        'status_request',
        'finish_service',
        'payment_service_method',
        'from_time',
        'booking_note',
'service_booking_code',
        'to_time',
'end_time',
'instructions',
        'cancel_reason',
	'color',
    'photos_before',
  'photos_after',
   'photos_feature',

'discount_amount',
'deposit_ratio',
'subtotal_after_discount',
'deposit_amount'


    ];
protected $casts = [
    'photos_before'  => 'array',
    'photos_after'   => 'array',
    'photos_feature' => 'array',
];


    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }
    // Quan hệ với Therapist
    public function therapist()
    {
        return $this->belongsTo(EmployeeProfile::class, 'therapist_id');
    }

    // Quan hệ với Service
    public function service()
    {
        return $this->belongsTo(Service::class, 'service_id');
    }
}
