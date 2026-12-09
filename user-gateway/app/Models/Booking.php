<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Booking extends Model
{
    use HasFactory, TenantScoped, HasUuids, SoftDeletes;


    protected $connection = 'mysql';

    // Disable auto-increment for UUID
    public $incrementing = false;
    protected $keyType = 'string';


    protected $fillable = [
        'first_name',
        'last_name',
	'stripe_card_fee',
'is_custom_deposit',
'stripe_afterpay_fee',
        'email',
        'phone',
        'tenant_id', // Đảm bảo có dòng này
        'appointment_time',
        'status',
        'payment_status',
        'payment_method',
	'discount',
        'discount_code',
        'deposit_amount',
        "payment_intent_id",
        'booking_note',
        'booking_code',
        'cancel_reason',
        'status_request',
        'comments','created_by_employee_id',
     'balance',
     'total_bill',
'checkout_expires_at',
    'fee_amount',
'custom_deposit',
        'location_id'
    ];



    // Nếu có các quan hệ với các bảng khác, bạn có thể định nghĩa các quan hệ ở đây.



    protected $casts = [
        'appointment_time' => 'datetime',

    ];
    protected $dates = ['deleted_at'];

    // Quan hệ với ServiceBooking
    public function serviceBookings()
    {
        return $this->hasMany(ServiceBooking::class, 'booking_id');
    }
    public function transaction()
    {
        return $this->hasOne(Transaction::class, 'payment_intent_id', 'payment_intent_id');
    }

    public function therapists(): BelongsToMany
    {
        return $this->belongsToMany(Therapist::class, 'booking_therapist', 'booking_id', 'therapist_id');
    }
  public function comments()
    {
        return $this->hasMany(BookingComment::class, 'booking_id');
    }
    public function location()
    {
        return $this->belongsTo(Location::class);
    }

    public function services(): BelongsToMany
    {
        return $this->belongsToMany(Service::class, 'booking_service', 'booking_id', 'service_id');
    }
}
