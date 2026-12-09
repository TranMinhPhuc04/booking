<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Coupon extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'coupon_code',
        'booking_id',
        'customer_phone',
        'customer_email',
        'customer_name',
        'amount',
        'reason',
        'status',
        'expired_at',
        'used_at',
        'applied_booking_id',
        'tenant_id',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'expired_at' => 'datetime',
        'used_at' => 'datetime',
    ];

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function appliedBooking()
    {
        return $this->belongsTo(Booking::class, 'applied_booking_id');
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active')
                    ->whereNull('used_at'); // Bỏ check expired
    }

    public function scopeUsed($query)
    {
        return $query->whereNotNull('used_at');
    }

    public function scopeAvailable($query)
    {
        return $query->where('status', 'active')
                    ->whereNull('used_at'); // Chỉ check chưa sử dụng
    }

    public function isExpired(): bool
    {
        return now()->isAfter($this->expired_at);
    }

    public function isUsed(): bool
    {
        return !is_null($this->used_at);
    }

    public function isAvailable(): bool
    {
        return $this->status === 'active' && !$this->isUsed(); // Bỏ check expired
    }

    public function isActive(): bool
    {
        return $this->status === 'active' && !$this->isUsed(); // Bỏ check expired
    }
}
