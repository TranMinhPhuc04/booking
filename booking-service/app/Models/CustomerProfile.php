<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class CustomerProfile extends Model
{
    //
    use HasFactory, SoftDeletes;
    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = [
      'user_id','first_name','last_name','gender','avatar','phone_number',
      'email','date_of_birth',
      'tenant_id','location_id','member_tier','member_score',
      'service_source','start_date','classification',
      'preferred_services','medical_notes','total_spent'
    ];

    protected $casts = [
      'medical_notes' => 'array',
      'start_date'    => 'date',
    ];
  public function bookings()
    {
        return $this->hasMany(Booking::class,'email','email');
    }
    public function location()
    {
        return $this->belongsTo(Location::class);
    }
}
