<?php

namespace Eds\EdsPackage\Traits;

use Eds\EdsPackage\Models\Tenant;

trait TenantScoped
{
    protected static function bootTenantScoped()
    {
        static::addGlobalScope('tenant', function ($builder) {
            $tenant = Tenant::current();
            if ($tenant) {
                \Log::info('Applying tenant scope', ['tenant_id' => $tenant->id]); // Debug log
                $builder->where('tenant_id', $tenant->id);
            } else {
                \Log::warning('No tenant found for tenant scope'); // Debug log
            }
        });

        // scope for save tenant_id
        static::creating(function ($model) {
            $tenant = Tenant::current();
            if ($tenant) {
                $model->tenant_id = $tenant->id;
            }
        });

        // scope for update tenant_id
        static::updating(function ($model) {
            $tenant = Tenant::current();
            if ($tenant) {
                $model->tenant_id = $tenant->id;
            }
        });
    }
}
