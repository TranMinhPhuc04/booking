<?php

// app/Scopes/TenantScope.php
namespace App\Scopes;

use Illuminate\Database\Eloquent\Builder;

class TenantScope
{
    public function __invoke(Builder $builder) // Thêm magic method __invoke
    {
        $tenantId = request()->header('X-Tenant-ID');
        $builder->where('tenant_id', $tenantId);
    }
}
