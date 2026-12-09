<?php

namespace App\Console\Commands;

use App\Models\Admin;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class AddSuperAdmin extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'admin:add-super-admin';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Command description';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        // ask for the name, email and password, tenant_id and create the admin
        $name = $this->ask('What is the name of the admin?');
        $email = $this->ask('What is the email of the admin?');
        $password = $this->secret('What is the password of the admin?');
        $tenant_id = $this->ask('What is the tenant_id of the admin?');

        try{
            DB::beginTransaction();
            $role = Role::create(['name' => 'super-admin', 'tenant_id' => $tenant_id]);
    
            $admin = new Admin();
            $admin->name = $name;
            $admin->email = $email;
            $admin->password = Hash::make($password);
            $admin->tenant_id = $tenant_id;
            $admin->save();
            setPermissionsTeamId($tenant_id);
            $admin->assignRole($role);
    
            DB::commit();
            $this->info('Admin created successfully');
            return 0;
        }catch(\Exception $e){
            DB::rollBack();
            $this->error('Error creating admin');
            return 1;
        }
    }
}
