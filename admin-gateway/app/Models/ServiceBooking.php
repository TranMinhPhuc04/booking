<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceBooking extends Model
{
    use TenantScoped;

    protected $connection = 'booking_db';
    protected $table = 'service_bookings';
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
        'to_time',
        'cancel_reason',
        'color',
        'photos_before',
        'photos_after',
        'photos_feature'
    ];

    protected $casts = [
        'photos_before'  => 'array',
        'photos_after'   => 'array',
        'photos_feature' => 'array',
    ];

    /**
     * Relationship với Booking
     */
    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }

    /**
     * Relationship với Service
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id');
    }

    /**
     * Relationship với Therapist
     */
    public function therapist(): BelongsTo
    {
        return $this->belongsTo(EmployeeProfile::class, 'therapist_id');
    }
}
