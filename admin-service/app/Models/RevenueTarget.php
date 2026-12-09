<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Eds\EdsPackage\Traits\TenantScoped;

class RevenueTarget extends Model
{
    use HasUuids, TenantScoped;

    protected $connection = 'mysql';
    protected $table = 'revenue_targets';

    protected $fillable = [
        'tenant_id',

        'location_id',
        'target_amount',

        // Thông tin phân tầng
        'year',         // luôn required
        'month',        // nullable: nếu là theo năm hoặc tuần
        'quarter',      // nullable: hỗ trợ UI filter theo quý
        'week_start',   // nullable: nếu là theo tháng hoặc năm
        'week_end',     // nullable
        'target_type',  // NEW: enum: 'yearly', 'monthly', 'weekly'
    ];

    protected $hidden = [
        'created_at',
        'updated_at',
    ];

    public $timestamps = true;

    // Gợi ý: Enum hóa target_type
    const TYPE_YEARLY = 'yearly';
    const TYPE_MONTHLY = 'monthly';
    const TYPE_WEEKLY = 'weekly';
}
