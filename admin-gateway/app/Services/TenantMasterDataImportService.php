<?php

namespace App\Services;

use App\Helpers\MasterDataHelper;
use App\Models\Tenant;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TenantMasterDataImportService
{
    /**
     * Business Type ID to UUID mapping
     * Business types là master data cứng của hệ thống
     */
    private const BUSINESS_TYPE_UUID_MAP = [
        1 => '01234567-89ab-cdef-0123-456789abcdef',  // Beauty
        2 => '11234567-89ab-cdef-0123-456789abcdef',  // Beauty & Hair
        3 => '21234567-89ab-cdef-0123-456789abcdef',  // Hair
        4 => '31234567-89ab-cdef-0123-456789abcdef',  // Barber
        5 => '41234567-89ab-cdef-0123-456789abcdef',  // Body Art
        6 => '51234567-89ab-cdef-0123-456789abcdef',  // Spa & Massage
        7 => '61234567-89ab-cdef-0123-456789abcdef',  // Health Clinic
        8 => '71234567-89ab-cdef-0123-456789abcdef',  // Personal Trainer
        9 => '81234567-89ab-cdef-0123-456789abcdef',  // Tutoring/Consulting
        10 => '91234567-89ab-cdef-0123-456789abcdef', // Everything else
    ];

    /**
     * Get business type UUID by ID
     */
    private function getBusinessTypeUuid(int $businessTypeId): ?string
    {
        return self::BUSINESS_TYPE_UUID_MAP[$businessTypeId] ?? null;
    }

    /**
     * Filter tags, chỉ giữ lại Popular, New, Discount
     */
    private function filterTags($tags): array
    {
        $tagsArray = is_array($tags) ? $tags : (is_string($tags) ? json_decode($tags, true) : []);
        
        if (!is_array($tagsArray)) {
            return [];
        }

        $allowedTags = ['Popular', 'New', 'Discount'];
        $filteredTags = array_intersect($tagsArray, $allowedTags);
        
        return array_values($filteredTags);
    }
    /**
     * Public method to sync tenant_user for existing tenants
     * Useful for fixing missing tenant_user records
     */
    public function syncTenantUsersForTenant(Tenant $tenant): array
    {
        return $this->syncTenantUsers($tenant);
    }

    /**
     * Public method to sync employee_services for existing tenants
     * Useful for assigning services to therapists
     */
    public function syncEmployeeServicesForTenant(Tenant $tenant): array
    {
        return $this->importEmployeeServices($tenant);
    }

    /**
     * Import master data cho tenant mới
     */
    public function importMasterDataForTenant(Tenant $tenant, $businessTypeId = null): array
    {
        try {
            Log::info('Starting master data import for tenant', [
                'tenant_id' => $tenant->id,
                'tenant_name' => $tenant->name,
                'tenant_domain' => $tenant->domain,
                'business_type_id' => $businessTypeId
            ]);

            // Lấy master data từ JSON
            Log::info('Loading master data from JSON file');
            
            try {
                $allBusinessTypes = MasterDataHelper::getBusinessTypes();
                $allServiceGroups = MasterDataHelper::getServiceGroups();
                $allServices = MasterDataHelper::getServices();
                
                // Nếu có chọn business type cụ thể, import tất cả services default cho business type đó
                if ($businessTypeId) {
                    Log::info('Import all default services for business type', ['business_type_id' => $businessTypeId]);
                    
                    // Convert UUID về integer ID để match với JSON data
                    $businessTypeIntId = array_search($businessTypeId, self::BUSINESS_TYPE_UUID_MAP);
                    
                    if ($businessTypeIntId === false) {
                        Log::warning('Business type UUID not found, importing ALL services', [
                            'business_type_id' => $businessTypeId
                        ]);
                        // Nếu không tìm thấy mapping, import tất cả
                        $businessTypes = $allBusinessTypes;
                        $serviceGroups = $allServiceGroups;
                        $services = $allServices;
                    } else {
                        Log::info('Found business type, importing all related services', [
                            'uuid' => $businessTypeId,
                            'integer_id' => $businessTypeIntId
                        ]);
                        
                        // Import tất cả service groups và services cho business type này
                        $businessTypes = array_filter($allBusinessTypes, function($bt) use ($businessTypeIntId) {
                            return $bt['id'] == $businessTypeIntId;
                        });
                        
                        // Lấy tất cả service groups cho business type  
                        $serviceGroups = array_filter($allServiceGroups, function($sg) use ($businessTypeIntId) {
                            return $sg['business_type_id'] == $businessTypeIntId;
                        });
                        
                        // Lấy tất cả services cho business type
                        $services = array_filter($allServices, function($s) use ($businessTypeIntId) {
                            return $s['business_type_id'] == $businessTypeIntId;
                        });
                        
                        Log::info('All default services loaded for business type', [
                            'business_type_id' => $businessTypeIntId,
                            'service_groups_count' => count($serviceGroups), 
                            'services_count' => count($services)
                        ]);
                        
                        // Fallback: Nếu không tìm thấy services nào cho business type này, import tất cả
                        if (empty($serviceGroups) || empty($services)) {
                            Log::warning('No services found for business type, importing ALL as fallback', [
                                'business_type_id' => $businessTypeIntId,
                                'found_service_groups' => count($serviceGroups),
                                'found_services' => count($services)
                            ]);
                            
                            $businessTypes = $allBusinessTypes;
                            $serviceGroups = $allServiceGroups;
                            $services = $allServices;
                        }
                    }
                    
                    Log::info('Filtered data loaded', [
                        'business_types_count' => count($businessTypes),
                        'service_groups_count' => count($serviceGroups),
                        'services_count' => count($services)
                    ]);
                } else {
                    // Import tất cả nếu không chọn business type cụ thể
                    $businessTypes = $allBusinessTypes;
                    $serviceGroups = $allServiceGroups;
                    $services = $allServices;
                    
                    Log::info('All data loaded', [
                        'business_types_count' => count($businessTypes),
                        'service_groups_count' => count($serviceGroups),
                        'services_count' => count($services)
                    ]);
                }
                
                $masterData = [
                    'business_types' => array_values($businessTypes), // Re-index array
                    'service_groups' => array_values($serviceGroups),
                    'services' => array_values($services)
                ];
            } catch (\Exception $e) {
                Log::error('Failed to load master data', [
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                throw $e;
            }
            
            Log::info('Master data loaded successfully', [
                'business_types_count' => count($masterData['business_types']),
                'service_groups_count' => count($masterData['service_groups']),
                'services_count' => count($masterData['services']),
                'sample_business_type' => $masterData['business_types'][0] ?? null,
                'sample_service_group' => $masterData['service_groups'][0] ?? null,
                'sample_service' => $masterData['services'][0] ?? null
            ]);
            
            $importResults = [
                'business_types' => [],
                'service_groups' => [],
                'services' => [],
                'errors' => []
            ];

            // Skip Business Types Import - Business types là master data cứng của hệ thống
            Log::info('Skipping business types import - using system master data');
            $importResults['business_types'] = [
                'status' => 'skipped',
                'message' => 'Business types are system master data - not imported per tenant',
                'available_business_types' => array_keys(self::BUSINESS_TYPE_UUID_MAP)
            ];

            // Import Service Groups - COMMENTED
            // Log::info('Starting service groups import');
            // $serviceGroupsResult = $this->importServiceGroups($tenant, $masterData['service_groups']);
            // $importResults['service_groups'] = $serviceGroupsResult;
            // Log::info('Service groups import completed', ['result' => $serviceGroupsResult]);
            $importResults['service_groups'] = [];

            // Import Services - COMMENTED
            // Log::info('Starting services import');
            // $servicesResult = $this->importServices($tenant, $masterData['services']);
            // $importResults['services'] = $servicesResult;
            // Log::info('Services import completed', ['result' => $servicesResult]);
            $importResults['services'] = [];

            // Import Test Locations - COMMENTED
            // Log::info('Starting test locations import');
            // $locationsResult = $this->importTestLocations($tenant);
            // $importResults['locations'] = $locationsResult;
            // Log::info('Test locations import completed', ['result' => $locationsResult]);
            $importResults['locations'] = [];

            // Import Roles for Tenant
            // Log::info('Starting roles import');
            $rolesResult = $this->importRoles($tenant);
            $importResults['roles'] = $rolesResult;
            // Log::info('Roles import completed', ['result' => $rolesResult]);

            // Import Test Staff/Therapists - COMMENTED
            // Log::info('Starting test staff import');
            // $staffResult = $this->importTestTherapists ($tenant);
            // $importResults['staff'] = $staffResult;
            // Log::info('Test staff import completed', ['result' => $staffResult]);
            $importResults['staff'] = [];

            // Import Test Staff/Sale Persons - COMMENTED
            // Log::info('Starting test sale persons import');
            // $salePersonsResult = $this->importTestSalePersons ($tenant);
            // $importResults['sale_persons'] = $salePersonsResult;
            // Log::info('Test sale persons import completed', ['result' => $salePersonsResult]);
            $importResults['sale_persons'] = [];
          
            // Assign Staff to Locations - COMMENTED (vì không import locations và staff)
            // Log::info('Starting staff-location assignments');
            // $assignmentResult = $this->assignStaffToLocations($tenant);
            // $importResults['staff_location_assignments'] = $assignmentResult;
            // Log::info('Staff-location assignments completed', ['result' => $assignmentResult]);
            $importResults['staff_location_assignments'] = [];

            // Assign Services to Therapists (employee_services) - COMMENTED (vì không import services và therapists)
            // Log::info('Starting employee services assignments');
            // $employeeServicesResult = $this->importEmployeeServices($tenant);
            // $importResults['employee_services'] = $employeeServicesResult;
            // Log::info('Employee services assignments completed', ['result' => $employeeServicesResult]);
            $importResults['employee_services'] = [];

            // Import Role Permissions (bod, sale, therapist roles)
            // Log::info('Starting role permissions import');
            $rolePermissionsResult = $this->importRolePermissions($tenant);
            $importResults['role_permissions'] = $rolePermissionsResult;
            // Log::info('Role permissions import completed', ['result' => $rolePermissionsResult]);

            // Import User Permissions (assign permissions to sale & therapist users)
            // Log::info('Starting user permissions import');
            $userPermissionsResult = $this->importUserPermissions($tenant);
            $importResults['user_permissions'] = $userPermissionsResult;
            // Log::info('User permissions import completed', ['result' => $userPermissionsResult]);

            // Import Admin Permissions (assign full permissions to admin user)
            // Log::info('Starting admin permissions import');
            $adminPermissionsResult = $this->importAdminPermissions($tenant);
            $importResults['admin_permissions'] = $adminPermissionsResult;
            // Log::info('Admin permissions import completed', ['result' => $adminPermissionsResult]);

            // Verify and Sync Tenant Users (ensure all employees have tenant_user records)
            // Log::info('Starting tenant user verification and sync');
            $syncResult = $this->syncTenantUsers($tenant);
            $importResults['tenant_user_sync'] = $syncResult;
            // Log::info('Tenant user sync completed', ['result' => $syncResult]);

            // Set Stripe Keys cho tenant
            Log::info('Setting Stripe keys for tenant');
            $tenant->update([
                'stripekey' => '',
                'privateKeyStripe' => ''
            ]);
            Log::info('Stripe keys set successfully for tenant', ['tenant_id' => $tenant->id]);

            return $importResults;

        } catch (\Exception $e) {
            Log::error('Master data import failed for tenant', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage(),
                'business_types' => [],
                'service_groups' => [],
                'services' => []
            ];
        }
    }

    /**
     * Import Roles for a new tenant by cloning from system roles (roles_2)
     * Strategy:
     * - Source roles: roles_2 where tenant_id IS NULL or tenant_id = 1 (system templates)
     * - Target: roles_2 with tenant_id = $tenant->id
     * - Upsert by (tenant_id, code) to avoid duplicates
     */
    private function importRoles(Tenant $tenant): array
    {
        $results = [];
        try {
            Log::info('ImportRoles: Starting', [
                'tenant_id' => $tenant->id,
            ]);

            // Determine source roles: system templates
            $sourceRoles = DB::connection('mysql')
                ->table('roles_2')
                ->whereNull('tenant_id')
                ->orWhere('tenant_id', 1)
                ->get();

            if ($sourceRoles->isEmpty()) {
                Log::warning('ImportRoles: No source roles found');
                return [
                    'status' => 'skipped',
                    'message' => 'No source roles found to import',
                ];
            }

            DB::connection('mysql')->beginTransaction();

            foreach ($sourceRoles as $role) {
                try {
                    // Skip if role with same code already exists for tenant
                    $exists = DB::connection('mysql')
                        ->table('roles_2')
                        ->where('tenant_id', $tenant->id)
                        ->where('code', $role->code)
                        ->exists();

                    if ($exists) {
                        $results[] = [
                            'code' => $role->code,
                            'name' => $role->name,
                            'status' => 'exists',
                            'message' => 'Role already exists for tenant',
                        ];
                        continue;
                    }

                    $newId = \Illuminate\Support\Str::uuid();
                    DB::connection('mysql')->table('roles_2')->insert([
                        'id' => $newId,
                        'tenant_id' => $tenant->id,
                        'name' => $role->name,
                        'code' => $role->code,
                        'description' => $role->description ?? null,
                        'status' => $role->status ?? 'ACTIVE',
                        'is_super_admin' => (bool)($role->is_super_admin ?? false),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);

                    $results[] = [
                        'id' => (string)$newId,
                        'code' => $role->code,
                        'name' => $role->name,
                        'status' => 'created',
                        'message' => 'Role cloned successfully',
                    ];
                } catch (\Throwable $e) {
                    Log::error('ImportRoles: Failed to clone role', [
                        'tenant_id' => $tenant->id,
                        'code' => $role->code ?? null,
                        'name' => $role->name ?? null,
                        'error' => $e->getMessage(),
                    ]);
                    $results[] = [
                        'code' => $role->code,
                        'name' => $role->name,
                        'status' => 'error',
                        'message' => 'Failed to clone role: ' . $e->getMessage(),
                    ];
                }
            }

            DB::connection('mysql')->commit();

            Log::info('ImportRoles: Completed', [
                'tenant_id' => $tenant->id,
                'results_count' => count($results),
            ]);

            return $results;
        } catch (\Throwable $e) {
            DB::connection('mysql')->rollBack();
            Log::error('ImportRoles: Fatal error', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
            ]);
            return [
                'status' => 'error',
                'message' => $e->getMessage(),
            ];
        }
    }

    /**
     * Import Business Types - DEPRECATED
     * Business types are now system master data, not per-tenant
     */
    private function importBusinessTypes(Tenant $tenant, array $businessTypes): array
    {
        // Business types are now system master data - return skipped status
        return [
            'status' => 'skipped',
            'message' => 'Business types are system master data - not imported per tenant',
            'available_business_types' => array_keys(self::BUSINESS_TYPE_UUID_MAP)
        ];
    }

    /**
     * Import Service Groups từ Business Types
     */
    private function importServiceGroupsFromBusinessTypes(Tenant $tenant, array $businessTypes): array
    {
        $results = [];
        
        foreach ($businessTypes as $businessType) {
            foreach ($businessType['service_groups'] as $serviceGroupData) {
                try {
                    // Kiểm tra xem service group đã tồn tại chưa
                    $existingServiceGroup = DB::connection('booking_db')->table('service_groups')
                        ->where('tenant_id', $tenant->id)
                        ->where('name', $serviceGroupData['name'])
                        ->first();

                    if ($existingServiceGroup) {
                        $results[] = [
                            'id' => $existingServiceGroup->id,
                            'name' => $serviceGroupData['name'],
                            'business_type' => $businessType['name'],
                            'status' => 'exists',
                            'message' => 'Service group already exists'
                        ];
                        continue;
                    }

                    // Tạo service group mới với cấu trúc đúng
                    // Filter tags từ serviceGroupData nếu có, nếu không thì dùng business type name
                    $tags = $serviceGroupData['tags'] ?? [];
                    if (empty($tags)) {
                        $tags = [$businessType['name']];
                    }
                    $filteredTags = $this->filterTags($tags);
                    
                    $serviceGroupId = \Illuminate\Support\Str::uuid();
                    DB::connection('booking_db')->table('service_groups')->insert([
                        'id' => $serviceGroupId,
                        'tenant_id' => $tenant->id,
                        'name' => $serviceGroupData['name'],
                        'tag' => json_encode($filteredTags),
                        'visibility' => 'public',
                        'created_at' => now(),
                        'updated_at' => now()
                    ]);

                    $results[] = [
                        'id' => $serviceGroupId,
                        'name' => $serviceGroupData['name'],
                        'business_type' => $businessType['name'],
                        'status' => 'created',
                        'message' => 'Service group created successfully'
                    ];

                } catch (\Exception $e) {
                    $results[] = [
                        'name' => $serviceGroupData['name'],
                        'business_type' => $businessType['name'],
                        'status' => 'error',
                        'message' => 'Failed to create service group: ' . $e->getMessage()
                    ];
                }
            }
        }

        return $results;
    }

    /**
     * Import Services từ Business Types
     */
    private function importServicesFromBusinessTypes(Tenant $tenant, array $businessTypes): array
    {
        $results = [];
        
        foreach ($businessTypes as $businessType) {
            foreach ($businessType['service_groups'] as $serviceGroupData) {
                foreach ($serviceGroupData['services'] as $serviceData) {
                    try {
                        // Kiểm tra xem service đã tồn tại chưa
                        $existingService = DB::connection('booking_db')->table('services')
                            ->where('tenant_id', $tenant->id)
                            ->where('name', $serviceData['name'])
                            ->first();

                        if ($existingService) {
                            $results[] = [
                                'id' => $existingService->id,
                                'name' => $serviceData['name'],
                                'service_group' => $serviceGroupData['name'],
                                'business_type' => $businessType['name'],
                                'status' => 'exists',
                                'message' => 'Service already exists'
                            ];
                            continue;
                        }

                        // Tìm service_group_id từ tên
                        $serviceGroup = DB::connection('booking_db')->table('service_groups')
                            ->where('tenant_id', $tenant->id)
                            ->where('name', $serviceGroupData['name'])
                            ->first();

                        if (!$serviceGroup) {
                            $results[] = [
                                'name' => $serviceData['name'],
                                'service_group' => $serviceGroupData['name'],
                                'business_type' => $businessType['name'],
                                'status' => 'error',
                                'message' => 'Service group not found'
                            ];
                            continue;
                        }

                        // Tạo service mới với cấu trúc đúng
                        $serviceId = \Illuminate\Support\Str::uuid();
                        DB::connection('booking_db')->table('services')->insert([
                            'id' => $serviceId,
                            'tenant_id' => $tenant->id,
                            'service_group_id' => $serviceGroup->id,
                            'name' => $serviceData['name'],
                            'description' => $serviceData['description'] ?? '',
                            'duration' => $serviceData['duration_minutes'] ?? 60,
                            'price' => $serviceData['price_range_min'] ?? 0,
                            'deposit' => 0,
                            'status' => 'active',
                            'tag' => json_encode($serviceData['tags'] ?? [$businessType['name']]),
                            'visibility' => 'public',
                            'service_type' => 'treatment',
                            'is_complementary' => false,
                            'created_at' => now(),
                            'updated_at' => now()
                        ]);

                        $results[] = [
                            'id' => $serviceId,
                            'name' => $serviceData['name'],
                            'service_group' => $serviceGroupData['name'],
                            'business_type' => $businessType['name'],
                            'status' => 'created',
                            'message' => 'Service created successfully'
                        ];

                    } catch (\Exception $e) {
                        $results[] = [
                            'name' => $serviceData['name'],
                            'service_group' => $serviceGroupData['name'],
                            'business_type' => $businessType['name'],
                            'status' => 'error',
                            'message' => 'Failed to create service: ' . $e->getMessage()
                        ];
                    }
                }
            }
        }

        return $results;
    }

    /**
     * Import Service Groups
     */
    private function importServiceGroups(Tenant $tenant, array $serviceGroups): array
    {
        Log::info('ImportServiceGroups: Starting', [
            'tenant_id' => $tenant->id,
            'service_groups_count' => count($serviceGroups),
            'first_service_group' => $serviceGroups[0] ?? null
        ]);
        
        $results = [];
        
        foreach ($serviceGroups as $index => $serviceGroupData) {
            Log::info("ImportServiceGroups: Processing service group {$index}", [
                'service_group_data' => $serviceGroupData
            ]);
            
            try {
                // Kiểm tra xem service group đã tồn tại chưa
                Log::info("ImportServiceGroups: Checking if service group exists", [
                    'tenant_id' => $tenant->id,
                    'name' => $serviceGroupData['name']
                ]);
                
                $existingServiceGroup = DB::connection('booking_db')->table('service_groups')
                    ->where('tenant_id', $tenant->id)
                    ->where('name', $serviceGroupData['name'])
                    ->first();

                if ($existingServiceGroup) {
                    Log::info("ImportServiceGroups: Service group already exists", [
                        'existing_id' => $existingServiceGroup->id
                    ]);
                    
                    $results[] = [
                        'id' => $existingServiceGroup->id,
                        'name' => $serviceGroupData['name'],
                        'business_type' => $serviceGroupData['business_type_name'] ?? '',
                        'status' => 'exists',
                        'message' => 'Service group already exists'
                    ];
                    continue;
                }

                // Tạo service group mới với cấu trúc đúng
                Log::info("ImportServiceGroups: Creating new service group", [
                    'tenant_id' => $tenant->id,
                    'name' => $serviceGroupData['name'],
                    'business_type_name' => $serviceGroupData['business_type_name'] ?? ''
                ]);
                
                // Filter tags từ serviceGroupData nếu có, nếu không thì dùng business type name
                $tags = $serviceGroupData['tags'] ?? [];
                if (empty($tags)) {
                    $tags = [$serviceGroupData['business_type_name'] ?? ''];
                }
                $filteredTags = $this->filterTags($tags);
                
                $serviceGroupId = \Illuminate\Support\Str::uuid();
                DB::connection('booking_db')->table('service_groups')->insert([
                    'id' => $serviceGroupId,
                    'tenant_id' => $tenant->id,
                    'name' => $serviceGroupData['name'],
                    'tag' => json_encode($filteredTags),
                    'visibility' => 'public',
                    'created_at' => now(),
                    'updated_at' => now()
                ]);

                Log::info("ImportServiceGroups: Service group created successfully", [
                    'service_group_id' => $serviceGroupId
                ]);

                $results[] = [
                    'id' => $serviceGroupId,
                    'name' => $serviceGroupData['name'],
                    'business_type' => $serviceGroupData['business_type_name'] ?? '',
                    'status' => 'created',
                    'message' => 'Service group created successfully'
                ];

            } catch (\Exception $e) {
                Log::error("ImportServiceGroups: Failed to create service group", [
                    'service_group_data' => $serviceGroupData,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                
                $results[] = [
                    'name' => $serviceGroupData['name'],
                    'business_type' => $serviceGroupData['business_type_name'] ?? '',
                    'status' => 'error',
                    'message' => 'Failed to create service group: ' . $e->getMessage()
                ];
            }
        }

        Log::info('ImportServiceGroups: Completed', [
            'results_count' => count($results),
            'results' => $results
        ]);

        return $results;
    }

    /**
     * Import Services
     */
    private function importServices(Tenant $tenant, array $services): array
    {
        Log::info('ImportServices: Starting', [
            'tenant_id' => $tenant->id,
            'services_count' => count($services),
            'first_service' => $services[0] ?? null
        ]);
        
        $results = [];
        
        foreach ($services as $index => $serviceData) {
            // Chỉ log mỗi 5 services để giảm log spam
            if ($index % 5 == 0) {
                Log::info("ImportServices: Processing services batch", [
                    'current_service' => $index + 1,
                    'total_services' => count($services),
                    'service_name' => $serviceData['name']
                ]);
            }
            
            try {
                // Kiểm tra xem service đã tồn tại chưa (không log để giảm spam)
                
                $existingService = DB::connection('booking_db')->table('services')
                    ->where('tenant_id', $tenant->id)
                    ->where('name', $serviceData['name'])
                    ->first();

                if ($existingService) {
                    $results[] = [
                        'id' => $existingService->id,
                        'name' => $serviceData['name'],
                        'service_group' => $serviceData['service_group_name'] ?? '',
                        'business_type' => $serviceData['business_type_name'] ?? '',
                        'status' => 'exists',
                        'message' => 'Service already exists'
                    ];
                    continue;
                }

                // Tìm service_group_id từ tên
                $serviceGroup = DB::connection('booking_db')->table('service_groups')
                    ->where('tenant_id', $tenant->id)
                    ->where('name', $serviceData['service_group_name'] ?? '')
                    ->first();

                if (!$serviceGroup) {
                    Log::error("ImportServices: Service group not found", [
                        'service_group_name' => $serviceData['service_group_name'] ?? '',
                        'tenant_id' => $tenant->id
                    ]);
                    
                    $results[] = [
                        'name' => $serviceData['name'],
                        'service_group' => $serviceData['service_group_name'] ?? '',
                        'business_type' => $serviceData['business_type_name'] ?? '',
                        'status' => 'error',
                        'message' => 'Service group not found'
                    ];
                    continue;
                }

                // Tạo service mới với cấu trúc đúng
                $serviceId = \Illuminate\Support\Str::uuid();
                DB::connection('booking_db')->table('services')->insert([
                    'id' => $serviceId,
                    'tenant_id' => $tenant->id,
                    'service_group_id' => $serviceGroup->id,
                    'name' => $serviceData['name'],
                    'description' => $serviceData['description'] ?? '',
                    'duration' => $serviceData['duration_minutes'] ?? 60,
                    'price' => $serviceData['price_range_min'] ?? 0,
                    'deposit' => 0,
                    'status' => 'active',
                    'tag' => json_encode($serviceData['tags'] ?? [$serviceData['business_type_name'] ?? '']),
                    'visibility' => 'public',
                    'service_type' => 'treatment',
                    'is_complementary' => false,
                    'created_at' => now(),
                    'updated_at' => now()
                ]);

                $results[] = [
                    'id' => $serviceId,
                    'name' => $serviceData['name'],
                    'service_group' => $serviceData['service_group_name'] ?? '',
                    'business_type' => $serviceData['business_type_name'] ?? '',
                    'status' => 'created',
                    'message' => 'Service created successfully'
                ];

            } catch (\Exception $e) {
                Log::error("ImportServices: Failed to create service", [
                    'service_data' => $serviceData,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                
                $results[] = [
                    'name' => $serviceData['name'],
                    'service_group' => $serviceData['service_group_name'] ?? '',
                    'business_type' => $serviceData['business_type_name'] ?? '',
                    'status' => 'error',
                    'message' => 'Failed to create service: ' . $e->getMessage()
                ];
            }
        }

        Log::info('ImportServices: Completed', [
            'results_count' => count($results),
            'results' => $results
        ]);

        return $results;
    }

    /**
     * Kiểm tra xem tenant đã có master data chưa
     */
    public function hasMasterData(Tenant $tenant): bool
    {
        $serviceGroupCount = DB::connection('booking_db')->table('service_groups')
            ->where('tenant_id', $tenant->id)
            ->count();

        return $serviceGroupCount > 0;
    }

    /**
     * Xóa master data của tenant
     */
    public function deleteMasterDataForTenant(Tenant $tenant): array
    {
        try {
            DB::connection('booking_db')->beginTransaction();

            // Xóa services trước (foreign key constraint)
            $servicesDeleted = DB::connection('booking_db')->table('services')
                ->where('tenant_id', $tenant->id)
                ->delete();

            // Xóa service groups
            $serviceGroupsDeleted = DB::connection('booking_db')->table('service_groups')
                ->where('tenant_id', $tenant->id)
                ->delete();

            // Skip deleting business types - they are system master data
            $businessTypesDeleted = 0;

            DB::connection('booking_db')->commit();

            return [
                'success' => true,
                'deleted_counts' => [
                    'business_types' => $businessTypesDeleted,
                    'service_groups' => $serviceGroupsDeleted,
                    'services' => $servicesDeleted
                ]
            ];

        } catch (\Exception $e) {
            DB::connection('booking_db')->rollBack();
            
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Import lại master data cho tenant
     */
    public function reimportMasterDataForTenant(Tenant $tenant): array
    {
        // Xóa data cũ trước
        $deleteResult = $this->deleteMasterDataForTenant($tenant);
        
        if (!$deleteResult['success']) {
            return $deleteResult;
        }

        // Import lại data mới
        return $this->importMasterDataForTenant($tenant);
    }

    /**
     * Import 2 test locations for tenant
     */
    private function importTestLocations(\App\Models\Tenant $tenant): array
    {
        $results = [];
        
        $testLocations = [
            [
                'name' => 'Branch 1',
                'address' => [
                    'street' => '123 Beauty Street',
                    'city' => 'Ho Chi Minh City',
                    'district' => 'District 1',
                    'ward' => 'Ben Nghe Ward',
                    'country' => 'Vietnam'
                ],
                'contact' => [
                    'phone' => '+84 28 3822 1234',
                    'email' => 'main@tenant' . substr($tenant->id, 0, 8) . '.local'
                ],
                'business_hours' => [
                    'Monday'    => ['hours' => '08:00 - 20:00', 'status' => 'on'],
                    'Tuesday'   => ['hours' => '08:00 - 20:00', 'status' => 'on'],
                    'Wednesday' => ['hours' => '08:00 - 20:00', 'status' => 'on'],
                    'Thursday'  => ['hours' => '08:00 - 20:00', 'status' => 'on'],
                    'Friday'    => ['hours' => '08:00 - 21:00', 'status' => 'on'],
                    'Saturday'  => ['hours' => '09:00 - 21:00', 'status' => 'on'],
                    'Sunday'    => ['hours' => '09:00 - 19:00', 'status' => 'on']
                ],
                'lat' => 10.7769,
                'long' => 106.7009,
                'status' => 'active'
            ],
            [
                'name' => 'Branch 2',
                'address' => [
                    'street' => '456 Spa Avenue',
                    'city' => 'Ho Chi Minh City', 
                    'district' => 'District 3',
                    'ward' => 'Vo Thi Sau Ward',
                    'country' => 'Vietnam'
                ],
                'contact' => [
                    'phone' => '+84 28 3844 5678',
                    'email' => 'branch2@tenant' . substr($tenant->id, 0, 8) . '.local'
                ],
                'business_hours' => [
                    'Monday'    => ['hours' => '09:00 - 19:00', 'status' => 'on'],
                    'Tuesday'   => ['hours' => '09:00 - 19:00', 'status' => 'on'],
                    'Wednesday' => ['hours' => '09:00 - 19:00', 'status' => 'on'],
                    'Thursday'  => ['hours' => '09:00 - 19:00', 'status' => 'on'],
                    'Friday'    => ['hours' => '09:00 - 20:00', 'status' => 'on'],
                    'Saturday'  => ['hours' => '10:00 - 20:00', 'status' => 'on'],
                    'Sunday'    => ['hours' => '10:00 - 18:00', 'status' => 'on']
                ],
                'lat' => 10.7881,
                'long' => 106.6947,
                'status' => 'active'
            ]
        ];

        foreach ($testLocations as $index => $locationData) {
            try {
                // Kiểm tra xem location đã tồn tại chưa
                $existingLocation = DB::connection('mysql')->table('locations')
                    ->where('tenant_id', $tenant->id)
                    ->where('name', $locationData['name'])
                    ->first();

                if ($existingLocation) {
                    $results[] = [
                        'id' => $existingLocation->id,
                        'name' => $locationData['name'],
                        'status' => 'exists',
                        'message' => 'Location already exists'
                    ];
                    continue;
                }

                // Tạo location mới
                $locationId = \Illuminate\Support\Str::uuid();
                DB::connection('mysql')->table('locations')->insert([
                    'id' => $locationId,
                    'tenant_id' => $tenant->id,
                    'name' => $locationData['name'],
                    'address' => json_encode($locationData['address']),
                    'contact' => json_encode($locationData['contact']),
                    'business_hours' => json_encode($locationData['business_hours']),
                    'lat' => $locationData['lat'],
                    'long' => $locationData['long'],
                    'status' => $locationData['status'],
                    'created_at' => now(),
                    'updated_at' => now()
                ]);

                $results[] = [
                    'id' => $locationId,
                    'name' => $locationData['name'],
                    'status' => 'created',
                    'message' => 'Test location created successfully'
                ];

            } catch (\Exception $e) {
                $results[] = [
                    'name' => $locationData['name'],
                    'status' => 'error',
                    'message' => 'Failed to create location: ' . $e->getMessage()
                ];
            }
        }

        return $results;
    }

    /**
     * Import test therapists for tenant with new_role_id
     * Automatically assigns therapists to locations and services
     */
    private function importTestTherapists(\App\Models\Tenant $tenant): array
    {
        $results = [];
        
        // Lấy role "Therapist" cho tenant này
        $therapistRole = DB::connection('mysql')->table('roles_2')
            ->where('tenant_id', $tenant->id)
            ->where('code', 'therapist')
            ->first();

        if (!$therapistRole) {
            Log::warning('ImportTestTherapists: Therapist role not found for tenant', [
                'tenant_id' => $tenant->id
            ]);
            return [
                'status' => 'skipped',
                'message' => 'Therapist role not found for tenant. Please ensure roles are imported first.'
            ];
        }

        // Lấy locations đã import của tenant
        $locations = DB::connection('mysql')->table('locations')
            ->where('tenant_id', $tenant->id)
            ->where('status', 'ACTIVE')
            ->get();

        if ($locations->isEmpty()) {
            Log::warning('ImportTestTherapists: No locations found for tenant', [
                'tenant_id' => $tenant->id
            ]);
            return [
                'status' => 'skipped',
                'message' => 'No locations found for tenant. Please ensure locations are imported first.'
            ];
        }

        // Lấy services đã import của tenant
        $services = DB::connection('booking_db')->table('services')
            ->where('tenant_id', $tenant->id)
            ->where('status', 'active')
            ->whereNull('deleted_at')
            ->get();

        $testTherapists = [
            [
                'first_name' => 'Mai',
                'last_name' => 'Nguyen',
                'email' => 'mai.nguyen@tenant' . substr($tenant->id, 0, 8) . '.local',
                'gender' => 'FEMALE',
                'date_of_birth' => '1990-05-15',
                'contact' => [
                    'email' => 'mai.nguyen@tenant' . substr($tenant->id, 0, 8) . '.local',
                    'phone_number' => '+84901234568'
                ],
                'skills' => ['Facial Treatment', 'Massage', 'Nail Art'],
                'specialty' => 'Facial & Skincare Specialist',
                'years_of_experience' => 5,
                'status' => 'ACTIVE',
                'working_type' => 'fulltime',
                'rate_per_hour' => 150000,
                'color' => 'FF6B9D'
            ],
            [
                'first_name' => 'Linh',
                'last_name' => 'Tran',
                'email' => 'linh.tran@tenant' . substr($tenant->id, 0, 8) . '.local',
                'gender' => 'FEMALE',
                'date_of_birth' => '1992-08-22',
                'contact' => [
                    'email' => 'linh.tran@tenant' . substr($tenant->id, 0, 8) . '.local',
                    'phone_number' => '+84912345679'
                ],
                'skills' => ['Hair Styling', 'Hair Coloring', 'Hair Treatment'],
                'specialty' => 'Hair Styling Expert',
                'years_of_experience' => 3,
                'status' => 'ACTIVE',
                'working_type' => 'parttime',
                'rate_per_hour' => 120000,
                'color' => 'BB96E8'
            ],
            [
                'first_name' => 'Hoa',
                'last_name' => 'Pham',
                'email' => 'hoa.pham@tenant' . substr($tenant->id, 0, 8) . '.local',
                'gender' => 'FEMALE',
                'date_of_birth' => '1988-03-10',
                'contact' => [
                    'email' => 'hoa.pham@tenant' . substr($tenant->id, 0, 8) . '.local',
                    'phone_number' => '+84923456780'
                ],
                'skills' => ['Spa Treatment', 'Body Massage', 'Aromatherapy'],
                'specialty' => 'Spa & Wellness Expert',
                'years_of_experience' => 7,
                'status' => 'ACTIVE',
                'working_type' => 'fulltime',
                'rate_per_hour' => 180000,
                'color' => '4ECDC4'
            ]
        ];

        foreach ($testTherapists as $index => $therapistData) {
            try {
                // Kiểm tra xem therapist đã tồn tại chưa
                $existingTherapist = DB::connection('mysql')->table('employee_profiles')
                    ->where('tenant_id', $tenant->id)
                    ->where('email', $therapistData['email'])
                    ->first();

                if ($existingTherapist) {
                    $results[] = [
                        'id' => $existingTherapist->id,
                        'name' => $therapistData['first_name'] . ' ' . $therapistData['last_name'],
                        'email' => $therapistData['email'],
                        'role' => 'Therapist',
                        'status' => 'exists',
                        'message' => 'Therapist already exists'
                    ];
                    continue;
                }

                // Tạo therapist mới với new_role_id
                $therapistId = \Illuminate\Support\Str::uuid();
                DB::connection('mysql')->table('employee_profiles')->insert([
                    'id' => $therapistId,
                    'tenant_id' => $tenant->id,
                    'first_name' => $therapistData['first_name'],
                    'last_name' => $therapistData['last_name'],
                    'email' => $therapistData['email'],
                    'password' => bcrypt('123456789'), // Default password
                    'gender' => $therapistData['gender'],
                    'date_of_birth' => $therapistData['date_of_birth'],
                    'contact' => json_encode($therapistData['contact']),
                    'skills' => json_encode($therapistData['skills']),
                    'specialty' => $therapistData['specialty'],
                    'years_of_experience' => $therapistData['years_of_experience'],
                    'status' => $therapistData['status'],
                    'working_type' => $therapistData['working_type'],
                    'rate_per_hour' => $therapistData['rate_per_hour'],
                    'color' => $therapistData['color'],
                    'new_role_id' => $therapistRole->id,
                    'is_verified' => true,
                    'created_at' => now(),
                    'updated_at' => now()
                ]);

                // Create record in tenant_user table
                try {
                    $inserted = DB::connection('mysql')->table('tenant_user')->insertOrIgnore([
                        'user_id' => $therapistId,
                        'tenant_id' => $tenant->id,
                        'role' => 'therapist',
                        'kpi_status' => null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                    
                    if ($inserted) {
                        Log::info('Created tenant_user record for therapist', [
                            'user_id' => $therapistId,
                            'tenant_id' => $tenant->id,
                            'role' => 'therapist',
                        ]);
                    }
                } catch (\Throwable $e) {
                    Log::error('Failed creating tenant_user for therapist in importTestTherapists', [
                        'therapist_id' => $therapistId,
                        'tenant_id' => $tenant->id,
                        'error' => $e->getMessage(),
                        'trace' => $e->getTraceAsString(),
                    ]);
                    throw $e;
                }

                // Assign therapist to location(s) - giống TherapistController.attachLocations
                $workingType = $therapistData['working_type'] ?? null;
                
                // Fulltime: chỉ assign 1 location (first)
                // Parttime: có thể assign nhiều locations
                $locationsToAssign = ($workingType === 'fulltime') 
                    ? [$locations->first()] 
                    : $locations->take(2); // Assign tối đa 2 locations cho parttime
                
                $assignedLocations = [];
                foreach ($locationsToAssign as $location) {
                    $employeeLocationId = \Illuminate\Support\Str::uuid();
                    DB::connection('mysql')->table('employee_locations')->insert([
                        'id' => $employeeLocationId,
                        'location_id' => $location->id,
                        'therapist_id' => $therapistId,
                        'brand_id' => $tenant->brand_id ?? null,
                        'created_by_admin_id' => null,
                        'created_at' => now(),
                        'updated_at' => now()
                    ]);
                    
                    $assignedLocations[] = $location->name ?? $location->id;
                }

                Log::info('Assigned therapist to location(s)', [
                    'therapist_id' => $therapistId,
                    'working_type' => $workingType,
                    'locations' => $assignedLocations,
                ]);

                // Assign therapist to all services - giống TherapistController.attachServices
                $assignedServicesCount = 0;
                if (!$services->isEmpty()) {
                    $validServiceIds = $services->pluck('id')->toArray();
                    
                    // Xóa các service KHÔNG còn trong danh sách (nếu therapist đã tồn tại)
                    DB::connection('booking_db')->table('employee_services')
                        ->where('employee_artist_profile_id', $therapistId)
                        ->whereNotIn('service_id', $validServiceIds)
                        ->delete();
                    
                    // Thêm các service còn thiếu (dùng insertOrIgnore để tránh duplicate)
                    foreach ($validServiceIds as $serviceId) {
                        try {
                            // Check if already exists
                            $exists = DB::connection('booking_db')->table('employee_services')
                                ->where('employee_artist_profile_id', $therapistId)
                                ->where('service_id', $serviceId)
                                ->exists();
                            
                            if (!$exists) {
                                $employeeServiceId = \Illuminate\Support\Str::uuid();
                                DB::connection('booking_db')->table('employee_services')->insert([
                                    'id' => $employeeServiceId,
                                    'employee_artist_profile_id' => $therapistId,
                                    'service_id' => $serviceId,
                                    'brand_id' => $tenant->brand_id ?? null,
                                    'created_by_admin_id' => null,
                                    'created_at' => now(),
                                    'updated_at' => now()
                                ]);
                                $assignedServicesCount++;
                            }
                        } catch (\Throwable $e) {
                            Log::warning('Failed to assign service to therapist', [
                                'therapist_id' => $therapistId,
                                'service_id' => $serviceId,
                                'error' => $e->getMessage()
                            ]);
                        }
                    }
                    
                    Log::info('Therapist services synced successfully', [
                        'therapist_id' => $therapistId,
                        'assigned_count' => $assignedServicesCount,
                        'total_services' => count($validServiceIds),
                    ]);
                }

                // NOTE: Clone permissions sẽ được xử lý sau bởi importUserPermissions()
                
                // Create roster for therapist cho MỖI location (giống TherapistController.attachRosters)
                foreach ($locationsToAssign as $location) {
                    try {
                        // Tạo default availability cho 7 ngày tới
                        $days = collect(range(0, 6))
                            ->map(fn($d) => now()->startOfWeek()->addDays($d)->format('Y-m-d'))
                            ->toArray();

                        $work_hours = [];
                        $break_time = [];
                        $days_off = [];

                        // Default work hours: 9:00 - 18:00 cho mỗi ngày
                        foreach ($days as $day) {
                            $work_hours[$day] = [
                                [
                                    'from' => $day . ' 09:00:00',
                                    'to' => $day . ' 18:00:00',
                                    'status' => 'on'
                                ]
                            ];
                            $break_time[$day] = [];
                        }

                        $rosterId = \Illuminate\Support\Str::uuid();
                        DB::connection('booking_db')->table('rosters')->insert([
                            'id' => $rosterId,
                            'therapist_id' => $therapistId,
                            'location_id' => $location->id,
                            'tenant_id' => $tenant->id,
                            'work_hours' => json_encode($work_hours),
                            'break_time' => json_encode($break_time),
                            'days_off' => json_encode($days_off),
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);

                        Log::info('Created roster for therapist', [
                            'therapist_id' => $therapistId,
                            'roster_id' => $rosterId,
                            'location_id' => $location->id,
                        ]);
                    } catch (\Throwable $e) {
                        Log::warning('Failed to create roster for therapist', [
                            'therapist_id' => $therapistId,
                            'location_id' => $location->id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                }

                // Create therapist_availabilities cho MỖI location (giống TherapistController.store)
                foreach ($locationsToAssign as $location) {
                    try {
                        // Tạo availability cho 30 ngày tới
                        $availabilityDays = collect(range(0, 29))
                            ->map(fn($d) => now()->addDays($d)->format('Y-m-d'))
                            ->toArray();

                        foreach ($availabilityDays as $date) {
                            $availabilityData = [
                                'id' => \Illuminate\Support\Str::uuid(),
                                'therapist_id' => $therapistId,
                                'therapist_name' => $therapistData['first_name'] . ' ' . $therapistData['last_name'],
                                'location_id' => $location->id,
                                'location_name' => $location->name ?? null,
                                'rate_per_hour' => $therapistData['rate_per_hour'] ?? 0.00,
                                'date' => $date,
                                'hours' => json_encode([
                                    [
                                        'from' => $date . ' 09:00:00',
                                        'to' => $date . ' 18:00:00',
                                        'status' => 'on'
                                    ]
                                ]),
                                'working_type' => $therapistData['working_type'] ?? null,
                                'created_at' => now(),
                                'updated_at' => now(),
                            ];

                            DB::connection('mysql')->table('therapist_availabilities')->insert($availabilityData);
                        }

                        Log::info('Created therapist availabilities for location', [
                            'therapist_id' => $therapistId,
                            'location_id' => $location->id,
                            'days_count' => count($availabilityDays),
                        ]);
                    } catch (\Throwable $e) {
                        Log::warning('Failed to create therapist availabilities', [
                            'therapist_id' => $therapistId,
                            'location_id' => $location->id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                }

                $results[] = [
                    'id' => $therapistId,
                    'name' => $therapistData['first_name'] . ' ' . $therapistData['last_name'],
                    'email' => $therapistData['email'],
                    'specialty' => $therapistData['specialty'],
                    'role' => 'Therapist',
                    'role_id' => $therapistRole->id,
                    'color' => $therapistData['color'],
                    'working_type' => $therapistData['working_type'],
                    'assigned_locations' => $assignedLocations,
                    'assigned_locations_count' => count($assignedLocations),
                    'assigned_services_count' => $assignedServicesCount,
                    'status' => 'created',
                    'message' => 'Therapist created successfully with full setup (locations, services, rosters, availabilities)'
                ];

            } catch (\Exception $e) {
                $results[] = [
                    'name' => $therapistData['first_name'] . ' ' . $therapistData['last_name'],
                    'email' => $therapistData['email'],
                    'status' => 'error',
                    'message' => 'Failed to create therapist: ' . $e->getMessage()
                ];
            }
        }

        return $results;
    }

    /**
     * Import 2 test sale persons for tenant with new_role_id
     */
    private function importTestSalePersons(\App\Models\Tenant $tenant): array
    {
        $results = [];
        
        // Lấy role "Sale" cho tenant này
        $saleRole = DB::connection('mysql')->table('roles_2')
            ->where('tenant_id', $tenant->id)
            ->where('code', 'sale')
            ->first();

        if (!$saleRole) {
            Log::warning('ImportTestSalePersons: Sale role not found for tenant', [
                'tenant_id' => $tenant->id
            ]);
            return [
                'status' => 'skipped',
                'message' => 'Sale role not found for tenant. Please ensure roles are imported first.'
            ];
        }

        $testSalePersons = [
            [
                'first_name' => 'An',
                'last_name' => 'Pham',
                'email' => 'an.pham@tenant' . substr($tenant->id, 0, 8) . '.local',
                'gender' => 'female',
                'date_of_birth' => '1995-03-10',
                'contact' => [
                    'phone' => '+84 92 345 6789',
                    'address' => '456 Sales Street, District 1, HCMC'
                ],
                'status' => 'active',
                'working_type' => 'fulltime'
            ],
            [
                'first_name' => 'Minh',
                'last_name' => 'Le',
                'email' => 'minh.le@tenant' . substr($tenant->id, 0, 8) . '.local',
                'gender' => 'male',
                'date_of_birth' => '1993-07-20',
                'contact' => [
                    'phone' => '+84 93 456 7890',
                    'address' => '789 Business Avenue, District 3, HCMC'
                ],
                'status' => 'active',
                'working_type' => 'fulltime'
            ]
        ];

        foreach ($testSalePersons as $index => $saleData) {
            try {
                // Kiểm tra xem sale person đã tồn tại chưa
                $existingSale = DB::connection('mysql')->table('employee_profiles')
                    ->where('tenant_id', $tenant->id)
                    ->where('email', $saleData['email'])
                    ->first();

                if ($existingSale) {
                    $results[] = [
                        'id' => $existingSale->id,
                        'name' => $saleData['first_name'] . ' ' . $saleData['last_name'],
                        'email' => $saleData['email'],
                        'role' => 'Sale',
                        'status' => 'exists',
                        'message' => 'Sale person already exists'
                    ];
                    continue;
                }

                // Tạo sale person mới với new_role_id
                $saleId = \Illuminate\Support\Str::uuid();
                DB::connection('mysql')->table('employee_profiles')->insert([
                    'id' => $saleId,
                    'tenant_id' => $tenant->id,
                    'first_name' => $saleData['first_name'],
                    'last_name' => $saleData['last_name'],
                    'email' => $saleData['email'],
                    'password' => bcrypt('123456789'), // Default password
                    'gender' => $saleData['gender'],
                    'date_of_birth' => $saleData['date_of_birth'],
                    'contact' => json_encode($saleData['contact']),
                    'status' => $saleData['status'],
                    'working_type' => $saleData['working_type'],
                    'new_role_id' => $saleRole->id, // Assign sale role
                    'is_verified' => true,
                    'created_at' => now(),
                    'updated_at' => now()
                ]);

                // Create record in tenant_user table
                try {
                    $inserted = DB::connection('mysql')->table('tenant_user')->insertOrIgnore([
                        'user_id' => $saleId,
                        'tenant_id' => $tenant->id,
                        'role' => 'sale',
                        'kpi_status' => null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                    
                    if ($inserted) {
                        Log::info('Created tenant_user record for sale', [
                            'user_id' => $saleId,
                            'tenant_id' => $tenant->id,
                            'role' => 'sale',
                        ]);
                    } else {
                        Log::warning('tenant_user record already exists or insert failed for sale', [
                            'user_id' => $saleId,
                            'tenant_id' => $tenant->id,
                        ]);
                    }
                } catch (\Throwable $e) {
                    Log::error('Failed creating tenant_user for sale in importTestSalePersons', [
                        'sale_id' => $saleId,
                        'tenant_id' => $tenant->id,
                        'error' => $e->getMessage(),
                        'trace' => $e->getTraceAsString(),
                    ]);
                    throw $e; // Re-throw để biết có lỗi xảy ra
                }

                $results[] = [
                    'id' => $saleId,
                    'name' => $saleData['first_name'] . ' ' . $saleData['last_name'],
                    'email' => $saleData['email'],
                    'role' => 'Sale',
                    'role_id' => $saleRole->id,
                    'status' => 'created',
                    'message' => 'Sale person created successfully with role assigned'
                ];

            } catch (\Exception $e) {
                $results[] = [
                    'name' => $saleData['first_name'] . ' ' . $saleData['last_name'],
                    'email' => $saleData['email'],
                    'status' => 'error',
                    'message' => 'Failed to create sale person: ' . $e->getMessage()
                ];
            }
        }

        return $results;
    }

    /**
     * Assign staff to locations via employee_locations pivot table
     * Strategy: Each staff member is assigned to ONE location (round-robin distribution)
     */
    private function assignStaffToLocations(\App\Models\Tenant $tenant): array
    {
        $results = [];

        try {
            // Lấy tất cả locations của tenant
            $locations = DB::connection('mysql')->table('locations')
                ->where('tenant_id', $tenant->id)
                ->get();

            // Lấy tất cả staff của tenant
            $staff = DB::connection('mysql')->table('employee_profiles')
                ->where('tenant_id', $tenant->id)
                ->get();

            if ($locations->isEmpty() || $staff->isEmpty()) {
                return [
                    'status' => 'skipped',
                    'message' => 'No locations or staff found to assign'
                ];
            }

            Log::info('AssignStaffToLocations: Starting', [
                'tenant_id' => $tenant->id,
                'locations_count' => $locations->count(),
                'staff_count' => $staff->count(),
            ]);

            // Assign each staff to ONE location using round-robin
            $locationIndex = 0;
            $locationsArray = $locations->toArray();
            $totalLocations = count($locationsArray);

            foreach ($staff as $staffMember) {
                // Check if staff already has a location assignment
                $existingAssignment = DB::connection('mysql')->table('employee_locations')
                    ->where('therapist_id', $staffMember->id)
                    ->first();

                if ($existingAssignment) {
                    $existingLocation = DB::connection('mysql')->table('locations')
                        ->where('id', $existingAssignment->location_id)
                        ->first();
                    
                    $results[] = [
                        'staff_name' => $staffMember->first_name . ' ' . $staffMember->last_name,
                        'location_name' => $existingLocation->name ?? 'Unknown',
                        'status' => 'exists',
                        'message' => 'Staff already assigned to a location'
                    ];
                    continue;
                }

                // Assign to one location (round-robin)
                $location = $locationsArray[$locationIndex % $totalLocations];
                $locationIndex++;

                // Tạo assignment mới
                $assignmentId = \Illuminate\Support\Str::uuid();
                DB::connection('mysql')->table('employee_locations')->insert([
                    'id' => $assignmentId,
                    'location_id' => $location->id,
                    'therapist_id' => $staffMember->id,
                    'created_at' => now(),
                    'updated_at' => now()
                ]);

                $results[] = [
                    'id' => $assignmentId,
                    'staff_name' => $staffMember->first_name . ' ' . $staffMember->last_name,
                    'location_name' => $location->name,
                    'status' => 'created',
                    'message' => 'Staff assigned to location successfully'
                ];

                Log::info('AssignStaffToLocations: Assigned staff to location', [
                    'staff_id' => $staffMember->id,
                    'location_id' => $location->id,
                ]);
            }

            Log::info('AssignStaffToLocations: Completed', [
                'tenant_id' => $tenant->id,
                'assignments' => count($results),
            ]);

            return $results;

        } catch (\Exception $e) {
            Log::error('AssignStaffToLocations: Fatal error', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return [
                'status' => 'error',
                'message' => 'Failed to assign staff to locations: ' . $e->getMessage()
            ];
        }
    }

    /**
     * Import Employee Services - Assign services to therapists
     * Strategy:
     * - Get all therapists (employee_profiles with therapist role)
     * - Get all services for this tenant
     * - Assign services to therapists based on specialty/skills or assign all
     */
    private function importEmployeeServices(\App\Models\Tenant $tenant): array
    {
        $results = [
            'total_therapists' => 0,
            'total_services' => 0,
            'assignments' => 0,
            'exists' => 0,
            'details' => [],
        ];

        try {
            Log::info('ImportEmployeeServices: Starting', [
                'tenant_id' => $tenant->id,
            ]);

            // Get therapist role
            $therapistRole = DB::connection('mysql')->table('roles_2')
                ->where('tenant_id', $tenant->id)
                ->where('code', 'therapist')
                ->first();

            if (!$therapistRole) {
                Log::warning('ImportEmployeeServices: Therapist role not found');
                return [
                    'status' => 'skipped',
                    'message' => 'Therapist role not found for tenant',
                ];
            }

            // Get all therapists for this tenant
            $therapists = DB::connection('mysql')->table('employee_profiles')
                ->where('tenant_id', $tenant->id)
                ->where('new_role_id', $therapistRole->id)
                ->whereNull('deleted_at')
                ->get();

            if ($therapists->isEmpty()) {
                Log::info('ImportEmployeeServices: No therapists found');
                return [
                    'status' => 'skipped',
                    'message' => 'No therapists found to assign services',
                ];
            }

            // Get all services for this tenant
            $services = DB::connection('booking_db')->table('services')
                ->where('tenant_id', $tenant->id)
                ->where('status', 'active')
                ->whereNull('deleted_at')
                ->get();

            if ($services->isEmpty()) {
                Log::info('ImportEmployeeServices: No services found');
                return [
                    'status' => 'skipped',
                    'message' => 'No services found to assign',
                ];
            }

            $results['total_therapists'] = $therapists->count();
            $results['total_services'] = $services->count();

            Log::info('ImportEmployeeServices: Found data', [
                'therapists' => $results['total_therapists'],
                'services' => $results['total_services'],
            ]);

            // Assign services to each therapist
            foreach ($therapists as $therapist) {
                $therapistAssignments = 0;
                $therapistExists = 0;

                // Strategy: Assign ALL services to each therapist
                // Alternative: Could filter based on skills/specialty
                foreach ($services as $service) {
                    try {
                        // Check if assignment already exists
                        $exists = DB::connection('booking_db')->table('employee_services')
                            ->where('employee_artist_profile_id', $therapist->id)
                            ->where('service_id', $service->id)
                            ->exists();

                        if ($exists) {
                            $therapistExists++;
                            $results['exists']++;
                            continue;
                        }

                        // Create employee_service assignment
                        $employeeServiceId = \Illuminate\Support\Str::uuid();
                        DB::connection('booking_db')->table('employee_services')->insert([
                            'id' => $employeeServiceId,
                            'employee_artist_profile_id' => $therapist->id,
                            'service_id' => $service->id,
                            'brand_id' => null, // Not used in current system
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);

                        $therapistAssignments++;
                        $results['assignments']++;

                    } catch (\Throwable $e) {
                        Log::warning('ImportEmployeeServices: Failed to assign service', [
                            'therapist_id' => $therapist->id,
                            'service_id' => $service->id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                }

                $results['details'][] = [
                    'therapist_id' => $therapist->id,
                    'therapist_name' => ($therapist->first_name ?? '') . ' ' . ($therapist->last_name ?? ''),
                    'therapist_email' => $therapist->email,
                    'services_assigned' => $therapistAssignments,
                    'services_exists' => $therapistExists,
                    'total_services' => $therapistAssignments + $therapistExists,
                ];

                Log::info('ImportEmployeeServices: Assigned services to therapist', [
                    'therapist_id' => $therapist->id,
                    'assigned' => $therapistAssignments,
                    'exists' => $therapistExists,
                ]);
            }

            Log::info('ImportEmployeeServices: Completed', [
                'tenant_id' => $tenant->id,
                'total_assignments' => $results['assignments'],
                'total_exists' => $results['exists'],
            ]);

            return $results;

        } catch (\Throwable $e) {
            Log::error('ImportEmployeeServices: Fatal error', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return [
                'status' => 'error',
                'message' => 'Failed to import employee services: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Import Role Permissions for BOD, Sale, and Therapist roles
     * Strategy:
     * - Get all active permissions from permissions_2 table
     * - Find BOD role for this tenant (code = 'bod')
     * - Assign ALL permissions to BOD role
     * - Find Sale role for this tenant (code = 'sale')
     * - Assign ALL permissions to Sale role
     * - Find Therapist role for this tenant (code = 'therapist')
     * - Assign ALL permissions to Therapist role
     */
    private function importRolePermissions(\App\Models\Tenant $tenant): array
    {
        $results = [];

        try {
            Log::info('ImportRolePermissions: Starting', [
                'tenant_id' => $tenant->id,
            ]);

            // Get all active LEAF permissions from permissions_2 table
            // Leaf permissions = permissions that have no children (not parent of any other permission)
            $allPermissions = DB::connection('mysql')
                ->table('permissions_2')
                ->where('is_active', true)
                ->whereNull('deleted_at')
                ->get();

            // Get IDs that appear as parent_id in the permissions table
            // These are IDs of permissions that HAVE children
            $idsWithChildren = $allPermissions->pluck('parent_id')->filter()->unique()->toArray();

            // Leaf permissions = permissions whose ID does NOT appear in $idsWithChildren
            // (meaning: no other permission has this permission as parent = no children = leaf)
            $permissions = $allPermissions->filter(function ($permission) use ($idsWithChildren) {
                return !in_array($permission->id, $idsWithChildren);
            });

            if ($permissions->isEmpty()) {
                Log::warning('ImportRolePermissions: No active leaf permissions found');
                return [
                    'status' => 'skipped',
                    'message' => 'No active leaf permissions found to assign',
                ];
            }

            Log::info('ImportRolePermissions: Found leaf permissions', [
                'total_permissions' => $allPermissions->count(),
                'leaf_permissions' => $permissions->count(),
                'permissions_with_children' => count($idsWithChildren),
            ]);

            // Get BOD, Sale, and Therapist roles for this tenant
            $roles = DB::connection('mysql')
                ->table('roles_2')
                ->where('tenant_id', $tenant->id)
                ->whereIn('code', ['bod', 'sale', 'therapist'])
                ->get()
                ->keyBy('code');

            if ($roles->isEmpty()) {
                Log::warning('ImportRolePermissions: No roles found for tenant', [
                    'tenant_id' => $tenant->id,
                ]);
                return [
                    'status' => 'error',
                    'message' => 'No roles (bod/sale/therapist) found for tenant',
                ];
            }

            Log::info('ImportRolePermissions: Found roles', [
                'roles' => $roles->keys()->toArray(),
            ]);

            DB::connection('mysql')->beginTransaction();

            foreach ($roles as $roleCode => $role) {
                $assignedCount = 0;
                $existsCount = 0;

                foreach ($permissions as $permission) {
                    // Check if role-permission assignment already exists
                    $exists = DB::connection('mysql')
                        ->table('role_permissions_2')
                        ->where('role_id', $role->id)
                        ->where('permission_id', $permission->id)
                        ->exists();

                    if ($exists) {
                        $existsCount++;
                        continue;
                    }

                    // Create role-permission assignment
                    DB::connection('mysql')->table('role_permissions_2')->insert([
                        'role_id' => $role->id,
                        'permission_id' => $permission->id,
                        'created_at' => now(),
                    ]);

                    $assignedCount++;
                }

                $results[] = [
                    'role_code' => $roleCode,
                    'role_name' => $role->name,
                    'role_id' => $role->id,
                    'assigned_permissions' => $assignedCount,
                    'existing_permissions' => $existsCount,
                    'total_permissions' => $permissions->count(),
                    'status' => 'success',
                    'message' => "Assigned {$assignedCount} permissions to {$roleCode} role",
                ];

                Log::info('ImportRolePermissions: Role permissions assigned', [
                    'role_code' => $roleCode,
                    'assigned' => $assignedCount,
                    'exists' => $existsCount,
                ]);
            }

            DB::connection('mysql')->commit();

            Log::info('ImportRolePermissions: Completed', [
                'tenant_id' => $tenant->id,
                'results_count' => count($results),
            ]);

            return $results;

        } catch (\Throwable $e) {
            DB::connection('mysql')->rollBack();
            Log::error('ImportRolePermissions: Fatal error', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return [
                'status' => 'error',
                'message' => 'Failed to import role permissions: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Import User Permissions for Sale and Therapist users
     * Strategy:
     * - Get all active permissions from permissions_2 table
     * - Find the first admin for this tenant (to use as granted_by)
     * - Find all sale persons (new_role_id = sale role)
     * - Assign ALL permissions to each sale person
     * - Find all therapists (new_role_id = therapist role)
     * - Assign ALL permissions to each therapist
     */
    private function importUserPermissions(\App\Models\Tenant $tenant): array
    {
        $results = [];

        try {
            Log::info('ImportUserPermissions: Starting', [
                'tenant_id' => $tenant->id,
            ]);

            // Get all active LEAF permissions from permissions_2 table
            // Leaf permissions = permissions that have no children (not parent of any other permission)
            $allPermissions = DB::connection('mysql')
                ->table('permissions_2')
                ->where('is_active', true)
                ->whereNull('deleted_at')
                ->get();

            // Get IDs that appear as parent_id in the permissions table
            // These are IDs of permissions that HAVE children
            $idsWithChildren = $allPermissions->pluck('parent_id')->filter()->unique()->toArray();

            // Leaf permissions = permissions whose ID does NOT appear in $idsWithChildren
            // (meaning: no other permission has this permission as parent = no children = leaf)
            $permissions = $allPermissions->filter(function ($permission) use ($idsWithChildren) {
                return !in_array($permission->id, $idsWithChildren);
            });

            if ($permissions->isEmpty()) {
                Log::warning('ImportUserPermissions: No active leaf permissions found');
                return [
                    'status' => 'skipped',
                    'message' => 'No active leaf permissions found to assign',
                ];
            }

            Log::info('ImportUserPermissions: Found leaf permissions', [
                'total_permissions' => $allPermissions->count(),
                'leaf_permissions' => $permissions->count(),
                'permissions_with_children' => count($idsWithChildren),
            ]);

            // Find admin for this tenant (use as granted_by)
            // Try multiple strategies to find admin
            $admin = DB::connection('mysql')
                ->table('admins')
                ->where('tenant_id', $tenant->id)
                ->whereNull('deleted_at')
                ->first();

            // If no admin found by tenant_id, try finding by email (from tenant)
            if (!$admin) {
                $admin = DB::connection('mysql')
                    ->table('admins')
                    ->where('email', $tenant->email)
                    ->whereNull('deleted_at')
                    ->first();
            }

            // If still no admin found, use any active admin (fallback)
            if (!$admin) {
                $admin = DB::connection('mysql')
                    ->table('admins')
                    ->where('status', 'ACTIVE')
                    ->whereNull('deleted_at')
                    ->orderBy('created_at', 'desc')
                    ->first();
            }

            if (!$admin) {
                Log::warning('ImportUserPermissions: No admin found', [
                    'tenant_id' => $tenant->id,
                    'tenant_email' => $tenant->email,
                ]);
                return [
                    'status' => 'error',
                    'message' => 'No admin found to use as granted_by',
                ];
            }

            Log::info('ImportUserPermissions: Using admin as granted_by', [
                'admin_id' => $admin->id,
                'admin_email' => $admin->email,
            ]);

            // Get Sale and Therapist role IDs
            $saleRole = DB::connection('mysql')
                ->table('roles_2')
                ->where('tenant_id', $tenant->id)
                ->where('code', 'sale')
                ->first();

            $therapistRole = DB::connection('mysql')
                ->table('roles_2')
                ->where('tenant_id', $tenant->id)
                ->where('code', 'therapist')
                ->first();

            if (!$saleRole || !$therapistRole) {
                Log::warning('ImportUserPermissions: Sale or Therapist role not found', [
                    'sale_role' => $saleRole ? 'found' : 'not found',
                    'therapist_role' => $therapistRole ? 'found' : 'not found',
                ]);
                return [
                    'status' => 'error',
                    'message' => 'Sale or Therapist role not found for tenant',
                ];
            }

            // Get all sale persons and therapists for this tenant
            $users = DB::connection('mysql')
                ->table('employee_profiles')
                ->where('tenant_id', $tenant->id)
                ->whereIn('new_role_id', [$saleRole->id, $therapistRole->id])
                ->whereNull('deleted_at')
                ->get();

            if ($users->isEmpty()) {
                Log::warning('ImportUserPermissions: No users found to assign permissions');
                return [
                    'status' => 'skipped',
                    'message' => 'No sale persons or therapists found',
                ];
            }

            Log::info('ImportUserPermissions: Found users', [
                'count' => $users->count(),
            ]);

            DB::connection('mysql')->beginTransaction();

            foreach ($users as $user) {
                $assignedCount = 0;
                $existsCount = 0;
                $userRole = $user->new_role_id === $saleRole->id ? 'sale' : 'therapist';

                foreach ($permissions as $permission) {
                    // Check if user-permission assignment already exists
                    $exists = DB::connection('mysql')
                        ->table('user_permissions_2')
                        ->where('user_id', $user->id)
                        ->where('permission_id', $permission->id)
                        ->exists();

                    if ($exists) {
                        $existsCount++;
                        continue;
                    }

                    // Create user-permission assignment
                    DB::connection('mysql')->table('user_permissions_2')->insert([
                        'user_id' => $user->id,
                        'permission_id' => $permission->id,
                        'granted_by' => $admin->id,
                        'created_at' => now(),
                    ]);

                    $assignedCount++;
                }

                $results[] = [
                    'user_id' => $user->id,
                    'user_name' => $user->first_name . ' ' . $user->last_name,
                    'user_email' => $user->email,
                    'user_role' => $userRole,
                    'assigned_permissions' => $assignedCount,
                    'existing_permissions' => $existsCount,
                    'total_permissions' => $permissions->count(),
                    'status' => 'success',
                    'message' => "Assigned {$assignedCount} permissions to {$userRole}",
                ];

                Log::info('ImportUserPermissions: User permissions assigned', [
                    'user_id' => $user->id,
                    'user_role' => $userRole,
                    'assigned' => $assignedCount,
                    'exists' => $existsCount,
                ]);
            }

            DB::connection('mysql')->commit();

            Log::info('ImportUserPermissions: Completed', [
                'tenant_id' => $tenant->id,
                'results_count' => count($results),
            ]);

            return $results;

        } catch (\Throwable $e) {
            DB::connection('mysql')->rollBack();
            Log::error('ImportUserPermissions: Fatal error', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return [
                'status' => 'error',
                'message' => 'Failed to import user permissions: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Sync Tenant Users - Ensure all employees have tenant_user records
     * Strategy:
     * - Get all employee_profiles for this tenant
     * - Check if each employee has a tenant_user record
     * - Create missing tenant_user records
     */
    private function syncTenantUsers(\App\Models\Tenant $tenant): array
    {
        $results = [
            'checked' => 0,
            'created' => 0,
            'exists' => 0,
            'details' => [],
        ];

        try {
            Log::info('SyncTenantUsers: Starting', [
                'tenant_id' => $tenant->id,
            ]);

            // Get all employees for this tenant
            $employees = DB::connection('mysql')
                ->table('employee_profiles')
                ->where('tenant_id', $tenant->id)
                ->whereNull('deleted_at')
                ->get();

            if ($employees->isEmpty()) {
                Log::info('SyncTenantUsers: No employees found');
                return [
                    'status' => 'skipped',
                    'message' => 'No employees found for this tenant',
                ];
            }

            Log::info('SyncTenantUsers: Found employees', [
                'count' => $employees->count(),
            ]);

            // Get role mapping to determine role name
            $roles = DB::connection('mysql')
                ->table('roles_2')
                ->where('tenant_id', $tenant->id)
                ->get()
                ->keyBy('id');

            foreach ($employees as $employee) {
                $results['checked']++;

                // Check if tenant_user record exists
                $exists = DB::connection('mysql')
                    ->table('tenant_user')
                    ->where('user_id', $employee->id)
                    ->where('tenant_id', $tenant->id)
                    ->exists();

                if ($exists) {
                    $results['exists']++;
                    Log::debug('SyncTenantUsers: tenant_user exists', [
                        'user_id' => $employee->id,
                    ]);
                    continue;
                }

                // Determine role name from new_role_id
                $roleName = 'staff'; // Default role
                if ($employee->new_role_id && isset($roles[$employee->new_role_id])) {
                    $roleName = $roles[$employee->new_role_id]->code ?? 'staff';
                }

                // Create tenant_user record
                try {
                    $inserted = DB::connection('mysql')->table('tenant_user')->insert([
                        'user_id' => $employee->id,
                        'tenant_id' => $tenant->id,
                        'role' => $roleName,
                        'kpi_status' => null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);

                    if ($inserted) {
                        $results['created']++;
                        $results['details'][] = [
                            'user_id' => $employee->id,
                            'email' => $employee->email,
                            'name' => ($employee->first_name ?? '') . ' ' . ($employee->last_name ?? ''),
                            'role' => $roleName,
                            'status' => 'created',
                        ];

                        Log::info('SyncTenantUsers: Created tenant_user', [
                            'user_id' => $employee->id,
                            'tenant_id' => $tenant->id,
                            'role' => $roleName,
                        ]);
                    }
                } catch (\Throwable $e) {
                    Log::error('SyncTenantUsers: Failed to create tenant_user', [
                        'user_id' => $employee->id,
                        'tenant_id' => $tenant->id,
                        'error' => $e->getMessage(),
                    ]);
                    $results['details'][] = [
                        'user_id' => $employee->id,
                        'email' => $employee->email,
                        'status' => 'error',
                        'error' => $e->getMessage(),
                    ];
                }
            }

            Log::info('SyncTenantUsers: Completed', [
                'tenant_id' => $tenant->id,
                'checked' => $results['checked'],
                'created' => $results['created'],
                'exists' => $results['exists'],
            ]);

            return $results;

        } catch (\Throwable $e) {
            Log::error('SyncTenantUsers: Fatal error', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return [
                'status' => 'error',
                'message' => 'Failed to sync tenant users: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Import Admin Permissions - Assign all permissions to admin user
     * Strategy:
     * - Get all active leaf permissions from permissions_2 table
     * - Find admin for this tenant
     * - Assign ALL leaf permissions to admin user in user_permissions_2 table
     * - Use admin itself as granted_by (self-granted)
     */
    private function importAdminPermissions(\App\Models\Tenant $tenant): array
    {
        $results = [];

        try {
            Log::info('ImportAdminPermissions: Starting', [
                'tenant_id' => $tenant->id,
            ]);

            // Get all active LEAF permissions from permissions_2 table
            // Leaf permissions = permissions that have no children (not parent of any other permission)
            $allPermissions = DB::connection('mysql')
                ->table('permissions_2')
                ->where('is_active', true)
                ->whereNull('deleted_at')
                ->get();

            // Get IDs that appear as parent_id in the permissions table
            // These are IDs of permissions that HAVE children
            $idsWithChildren = $allPermissions->pluck('parent_id')->filter()->unique()->toArray();

            // Leaf permissions = permissions whose ID does NOT appear in $idsWithChildren
            // (meaning: no other permission has this permission as parent = no children = leaf)
            $permissions = $allPermissions->filter(function ($permission) use ($idsWithChildren) {
                return !in_array($permission->id, $idsWithChildren);
            });

            if ($permissions->isEmpty()) {
                Log::warning('ImportAdminPermissions: No active leaf permissions found');
                return [
                    'status' => 'skipped',
                    'message' => 'No active leaf permissions found to assign',
                ];
            }

            Log::info('ImportAdminPermissions: Found leaf permissions', [
                'total_permissions' => $allPermissions->count(),
                'leaf_permissions' => $permissions->count(),
                'permissions_with_children' => count($idsWithChildren),
            ]);

            // Find admin for this tenant
            // Try multiple strategies to find admin
            $admin = DB::connection('mysql')
                ->table('admins')
                ->where('tenant_id', $tenant->id)
                ->whereNull('deleted_at')
                ->first();

            // If no admin found by tenant_id, try finding by email (from tenant)
            if (!$admin) {
                $admin = DB::connection('mysql')
                    ->table('admins')
                    ->where('email', $tenant->email)
                    ->whereNull('deleted_at')
                    ->first();
            }

            if (!$admin) {
                Log::warning('ImportAdminPermissions: No admin found for tenant', [
                    'tenant_id' => $tenant->id,
                    'tenant_email' => $tenant->email,
                ]);
                return [
                    'status' => 'error',
                    'message' => 'No admin found for this tenant',
                ];
            }

            Log::info('ImportAdminPermissions: Found admin', [
                'admin_id' => $admin->id,
                'admin_email' => $admin->email,
            ]);

            DB::connection('mysql')->beginTransaction();

            $assignedCount = 0;
            $existsCount = 0;

            foreach ($permissions as $permission) {
                // Check if admin-permission assignment already exists
                $exists = DB::connection('mysql')
                    ->table('user_permissions_2')
                    ->where('user_id', $admin->id)
                    ->where('permission_id', $permission->id)
                    ->exists();

                if ($exists) {
                    $existsCount++;
                    continue;
                }

                // Create admin-permission assignment
                // Use admin itself as granted_by (self-granted)
                DB::connection('mysql')->table('user_permissions_2')->insert([
                    'user_id' => $admin->id,
                    'permission_id' => $permission->id,
                    'granted_by' => $admin->id, // Self-granted
                    'created_at' => now(),
                ]);

                $assignedCount++;
            }

            DB::connection('mysql')->commit();

            $result = [
                'admin_id' => $admin->id,
                'admin_email' => $admin->email,
                'admin_name' => $admin->name ?? 'N/A',
                'assigned_permissions' => $assignedCount,
                'existing_permissions' => $existsCount,
                'total_permissions' => $permissions->count(),
                'status' => 'success',
                'message' => "Assigned {$assignedCount} permissions to admin user",
            ];

            Log::info('ImportAdminPermissions: Completed', [
                'tenant_id' => $tenant->id,
                'admin_id' => $admin->id,
                'assigned' => $assignedCount,
                'exists' => $existsCount,
            ]);

            return $result;

        } catch (\Throwable $e) {
            DB::connection('mysql')->rollBack();
            Log::error('ImportAdminPermissions: Fatal error', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return [
                'status' => 'error',
                'message' => 'Failed to import admin permissions: ' . $e->getMessage(),
            ];
        }
    }
}
