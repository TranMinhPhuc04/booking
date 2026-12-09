<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EVoucher extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'user_id',
        'booking_id',
        'code',
        'expired_at',
        'is_redeemed',
        'redeemed_at',
    ];

    protected $casts = [
        'expired_at' => 'datetime',
        'redeemed_at' => 'datetime',
        'is_redeemed' => 'boolean',
    ];

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_redeemed', false)
                    ->where('expired_at', '>', now());
    }

    public function scopeExpired($query)
    {
        return $query->where('expired_at', '<=', now());
    }

    public function scopeRedeemed($query)
    {
        return $query->where('is_redeemed', true);
    }
}
