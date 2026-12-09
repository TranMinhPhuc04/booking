<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class BookingVoucher extends Model
{
    use HasFactory, HasUuids, SoftDeletes;
  protected $connection = 'mysql';
    protected $fillable = [
        'booking_id',
        'booking_service_id',
        'voucher_id',
        'customer_id',
        'apply_to_booking_id',
        'apply_by_customer_id',
        'applied_date',
        'updated_date',
    ];

    protected $casts = [
        'applied_date' => 'datetime',
        'updated_date' => 'datetime',
    ];

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function bookingService()
    {
        return $this->belongsTo(ServiceBooking::class, 'booking_service_id');
    }

    public function voucher()
    {
        return $this->belongsTo(Voucher::class);
    }

    public function customer()
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function applyToBooking()
    {
        return $this->belongsTo(Booking::class, 'apply_to_booking_id');
    }

    public function applyByCustomer()
    {
        return $this->belongsTo(User::class, 'apply_by_customer_id');
    }

    public function scopeApplied($query)
    {
        return $query->whereNotNull('applied_date');
    }

    public function scopeNotApplied($query)
    {
        return $query->whereNull('applied_date');
    }
}
