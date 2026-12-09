<?php 
namespace App\Models;

use App\Models\EmployeeProfile;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
class TherapistAvailability extends Model
{
    use HasFactory,HasUuids;

    protected $table = 'therapist_availabilities';
    protected $keyType = 'string'; // nếu id là UUID
    public $incrementing = false;  // không auto-increment
    protected $fillable = [
//        'id',
        'therapist_id',
        'therapist_name',
        'location_id',
        'location_name',
        'rate_per_hour',
        'date',
        'hours',
        'working_type',
        'created_at',
        'updated_at'
    ];

    protected $casts = [
        'hours' => 'array',
        'rate_per_hour' => 'decimal:2',
    ];

    public function therapist()
    {
        return $this->belongsTo(EmployeeProfile::class, 'therapist_id');
    }
}


