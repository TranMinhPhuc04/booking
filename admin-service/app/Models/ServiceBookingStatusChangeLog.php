<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Eds\EdsPackage\Traits\TenantScoped;

class ServiceBookingStatusChangeLog extends Model
{
    use TenantScoped;
    protected $connection = 'booking_db';
    protected $table = 'service_booking_status_change_logs';
    protected $primaryKey = 'id';

    public $incrementing = false;
    protected $keyType = 'string';

    public $timestamps = false;

    protected $fillable = [
        'id', 'tenant_id', 'booking_id', 'service_booking_id',
        'old_status_request', 'new_status_request',
        'changed_by_employee_id', 'created_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
    ];


    public function scopeForTenant(Builder $q, ?string $tenantId): Builder {
        return $tenantId ? $q->where('tenant_id', $tenantId) : $q;
    }

    public function scopeForBooking(Builder $q, ?string $bookingId): Builder {
        return $bookingId ? $q->where('booking_id', $bookingId) : $q;
    }

    public function scopeForServiceBooking(Builder $q, ?string $sbId): Builder {
        return $sbId ? $q->where('service_booking_id', $sbId) : $q;
    }

    public function scopeBetween(Builder $q, ?string $from, ?string $to): Builder {
        if ($from) $q->where('created_at', '>=', $from);
        if ($to)   $q->where('created_at', '<=', $to);
        return $q;
    }

    public function scopeChangedTo(Builder $q, ?string $status): Builder {
        return $status ? $q->where('new_status_request', $status) : $q;
    }
}
