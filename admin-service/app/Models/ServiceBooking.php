<?php

namespace App\Models;
use App\Models\Booking;
use App\Models\Service;
use App\Models\EmployeeProfile;
use App\Models\Admin;
use App\Models\Location;
use App\Models\PaymentHistoryServiceBooking;
use App\Models\NoteServiceBooking;
use Carbon\Carbon;
use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;

class ServiceBooking extends Model
{
    //
    use TenantScoped;

    protected $connection = 'booking_db';
    protected $table = 'service_bookings';
    protected $casts = [
        'id' => 'string',
        'from_time' => 'datetime:Y-m-d H:i:s',
        'to_time'   => 'datetime:Y-m-d H:i:s',
    ];
    public function booking()
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }

    public function service()
    {
        return $this->belongsTo(Service::class, 'service_id');  // KHÔNG gọi withTrashed() ở đây
    }

    public function therapist()
    {
        return $this->belongsTo(EmployeeProfile::class, 'therapist_id');
    }
   public function creatorProfile()
    {
        return $this->belongsTo(EmployeeProfile::class, 'created_by_employee_id', 'id');
    }

    public function creatorAdmin()
    {
        return $this->belongsTo(Admin::class, 'created_by_employee_id', 'id');
    }

    public function paymentHistories()
    {
        return $this->hasMany(PaymentHistoryServiceBooking::class, 'booking_id', 'booking_id');
    }

    public function notes()
    {
        return $this->hasMany(NoteServiceBooking::class, 'service_booking_id', 'id');
    }
    public function scopeBetweenDates($query, $start, $end)
    {
        return $query->whereDate('from_time', '>=', Carbon::parse($start)->toDateString())
                     ->whereDate('from_time', '<=', Carbon::parse($end)->toDateString());
    }
    
}
