<?php

namespace App\Auth;

use Illuminate\Contracts\Auth\UserProvider;
use Illuminate\Contracts\Auth\Authenticatable;
use App\Models\Admin;
use App\Models\EmployeeProfile;

class MultiUserProvider implements UserProvider
{
    public function retrieveById($identifier)
    {
        // Chỉ dùng withTrashed() cho EmployeeProfiles vì họ có SoftDeletes
        // Bypass tenant scoping during authentication to avoid chicken-and-egg problem
        return Admin::find($identifier)
            ?? EmployeeProfile::withoutGlobalScopes()->withTrashed()->find($identifier);
    }


    public function retrieveByToken($identifier, $token) {}
    public function updateRememberToken(Authenticatable $user, $token) {}
    public function retrieveByCredentials(array $credentials) {}
    public function validateCredentials(Authenticatable $user, array $credentials)
    {
        return true;
    }
    public function rehashPasswordIfRequired(Authenticatable $user, array $credentials, bool $force = false) {}
}
