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
        'email',
        'phone',
        'tenant_id',
        'appointment_time',
        'status',
        'checked_out_at',
        'payment_detail',
        'payment_status',
        'payment_method',
        'discount_code',
        'photo_payment_receipt',
        'deposit_amount',
        'created_by_employee_id',
        'payment_intent_id',
        'booking_note',
        'balance',
        'booking_change_value', // Thêm field mới
        'consentform_links',
        'partial_paid_amount',
        'discount',
        'total_bill',
        'voucher_price',
        'booking_code',
        'cancel_reason',
        'custom_deposit',
        'status_request',
        'booking_source',
        'comments',
        'location_id',
        'stripe_card_fee',
        'is_custom_deposit',
        'strip_aferpay_fee',
        'fee_amount',
    ];



    // Nếu có các quan hệ với các bảng khác, bạn có thể định nghĩa các quan hệ ở đây.

    protected $casts = [
        'appointment_time' => 'datetime',
        'checked_out_at' => 'datetime',
        'consentform_links'=> 'array',
        'payment_detail' => 'json',   
       'photo_payment_receipts' => 'array',
    ];

    protected $dates = ['deleted_at'];

    public function serviceBookings()
    {
        return $this->hasMany(ServiceBooking::class, 'booking_id');
    }

    public function createdByEmployee()
    {
        return $this->belongsTo(EmployeeProfile::class, 'created_by_employee_id');
    }

    public function createdByAdmin()
    {
        return $this->belongsTo(Admin::class, 'created_by_employee_id');
    }


    public function therapists(): BelongsToMany
    {
        return $this->belongsToMany(Therapist::class, 'booking_therapist', 'booking_id', 'therapist_id');
    }

    public function location()
    {
        return $this->belongsTo(Location::class);
    }

    public function services(): BelongsToMany
    {
        return $this->belongsToMany(Service::class, 'booking_service', 'booking_id', 'service_id');
    }

    public function bookingVouchers()
    {
        return $this->hasMany(BookingVoucher::class, 'booking_id');
    }

    public function vouchers()
    {
        return $this->belongsToMany(Voucher::class, 'booking_vouchers', 'booking_id', 'voucher_id');
    }
}
