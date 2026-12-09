<?php
// app/Models/CustomerMemberRule.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MemberRule extends Model
{
    protected $fillable = [
        'name',
        'points_multiplier',
        'upgrade_condition',
        'location_id',
        'brand',
        'tenant_id',
        'expiration_date',
        'conversion_rate',
    ];
protected $casts = [
    'expiration_date' => 'datetime',
];


    public function locations()
    {
        return $this->belongsToMany(Location::class, 'member_rule_location');
    }
}