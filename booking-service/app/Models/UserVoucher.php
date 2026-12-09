<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class UserVoucher extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'voucher_id',
        'customer_phone',
        'booking_id',
        'used_at',
        'applied_at',
        'discount_amount',
        'status',
    ];

    protected $casts = [
        'used_at' => 'datetime',
        'applied_at' => 'datetime',
        'discount_amount' => 'decimal:2',
    ];

    // Relationships
    public function voucher()
    {
        return $this->belongsTo(Voucher::class);
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }



    // Scopes
    public function scopeAvailable($query)
    {
        return $query->where('status', 'available');
    }

    public function scopeUsed($query)
    {
        return $query->where('status', 'used');
    }

    public function scopeExpired($query)
    {
        return $query->where('status', 'expired');
    }

    public function scopeByPhone($query, string $phone)
    {
        return $query->where('customer_phone', $phone);
    }

    public function scopeByVoucher($query, string $voucherId)
    {
        return $query->where('voucher_id', $voucherId);
    }

    // Methods
    public function isAvailable(): bool
    {
        return $this->status === 'available';
    }

    public function isUsed(): bool
    {
        return $this->status === 'used';
    }

    public function isExpired(): bool
    {
        return $this->status === 'expired';
    }

    public function markAsUsed(string $bookingId, float $discountAmount = null): void
    {
        $this->update([
            'status' => 'used',
            'booking_id' => $bookingId,
            'used_at' => now(),
            'discount_amount' => $discountAmount ?? $this->voucher->value,
        ]);
    }

    public function markAsExpired(): void
    {
        $this->update([
            'status' => 'expired',
        ]);
    }
}
