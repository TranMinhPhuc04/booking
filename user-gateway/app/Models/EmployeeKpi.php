<?php

namespace App\Models;


use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class EmployeeKpi extends Model
{
    use HasUuids;

    protected $table = 'employee_kpis';
    protected $fillable = [
        'booking_id',
        'employee_id',
        'employee_name',
        'role',
        'amount',
    ];

    // Quan hệ nếu cần
    public function booking()
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }
}
