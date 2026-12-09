<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Voucher extends Model
{
    use HasFactory, HasUuids, SoftDeletes;
  protected $connection = 'mysql';
    protected $fillable = [
        'voucher_code',
        'voucher_apply_rule',
        'value',
        'start_date',
        'end_date',
        'duration',
        'is_used',
        'is_sent',
    ];

    protected $casts = [
        'start_date' => 'datetime',
        'end_date' => 'datetime',
        'is_used' => 'boolean',
        'is_sent' => 'boolean',
        'value' => 'float',
        'duration' => 'integer',
    ];

    public function bookingVouchers()
    {
        return $this->hasMany(BookingVoucher::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_used', false)
                    ->where('start_date', '<=', now())
                    ->where('end_date', '>=', now());
    }

    public function scopeUnused($query)
    {
        return $query->where('is_used', false);
    }

    public function scopeUsed($query)
    {
        return $query->where('is_used', true);
    }

    public function scopeSent($query)
    {
        return $query->where('is_sent', true);
    }

    public function scopeNotSent($query)
    {
        return $query->where('is_sent', false);
    }

    public function isExpired(): bool
    {
        return now()->isAfter($this->end_date);
    }

    public function isActive(): bool
    {
        return now()->isBetween($this->start_date, $this->end_date);
    }
}
