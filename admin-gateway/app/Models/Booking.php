<?php

namespace App\Models;


use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Events\BookingCreated;
class Booking extends Model
{
    use HasFactory, HasUuids, SoftDeletes;


    protected $connection = 'booking_db';

    // Disable auto-increment for UUID
    public $incrementing = false;
    protected $keyType = 'string';


    protected $fillable = [
        'first_name',
        'last_name',
        'email',
        'phone',
        'tenant_id', // Đảm bảo có dòng này
        'appointment_time',
        'status',
        'payment_status',
        'payment_method',
        'discount_code',
        'deposit_amount',
        "payment_intent_id",
        'booking_note',
        'booking_code',
        'cancel_reason',
        'status_request',
        'comments',
        'created_by_employee_id',
        'balance',
        'total_bill',
        'voucher_price',
        'location_id',
        'photos_sale'
    ];



    // Nếu có các quan hệ với các bảng khác, bạn có thể định nghĩa các quan hệ ở đây.



    protected $casts = [
        'appointment_time' => 'datetime',
        'photos_sale' => 'array',
    ];
    protected $dates = ['deleted_at'];
    protected $dispatchesEvents = [
        'created' => BookingCreated::class,
    ];

    /**
     * Relationship với Location
     */
    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class, 'location_id');
    }

    /**
     * Relationship với ServiceBooking
     */
    public function serviceBookings()
    {
        return $this->hasMany(ServiceBooking::class, 'booking_id');
    }
}
    // Quan hệ với ServiceBooking
