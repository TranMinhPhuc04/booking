<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class DailyRevenueReport extends Model
{
    use  HasUuids;
    protected $connection = 'mysql';
    protected $table = 'daily_revenue_reports';

    protected $fillable = [
        'tenant_id',
        'brand_id',
        'location_id',
        'report_date',
        'expected_revenue',
        'actual_revenue',
    ];
    protected $hidden = [
        'created_at',
        'updated_at',
    ];
    public $timestamps = true;
}
