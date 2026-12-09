<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Carbon\Carbon;

class VoucherCampaign extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'campaign_name',
        'from_date',
        'to_date',
        'tenant_id',
        'location_id',
        'voucher_value',
        'is_active',
    ];

    protected $casts = [
        'from_date' => 'datetime',
        'to_date' => 'datetime',
        'is_active' => 'boolean',
    ];

    /**
     * Kiểm tra campaign có đang hoạt động không
     */
    public function isActive(): bool
    {
        if (!$this->is_active) {
            return false;
        }

        $now = Carbon::now();
        return $now->between($this->from_date, $this->to_date);
    }

    /**
     * Kiểm tra location có trong campaign không
     */
    public function hasLocation(string $locationId): bool
    {
        if (!$this->location_id) {
            return false;
        }

        $locationIds = $this->location_id;
        return in_array($locationId, $locationIds);
    }

    /**
     * Kiểm tra tenant có trong campaign không
     */
    public function hasTenant(string $tenantId): bool
    {
        if (!$this->tenant_id) {
            return true; // Nếu không có tenant_id thì áp dụng cho tất cả
        }

        $tenantIds = $this->tenant_id;
        return in_array($tenantId, $tenantIds);
    }

    /**
     * Lấy giá trị voucher cho location
     */
    public function getVoucherValue(string $locationId, string $type = 'treatment'): float
    {
        $defaultTouch     = 30.00;
        $defaultTreatment = 50.00;
    
        // Fallback theo type
        $fallback = $type === 'touch-up' ? $defaultTouch : $defaultTreatment;
    
        // Không có hoặc JSON lỗi → trả fallback
        if (!$this->voucher_value) {
            return $fallback;
        }
        $values = json_decode($this->voucher_value, true);
        if (!is_array($values)) {
            return $fallback;
        }
    
        // Map type -> key
        $key = ($type === 'touch-up') ? 0 : 1;
    
        // Hỗ trợ cả key dạng số hoặc chuỗi "0"/"1"
        if (array_key_exists($key, $values)) {
            return (float) $values[$key];
        }
        $keyStr = (string)$key;
        if (array_key_exists($keyStr, $values)) {
            return (float) $values[$keyStr];
        }
    
        return $fallback;
    }
    

    /**
     * Scope để lấy campaigns đang hoạt động
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true)
                    ->where('from_date', '<=', now())
                    ->where('to_date', '>=', now());
    }

    /**
     * Scope để lấy campaigns theo location
     */
    public function scopeByLocation($query, $locationId)
    {
        // Wrap the value in JSON format for proper JSON contains check
        return $query->whereRaw('JSON_CONTAINS(location_id, ?)', ['"' . $locationId . '"']);
    }

    /**
     * Scope để lấy campaigns theo tenant
     */
    public function scopeByTenant($query, string $tenantId)
    {
        return $query->where(function ($q) use ($tenantId) {
            $q->whereNull('tenant_id')
              ->orWhereRaw('JSON_CONTAINS(tenant_id, ?)', ['"' . $tenantId . '"']);
        });
    }

    /**
     * Lấy campaign phù hợp cho booking
     */
    public static function getActiveCampaignForBooking(string $locationId, string $tenantId = null): ?self
    {
        $query = self::active()->byLocation($locationId);
        
        if ($tenantId) {
            $query->byTenant($tenantId);
        }

        return $query->first();
    }
}
