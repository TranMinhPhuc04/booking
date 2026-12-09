<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class MonthlyRevenueTarget extends Model
{
    use HasUuids;

    protected $table = 'monthly_targets';

    protected $fillable = [
        'tenant_id',
        'location_id',
        'year',
        'month',
        'target_amount',
        'quarter',
    ];
}
