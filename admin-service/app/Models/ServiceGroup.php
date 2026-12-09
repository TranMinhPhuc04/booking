<?php

namespace App\Models;

use App\Models\Service;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class ServiceGroup extends Model
{
    use HasFactory, SoftDeletes, HasUuids;

    protected $connection = 'booking_db';  // Ensure it's pointing to the correct database
    protected $table = 'service_groups';
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = ['name','tag', 'tenant_id','consent_form_id', 'consent_form_link', 'visibility', 'after_care', 'precare'];

    /**
     * One-to-Many relationship with Service.
     * Each service group can have many services.
     */
    protected $casts = [
        'tag' => 'array',
    ];

    public function services()
    {
        return $this->hasMany(Service::class, 'service_group_id');
    }

    // After Care relationship via slug
    public function afterCareDetail()
    {
        return $this->hasOne(AfterCare::class, 'slug', 'after_care');
    }
}
