<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;


class WeeklyRevenueTarget extends Model
{
    use HasUuids;

    protected $table = 'weekly_targets';

    protected $fillable = [
        'tenant_id',
        'location_id',
        'year',
        'month',
        'quarter',
        'week_start',
        'week_end',
        'target_amount',
    ];
}
