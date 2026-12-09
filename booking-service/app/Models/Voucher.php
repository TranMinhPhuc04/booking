<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Builder;
use Eds\EdsPackage\Models\Tenant;
use Illuminate\Support\Str;

class Voucher extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $appends = [
        'deleteAt',
    ];

    protected $fillable = [
        'tenant_id',
        'voucher_code',
        'voucher_apply_rule',
        'value',
        'start_date',
        'end_date',
        'duration',
        'redeem_at',
        'is_sent',
        'applied_at',
        'conditions',
        'deleted_at',
    ];

    protected $casts = [
        'start_date' => 'datetime',
        'end_date' => 'datetime',
        'is_sent' => 'boolean',
        'value' => 'float',
        'duration' => 'integer',
        'conditions' => 'json',
        'voucher_apply_rule' => 'string',
        'applied_at' => 'datetime',
        'redeem_at' => 'datetime',
    ];

    // Define voucher apply rule constants
    public const APPLY_RULE_ALL = 'A';
    public const APPLY_RULE_TOUCHUP = 'T';

    // Define the enum values for voucher_apply_rule
    public static $applyRules = [
        self::APPLY_RULE_ALL => 'All Services',
        self::APPLY_RULE_TOUCHUP => 'Touch-up Services',
    ];

    /**
     * The "booted" method of the model.
     * Add global scope to filter by tenant_id from header
     */
    protected static function booted()
    {
        static::addGlobalScope('tenant', function (Builder $builder) {
            $tenant = Tenant::current();
            if ($tenant) {
                $builder->where('tenant_id', $tenant->id);
            }
        });
    }

    /**
     * Override the create method to automatically set tenant_id
     */
    public static function create(array $attributes = [])
    {
        $tenant = Tenant::current();
        if ($tenant && !isset($attributes['tenant_id'])) {
            $attributes['tenant_id'] = $tenant->id;
        }
        return static::query()->create($attributes);
    }

    public function bookingVouchers()
    {
        return $this->hasMany(BookingVoucher::class);
    }

    public function userVouchers()
    {
        return $this->hasMany(UserVoucher::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_used', false)
                    ->where('start_date', '<=', now())
                    ->where('end_date', '>=', now());
    }

    public function scopeUnused($query)
    {
        return $query->where('is_used', false);
    }

    public function scopeUsed($query)
    {
        return $query->where('is_used', true);
    }

    public function scopeSent($query)
    {
        return $query->where('is_sent', true);
    }

    public function scopeNotSent($query)
    {
        return $query->where('is_sent', false);
    }

    public function isExpired(): bool
    {
        return now()->isAfter($this->end_date);
    }

    public function isActive(): bool
    {
        return now()->isBetween($this->start_date, $this->end_date);
    }

    public function getDeleteAtAttribute()
    {
        return $this->deleted_at;
    }

    public function isBookingVoucher(): bool
    {
        return Str::startsWith($this->voucher_code, 'VCT');
    }

    public function requiredServiceType(): ?string
    {
        if (Str::startsWith($this->voucher_code, 'VCTR')) return 'treatment';
        if (Str::startsWith($this->voucher_code, 'VCTU')) return 'touch-up';
        return null;
    }

    /**
     * Check if voucher can be used with given service groups
     * @param array|null $serviceGroupIds Array of service group IDs to check
     * @return bool
     */
    public function canUseWithServiceGroups(?array $serviceGroupIds): bool
    {
        // If no service group IDs provided, voucher can be used
        if (empty($serviceGroupIds)) {
            return true;
        }

        // If no conditions set, voucher can be used with any service
        if (empty($this->conditions)) {
            return true;
        }

        $conditions = $this->conditions;
        
        // Check allow conditions first
        if (!empty($conditions['allow']['service_group_ids'])) {
            $allowedGroups = $conditions['allow']['service_group_ids'];
            $hasAllowedGroup = false;
            
            foreach ($serviceGroupIds as $groupId) {
                if (in_array($groupId, $allowedGroups)) {
                    $hasAllowedGroup = true;
                    break;
                }
            }
            
            if (!$hasAllowedGroup) {
                return false;
            }
        }

        // Check except conditions
        if (!empty($conditions['except']['service_group_ids'])) {
            $exceptedGroups = $conditions['except']['service_group_ids'];
            
            foreach ($serviceGroupIds as $groupId) {
                if (in_array($groupId, $exceptedGroups)) {
                    return false;
                }
            }
        }

        return true;
    }

    /**
     * Check if voucher can be used with service groups from request data
     * @param array $serviceGroups Array of service groups with id and service_ids
     * @return bool
     */
    public function canUseWithServiceGroupsFromRequest(array $serviceGroups): bool
    {
        if (empty($serviceGroups)) {
            return true;
        }

        // Extract service group IDs
        $serviceGroupIds = collect($serviceGroups)->pluck('id')->toArray();
        
        return $this->canUseWithServiceGroups($serviceGroupIds);
    }
}