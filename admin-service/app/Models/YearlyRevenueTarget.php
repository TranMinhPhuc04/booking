<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class YearlyRevenueTarget extends Model
{
    use HasUuids;

    protected $table = 'yearly_revenue_targets';
    protected $fillable = ['tenant_id', 'location_id', 'year', 'target_amount'];
}
