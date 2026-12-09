<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use App\Models\Admin;
use App\Models\EmployeeProfile;
use App\Models\Company;
use App\Services\CloudflareDnsService;
use App\Services\NginxProxyManagerService;
use App\Services\TenantMasterDataImportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class AdminSetupController extends Controller
{
    protected $cloudflareService;
    protected $npmService;
    protected $masterDataImportService;

    public function __construct(
        CloudflareDnsService $cloudflareService, 
        NginxProxyManagerService $npmService,
        TenantMasterDataImportService $masterDataImportService
    ) {
        $this->cloudflareService = $cloudflareService;
        $this->npmService = $npmService;
        $this->masterDataImportService = $masterDataImportService;
    }

    /**
     * Setup DNS qua CloudflareController API
     */
    private function setupDnsViaCloudflareAPI($subdomain)
    {
        try {
            $serverIp = config('services.server.ip', '54.179.131.20');
            $serverPort = 10000; // Force port 10000 to fix redirect loop issue
            
            // Log::info('Setting up DNS via CloudflareController', [
            //     'subdomain' => $subdomain,
            //     'server_ip' => $serverIp,
            //     'server_port' => $serverPort
            // ]);
            
            // Gọi trực tiếp CloudflareController thay vì HTTP API để tránh auth issue
            $controller = new \App\Http\Controllers\Api\Tools\CloudflareController();
            $request = new \Illuminate\Http\Request([
                'subdomain' => $subdomain,
                'target' => $serverIp,
                'forward_hostname' => $serverIp,
                'forward_port' => $serverPort,
                'proxied' => false,
                'ttl' => 'auto',
                'enable_ssl' => true,
                'scheme' => 'http'
            ]);
            
            $response = $controller->createSubdomainWithProxy($request);
            $responseData = json_decode($response->getContent(), true);
            
            if ($response->isSuccessful() && isset($responseData['success']) && $responseData['success']) {
               
                return $responseData;
            } else {
                $error = $responseData['error'] ?? 'Unknown error from CloudflareController';
                Log::error('CloudflareController failed', [
                    'subdomain' => $subdomain,
                    'status' => $response->getStatusCode(),
                    'error' => $error,
                    'response' => $responseData
                ]);
                return [
                    'success' => false,
                    'error' => $error
                ];
            }
            
        } catch (\Exception $e) {
            Log::error('Failed to call CloudflareController', [
                'subdomain' => $subdomain,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Setup DNS (PROD) qua CloudflareController API (dùng hostname/NPM prod)
     */
    private function setupDnsViaCloudflareAPIProd($subdomain)
    {
        try {
            // Gọi trực tiếp CloudflareController (prod) để tránh auth issue
            $controller = new \App\Http\Controllers\Api\Tools\CloudflareController();
            $request = new \Illuminate\Http\Request([
                'subdomain' => $subdomain,
                'enable_ssl' => true,
            ]);

            $response = $controller->createSubdomainWithProxyProd($request);
            $responseData = json_decode($response->getContent(), true);

            if ($response->isSuccessful() && isset($responseData['success']) && $responseData['success']) {
                               return $responseData;
            } else {
                $error = $responseData['error'] ?? 'Unknown error from CloudflareController (prod)';
               
                return [
                    'success' => false,
                    'error' => $error
                ];
            }

        } catch (\Exception $e) {
            Log::error('Failed to call CloudflareController (prod)', [
                'subdomain' => $subdomain,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Hàm 1: Tạo subdomain với SSL (sử dụng CloudflareController) - DEPRECATED
     */
    private function createSubdomainWithProxy($subdomain, $enableSsl = true)
    {
        try {
            Log::info('Creating subdomain with proxy', [
                'subdomain' => $subdomain,
                'ssl' => $enableSsl
            ]);

            // Sử dụng CloudflareController để tạo subdomain + proxy + SSL
            $cloudflareController = new \App\Http\Controllers\Api\Tools\CloudflareController();
            
            // Tạo request object
            $request = new \Illuminate\Http\Request();
            $request->merge([
                'subdomain' => $subdomain,
                'target' => config('services.server.ip', '54.179.131.20'),
                'forward_hostname' => config('services.server.ip', '54.179.131.20'),
                'forward_port' => 10000, // Force port 10000 to fix redirect loop issue
                'proxied' => false,
                'ttl' => 'auto',
                'enable_ssl' => $enableSsl,
                'scheme' => 'http'
            ]);

            // Gọi method createSubdomainWithProxy
            $response = $cloudflareController->createSubdomainWithProxy($request);
            $responseData = $response->getData(true);

            if ($responseData['success']) {
                return [
                    'success' => true,
                    'domain' => $subdomain . '.mykomo.co',
                    'subdomain' => $subdomain,
                    'ssl_enabled' => $enableSsl,
                    'cloudflare_response' => $responseData,
                    'status' => 'completed'
                ];
            } else {
                throw new \Exception($responseData['error'] ?? 'Unknown error from CloudflareController');
            }

        } catch (\Exception $e) {
            Log::error('Failed to create subdomain with proxy', [
                'subdomain' => $subdomain,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * Hàm 2: Tạo admin account cho tenant
     */
    private function createAdminAccount($tenantId, $adminName, $adminEmail, $adminPassword)
    {
        try {
            Log::info('DEBUG createAdminAccount: Input parameters', [
                'tenant_id' => $tenantId,
                'tenant_id_type' => gettype($tenantId),
                'admin_name' => $adminName,
                'admin_email' => $adminEmail
            ]);
            
            Log::info('Creating admin account', [
                'tenant_id' => $tenantId,
                'admin_email' => $adminEmail
            ]);

            // Áp dụng logic giống RegisterController
            $hashRandom = Str::random(6);
            $combinedString = $hashRandom . '.' . $adminPassword;
            $hashedPassword = Hash::make($combinedString);

           
            
            $admin = Admin::create([
                'name' => $adminName,
                'email' => $adminEmail,
                'password' => $hashedPassword, // Hash của (random + password)
                'hash' => $hashRandom, // Chuỗi random 6 ký tự
                'tenant_id' => $tenantId,
                'status' => 'active'
            ]);

          

            // Thêm admin vào bảng tenant_user với role 'admin'
            $admin->tenants()->attach($tenantId, [
                'role' => 'admin',
                'created_at' => now(),
                'updated_at' => now()
            ]);
            
           

        

            return [
                'success' => true,
                'admin' => [
                    'id' => $admin->id,
                    'name' => $admin->name,
                    'email' => $admin->email,
                    'status' => $admin->status,
                    'tenant_id' => $admin->tenant_id
                ]
            ];

        } catch (\Exception $e) {
            Log::error('Failed to create admin account', [
                'tenant_id' => $tenantId,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * Hàm 3: Import master data cho tenant
     */
    private function importMasterDataForTenant($tenant, $businessTypeId = null)
    {
        try {
        
            
            $masterDataResult = $this->masterDataImportService->importMasterDataForTenant($tenant, $businessTypeId);
            
        

            return $masterDataResult;

        } catch (\Exception $e) {
            Log::error('Master data import failed', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage()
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
     * Tạo tenant với thông tin đầy đủ + admin account + master data
     * POST /api/admin-setup/create-tenant-complete
     */
    public function createTenantComplete(Request $request)
    {
        try {
            $request->validate([
                'business_type_id' => 'required|string', // UUID format
                'name' => 'required|string|max:255', // Tên tenant từ FE
                'first_name' => 'required|string|max:255',
                'last_name' => 'required|string|max:255',
                'phone' => 'required|string|max:20',
                'booking_management_method' => 'required|string',
                'bookable_staff' => 'required|string|max:255',
                'email' => 'required|email|unique:admins,email',
                'password' => 'required|string|min:6',
                'logo' => 'nullable|string|url|max:500',
                'subdomain' => 'required|string|regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/'
            ]);

            DB::beginTransaction();

            // 1. Lấy business type từ database
            // Kiểm tra column logo có tồn tại không  
            $columns = DB::connection('mysql')->getSchemaBuilder()->getColumnListing('business_types');
            $hasLogoColumn = in_array('logo', $columns);
            
            $selectFields = ['id', 'business_name as name', 'description'];
            if ($hasLogoColumn) {
                $selectFields[] = 'logo';
            }
            
            $businessType = DB::connection('mysql')
                ->table('business_types')
                ->select($selectFields)
                ->where('id', $request->business_type_id)
                ->first();
                
            if (!$businessType) {
                return response()->json([
                    'success' => false,
                    'message' => "Invalid business_type_id: {$request->business_type_id}",
                    'error' => 'Business type not found'
                ], 400);
            }

            // Convert object to array for compatibility
            $businessType = (array) $businessType;
            
            // Thêm logo = null nếu column không tồn tại
            if (!$hasLogoColumn) {
                $businessType['logo'] = null;
            }

            // 2. Lấy logo URL (ưu tiên request, fallback về business type logo)
            $logoUrl = $request->logo ?: $businessType['logo'];
            if ($logoUrl) {
                Log::info('Logo URL determined', [
                    'url' => $logoUrl,
                    'source' => $request->logo ? 'request' : 'business_type'
                ]);
            }

            // 3. Tạo full domain từ subdomain
            $subdomain = $request->subdomain;
            $zoneName = config('services.cloudflare.zone_name', 'mykomo.co');
            $fullDomain = $subdomain . '.' . $zoneName;
            
            // Kiểm tra domain đã tồn tại chưa
            $existingTenant = Tenant::where('domain', $fullDomain)->first();
            if ($existingTenant) {
                return response()->json([
                    'success' => false,
                    'message' => "Domain {$fullDomain} already exists",
                    'error' => 'Domain already taken'
                ], 400);
            }
            
            Log::info('Using business type and subdomain', [
                'business_type_id' => $request->business_type_id,
                'business_type_name' => $businessType['name'],
                'subdomain' => $subdomain,
                'full_domain' => $subdomain
            ]);

            // 4. Tạo Tenant với name từ FE
            $tenant = Tenant::create([
                'name' => $request->name, // Dùng name từ FE
                'domain' => $subdomain,
                'email' => $request->email,
                'phone_number' => $request->phone,
                'address' => '', // Có thể thêm field address nếu cần
                'status' => 'active',
                'description' => 'Auto-created tenant - ' . $businessType['name'] . ' - ' . $request->booking_management_method . ' booking management',
                'logo' => $logoUrl,
                'booking_management_method' => $request->booking_management_method,
                'bookable_staff' => $request->bookable_staff,
                'is_trial' => true,
            ]);       
            
            // 4.1. Tạo Company cho tenant trial
            $company = Company::create([
                'name' => $tenant->name,
                'email' => $tenant->email,
                'phone_number' => $tenant->phone_number,
                'address' => $tenant->address ?? '',
            ]);
            
            // 4.2. Gắn company_id trực tiếp vào tenant
            $tenant->update(['company_id' => $company->id]);
            
            $adminResult = $this->createAdminAccount(
                $tenant->id,
                $request->first_name . ' ' . $request->last_name,
                $request->email,
                $request->password
            );
            
         

            // 6. Import Master Data theo business type ID
            $masterDataResult = $this->importMasterDataForTenant($tenant, $request->business_type_id);

            // 7. Tạo DNS record và SSL (staging - direct IP)
            $dnsResult = null;
            try {
                $dnsResult = $this->setupDnsViaCloudflareAPI($subdomain);
                // Log::info('DNS setup completed', [
                //     'subdomain' => $subdomain,
                //     'result' => $dnsResult
                // ]);
            } catch (\Exception $e) {
                Log::error('DNS setup failed', [
                    'subdomain' => $subdomain,
                    'error' => $e->getMessage()
                ]);
                $dnsResult = [
                    'success' => false,
                    'error' => $e->getMessage(),
                    'message' => 'DNS setup failed but tenant created successfully'
                ];
            }

            DB::commit();

            // 8. Tạo response với thông báo DNS status
            $message = 'Tenant created successfully with complete setup!';
            if ($dnsResult && $dnsResult['success']) {
                $message .= ' DNS and SSL configured successfully!';
            } elseif ($dnsResult && !$dnsResult['success']) {
                $message .= ' (Note: DNS setup failed, manual configuration required)';
            }

            return response()->json([
                'success' => true,
                'message' => $message,
                'debug_info' => [
                    'tenant_id_sent' => $tenant->id,
                    'tenant_id_type' => gettype($tenant->id),
                    'admin_tenant_id_received' => $adminResult['admin']['tenant_id'] ?? 'not set',
                    'admin_tenant_id_type' => gettype($adminResult['admin']['tenant_id'] ?? null),
                    'admin_full_data' => $adminResult['admin']
                ],
                'data' => [
                    'tenant' => [
                        'id' => $tenant->id,
                        'name' => $tenant->name,
                        'business_type_id' => $request->business_type_id,
                        'business_type_name' => $businessType['name'],
                        'business_type_logo' => $businessType['logo'],
                        'domain' => $tenant->domain,
                        'subdomain' => $subdomain,
                        'email' => $tenant->email,
                        'phone' => $tenant->phone_number,
                        'logo' => $tenant->logo,
                        'booking_management_method' => $tenant->booking_management_method,
                        'bookable_staff' => $tenant->bookable_staff,
                        'status' => $tenant->status
                    ],
                    'admin' => [
                        'id' => $adminResult['admin']['id'],
                        'name' => $adminResult['admin']['name'],
                        'email' => $adminResult['admin']['email'],
                        'tenant_id' => $adminResult['admin']['tenant_id'] ?? 'not set',
                        'first_name' => $request->first_name,
                        'last_name' => $request->last_name
                    ],
                    'master_data' => $masterDataResult,
                    'dns_setup' => $dnsResult,
                    'access_info' => [
                        'admin_login_url' => "https://{$fullDomain}/admin/login",
                        'admin_email' => $request->email,
                        'admin_password' => $request->password,
                        'domain' => $fullDomain,
                        'subdomain' => $subdomain,
                        'dns_ready' => $dnsResult['success'] ?? false
                    ]
                ],
                'summary' => [
                    'tenant_created' => true,
                    'admin_created' => $adminResult['success'],
                    'logo_provided' => !is_null($logoUrl),
                    'master_data_imported' => $masterDataResult['success'] ?? false,
                    'dns_configured' => $dnsResult['success'] ?? false,
                    'ssl_enabled' => $dnsResult['success'] ?? false,
                    'total_business_types' => count($masterDataResult['business_types'] ?? []),
                    'total_service_groups' => count($masterDataResult['service_groups'] ?? []),
                    'total_services' => count($masterDataResult['services'] ?? [])
                ]
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Tenant creation failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Tenant creation failed: ' . $e->getMessage(),
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Tạo tenant (PROD) + admin account + DNS/SSL qua hostname/NPM prod
     * POST /api/admin-setup/create-tenant-complete-prod
     */
    public function createTenantCompleteProd(Request $request)
    {
        try {
            $request->validate([
                'business_type_id' => 'required|string',
                'first_name' => 'required|string|max:255',
                'last_name' => 'required|string|max:255',
                'phone' => 'required|string|max:20',
                'booking_management_method' => 'required|string',
                'bookable_staff' => 'required|string|max:255',
                'email' => 'required|email|unique:admins,email',
                'password' => 'required|string|min:6',
                'logo' => 'nullable|string|url|max:500',
                'subdomain' => 'required|string|regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/'
            ]);

            DB::beginTransaction();

            // Business type
            $columns = DB::connection('mysql')->getSchemaBuilder()->getColumnListing('business_types');
            $hasLogoColumn = in_array('logo', $columns);
            $selectFields = ['id', 'business_name as name', 'description'];
            if ($hasLogoColumn) { $selectFields[] = 'logo'; }
            $businessType = DB::connection('mysql')
                ->table('business_types')
                ->select($selectFields)
                ->where('id', $request->business_type_id)
                ->first();
            if (!$businessType) {
                return response()->json([
                    'success' => false,
                    'message' => "Invalid business_type_id: {$request->business_type_id}",
                    'error' => 'Business type not found'
                ], 400);
            }
            $businessType = (array) $businessType;
            if (!$hasLogoColumn) { $businessType['logo'] = null; }

            // Domain
            $subdomain = $request->subdomain;
            $zoneName = config('services.cloudflare.zone_name', 'mykomo.co');
            $fullDomain = $subdomain . '.' . $zoneName;
            $existingTenant = Tenant::where('domain', $fullDomain)->first();
            if ($existingTenant) {
                return response()->json([
                    'success' => false,
                    'message' => "Domain {$fullDomain} already exists",
                    'error' => 'Domain already taken'
                ], 400);
            }

            $logoUrl = $request->logo ?: $businessType['logo'];

            // Create tenant
            $tenant = Tenant::create([
                'name' => $businessType['name'] . ' - ' . $subdomain,
                'domain' => $fullDomain,
                'email' => $request->email,
                'phone_number' => $request->phone,
                'address' => '',
                'status' => 'active',
                'description' => 'Auto-created tenant - ' . $businessType['name'] . ' - ' . $request->booking_management_method . ' booking management',
                'logo' => $logoUrl,
                'booking_management_method' => $request->booking_management_method,
                'bookable_staff' => $request->bookable_staff
            ]);

            $adminResult = $this->createAdminAccount(
                $tenant->id,
                $request->first_name . ' ' . $request->last_name,
                $request->email,
                $request->password
            );

            $masterDataResult = $this->importMasterDataForTenant($tenant, $request->business_type_id);

            // DNS/SSL (prod - hostname/NPM prod)
            $dnsResult = null;
            try {
                $dnsResult = $this->setupDnsViaCloudflareAPIProd($subdomain);
            } catch (\Exception $e) {
                Log::error('DNS setup (prod) failed', [
                    'subdomain' => $subdomain,
                    'error' => $e->getMessage()
                ]);
                $dnsResult = [
                    'success' => false,
                    'error' => $e->getMessage(),
                    'message' => 'DNS setup failed but tenant created successfully'
                ];
            }

            DB::commit();

            $message = 'Tenant created successfully with complete setup!';
            if ($dnsResult && $dnsResult['success']) { $message .= ' DNS and SSL configured successfully!'; }
            elseif ($dnsResult && !$dnsResult['success']) { $message .= ' (Note: DNS setup failed, manual configuration required)'; }

            return response()->json([
                'success' => true,
                'message' => $message,
                'data' => [
                    'tenant' => [
                        'id' => $tenant->id,
                        'name' => $tenant->name,
                        'business_type_id' => $request->business_type_id,
                        'business_type_name' => $businessType['name'],
                        'business_type_logo' => $businessType['logo'],
                        'domain' => $tenant->domain,
                        'subdomain' => $subdomain,
                        'email' => $tenant->email,
                        'phone' => $tenant->phone_number,
                        'logo' => $tenant->logo,
                        'booking_management_method' => $tenant->booking_management_method,
                        'bookable_staff' => $tenant->bookable_staff,
                        'status' => $tenant->status
                    ],
                    'admin' => [
                        'id' => $adminResult['admin']['id'],
                        'name' => $adminResult['admin']['name'],
                        'email' => $adminResult['admin']['email'],
                        'tenant_id' => $adminResult['admin']['tenant_id'] ?? 'not set',
                        'first_name' => $request->first_name,
                        'last_name' => $request->last_name
                    ],
                    'master_data' => $masterDataResult,
                    'dns_setup' => $dnsResult,
                    'access_info' => [
                        'admin_login_url' => "https://{$fullDomain}/admin/login",
                        'admin_email' => $request->email,
                        'admin_password' => $request->password,
                        'domain' => $fullDomain,
                        'subdomain' => $subdomain,
                        'dns_ready' => $dnsResult['success'] ?? false
                    ]
                ]
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Tenant (prod) creation failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Tenant creation failed: ' . $e->getMessage(),
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Tạo brand (tenant) + admin account + master data + subdomain trong 1 lần
     * POST /api/admin-setup/create-brand
     */
    public function createBrandWithEverything(Request $request)
    {
        try {
            $request->validate([
                'brand_name' => 'required|string|max:255',
                'brand_subdomain' => 'required|string|regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/',
                'brand_email' => 'required|email',
                'brand_phone' => 'required|string|max:20',
                'brand_address' => 'required|string',
                'admin_name' => 'required|string|max:255',
                'admin_email' => 'required|email|unique:admins,email',
                'admin_password' => 'required|string|min:6',
                'business_type_id' => 'nullable|integer|min:1|max:10',
                'create_subdomain' => 'boolean',
                'enable_ssl' => 'boolean'
            ]);

            DB::beginTransaction();

            // 1. Tạo full domain từ subdomain
            $zoneName = config('services.cloudflare.zone_name', 'mykomo.co');
            $fullDomain = $request->brand_subdomain . '.' . $zoneName;
            
            // Kiểm tra domain đã tồn tại chưa
            $existingTenant = Tenant::where('domain', $fullDomain)->first();
            if ($existingTenant) {
                return response()->json([
                    'success' => false,
                    'message' => "Domain {$fullDomain} already exists",
                    'error' => 'Domain already taken'
                ], 400);
            }

            // 2. Tạo Brand (Tenant)
            $brand = Tenant::create([
                'name' => $request->brand_name,
                'domain' => $fullDomain,
                'email' => $request->brand_email,
                'phone_number' => $request->brand_phone,
                'address' => $request->brand_address,
                'status' => 'active',
                'description' => 'Auto-created brand with master data'
            ]);

            // 3. Tạo Admin account (sử dụng hàm riêng)
            $adminResult = $this->createAdminAccount(
                $brand->id,
                $request->admin_name,
                $request->admin_email,
                $request->admin_password
            );

            // 4. Import Master Data (sử dụng hàm riêng)
            $businessTypeId = $request->business_type_id;
            $masterDataResult = $this->importMasterDataForTenant($brand, $businessTypeId);

            // 5. Tạo subdomain (sử dụng hàm riêng)
            $subdomainResult = null;
            if ($request->create_subdomain ?? true) {
                try {
                    $subdomainResult = $this->createSubdomainWithProxy(
                        $request->brand_subdomain,
                        $request->enable_ssl ?? true
                    );
                } catch (\Exception $e) {
                    Log::error('Subdomain creation failed', [
                        'brand_id' => $brand->id,
                        'error' => $e->getMessage()
                    ]);
                    $subdomainResult = [
                        'success' => false,
                        'error' => $e->getMessage()
                    ];
                }
            }

            DB::commit();

            // 6. Tạo response tổng hợp
            $message = 'Brand created successfully with admin account and master data!';
            if ($request->create_subdomain ?? true) {
                $message .= ' Subdomain setup completed!';
            }

            return response()->json([
                'success' => true,
                'message' => $message,
                'data' => [
                    'brand' => [
                        'id' => $brand->id,
                        'name' => $brand->name,
                        'domain' => $brand->domain,
                        'email' => $brand->email,
                        'phone' => $brand->phone_number,
                        'address' => $brand->address,
                        'status' => $brand->status
                    ],
                    'admin' => $adminResult['admin'],
                    'master_data' => $masterDataResult,
                    'subdomain' => $subdomainResult,
                    'access_info' => [
                        'admin_login_url' => "https://{$fullDomain}/admin/login",
                        'admin_email' => $adminResult['admin']['email'],
                        'admin_password' => $request->admin_password,
                        'domain' => $fullDomain,
                        'subdomain' => $request->brand_subdomain,
                        'ssl_enabled' => $request->enable_ssl ?? true
                    ]
                ],
                'summary' => [
                    'brand_created' => true,
                    'admin_created' => $adminResult['success'],
                    'master_data_imported' => $masterDataResult['success'] ?? false,
                    'subdomain_created' => $subdomainResult['success'] ?? false,
                    'total_business_types' => count($masterDataResult['business_types'] ?? []),
                    'total_service_groups' => count($masterDataResult['service_groups'] ?? []),
                    'total_services' => count($masterDataResult['services'] ?? [])
                ]
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Brand creation failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Brand creation failed: ' . $e->getMessage(),
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Tạo admin account và tự động setup subdomain (legacy method)
     * POST /api/admin-setup/create
     */
    public function createAdminWithSubdomain(Request $request)
    {
        try {
            $request->validate([
                'admin_name' => 'required|string|max:255',
                'admin_email' => 'required|email|unique:admins,email',
                'admin_password' => 'required|string|min:6',
                'tenant_name' => 'required|string|max:255',
                'tenant_subdomain' => 'required|string|regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/',
                'tenant_email' => 'required|email',
                'tenant_phone' => 'required|string|max:20',
                'tenant_address' => 'required|string',
                'business_type_id' => 'nullable|integer|min:1|max:10',
                'create_subdomain' => 'boolean',
                'enable_ssl' => 'boolean'
            ]);

            DB::beginTransaction();

            // Tạo full domain từ subdomain
            $zoneName = config('services.cloudflare.zone_name', 'mykomo.co');
            $fullDomain = $request->tenant_subdomain . '.' . $zoneName;
            
            // Kiểm tra domain đã tồn tại chưa
            $existingTenant = Tenant::where('domain', $fullDomain)->first();
            if ($existingTenant) {
                return response()->json([
                    'success' => false,
                    'message' => "Domain {$fullDomain} already exists",
                    'error' => 'Domain already taken'
                ], 400);
            }

            // 1. Tạo Tenant trước
            $tenant = Tenant::create([
                'name' => $request->tenant_name,
                'domain' => $fullDomain,
                'email' => $request->tenant_email,
                'phone_number' => $request->tenant_phone,
                'address' => $request->tenant_address,
                'status' => 'active',
                'description' => 'Auto-created tenant for admin setup'
            ]);

            // 2. Tạo Admin account (sử dụng hàm riêng)
            $adminResult = $this->createAdminAccount(
                $tenant->id,
                $request->admin_name,
                $request->admin_email,
                $request->admin_password
            );

            // 3. Import master data (sử dụng hàm riêng)
            $businessTypeId = $request->business_type_id;
            $masterDataResult = $this->importMasterDataForTenant($tenant, $businessTypeId);

            // 4. Tạo subdomain (sử dụng hàm riêng)
            $subdomainResult = null;
            if ($request->create_subdomain ?? true) {
                try {
                    $subdomainResult = $this->createSubdomainWithProxy(
                        $request->tenant_subdomain,
                        $request->enable_ssl ?? true
                    );
                } catch (\Exception $e) {
                    Log::error('Subdomain creation failed', [
                        'tenant_id' => $tenant->id,
                        'error' => $e->getMessage()
                    ]);
                    $subdomainResult = [
                        'success' => false,
                        'error' => $e->getMessage()
                    ];
                }
            }

            DB::commit();

            // Tạo message giống như CloudflareController
            $message = 'Admin account created successfully with automatic subdomain setup!';
            $sslStatus = 'disabled';
            
            if ($request->enable_ssl ?? true) {
                $message .= ' with automatic SSL certificate generation';
                $sslStatus = 'generating';
                
                // Kiểm tra SSL certificate creation
                if (isset($subdomainResult['npm']['ssl_certificate_creation']) && isset($subdomainResult['npm']['ssl_certificate_creation']['success'])) {
                    if ($subdomainResult['npm']['ssl_certificate_creation']['success']) {
                        $sslStatus = 'certificate_created';
                        $message .= ' - SSL certificate created successfully!';
                        
                        // Kiểm tra SSL certificate assignment
                        if (isset($subdomainResult['npm']['ssl_certificate_assignment']) && isset($subdomainResult['npm']['ssl_certificate_assignment']['success'])) {
                            if ($subdomainResult['npm']['ssl_certificate_assignment']['success']) {
                                $sslStatus = 'generated';
                                $message .= ' and assigned to proxy host!';
                            } else {
                                $sslStatus = 'assignment_failed';
                                $message .= ' but failed to assign to proxy host';
                            }
                        }
                    } else {
                        $sslStatus = 'failed';
                        $message .= ' - SSL certificate creation failed, please try manually';
                    }
                }
            }

            return response()->json([
                'success' => true,
                'message' => $message,
                'data' => [
                    'admin' => $adminResult['admin'],
                    'tenant' => [
                        'id' => $tenant->id,
                        'name' => $tenant->name,
                        'domain' => $tenant->domain,
                        'email' => $tenant->email,
                        'status' => $tenant->status
                    ],
                    'subdomain' => $subdomainResult,
                    'master_data' => $masterDataResult,
                    'access_info' => [
                        'admin_login_url' => "https://{$fullDomain}/admin/login",
                        'admin_email' => $adminResult['admin']['email'],
                        'admin_password' => $request->admin_password,
                        'domain' => $fullDomain,
                        'subdomain' => $request->tenant_subdomain,
                        'ssl_enabled' => $request->enable_ssl ?? true
                    ]
                ],
                'subdomain' => $request->tenant_subdomain,
                'full_domain' => $fullDomain,
                'ssl_enabled' => $request->enable_ssl ?? true,
                'ssl_status' => $sslStatus,
                'master_data_imported' => $masterDataResult ? true : false,
                'note' => ($request->enable_ssl ?? true) ? 'SSL certificate generation attempted automatically' : null
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Admin setup failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Admin setup failed: ' . $e->getMessage(),
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Tạo subdomain với SSL cho tenant (bắt chước logic từ CloudflareController)
     */
    private function createSubdomainWithSSL($domain, $enableSSL = true)
    {
        try {
            Log::info('Starting subdomain creation using CloudflareController logic', [
                'domain' => $domain, 
                'ssl' => $enableSSL
            ]);

            // Extract subdomain từ full domain
            $subdomain = str_replace('.mykomo.co', '', $domain);
            $serverIp = config('services.server.ip');
            $serverPort = 10000; // Force port 10000 to fix redirect loop issue

            // Tạo request object giống như CloudflareController
            $request = new \Illuminate\Http\Request();
            $request->merge([
                'subdomain' => $subdomain,
                'target' => $serverIp,
                'forward_hostname' => $serverIp,
                'forward_port' => $serverPort,
                'proxied' => false,
                'ttl' => 'auto',
                'enable_ssl' => $enableSSL,
                'scheme' => 'http'
            ]);

            // Gọi CloudflareController method
            $cloudflareController = new \App\Http\Controllers\Api\Tools\CloudflareController();
            $response = $cloudflareController->createSubdomainWithProxy($request);
            
            // Lấy data từ response
            $responseData = $response->getData(true);
            
            if (!$responseData['success']) {
                throw new \Exception($responseData['error'] ?? 'Failed to create subdomain');
            }

         

            return [
                'success' => true,
                'domain' => $domain,
                'subdomain' => $subdomain,
                'ssl_enabled' => $enableSSL,
                'cloudflare_response' => $responseData,
                'status' => 'completed'
            ];

        } catch (\Exception $e) {
            Log::error('Subdomain creation failed', [
                'domain' => $domain,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    /**
     * Lấy danh sách admin accounts đã tạo
     * GET /api/admin-setup/admins
     */
    public function getAdmins()
    {
        try {
            $admins = Admin::with('tenant')->get();
            
            return response()->json([
                'success' => true,
                'data' => $admins->map(function ($admin) {
                    return [
                        'id' => $admin->id,
                        'name' => $admin->name,
                        'email' => $admin->email,
                        'status' => $admin->status,
                        'tenant' => $admin->tenant ? [
                            'id' => $admin->tenant->id,
                            'name' => $admin->tenant->name,
                            'domain' => $admin->tenant->domain
                        ] : null,
                        'created_at' => $admin->created_at
                    ];
                })
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get admins: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Kiểm tra tài khoản admin tồn tại theo email
     * GET /api/admin-setup/check-admin-by-email?email=
     */
    public function checkAdminByEmail(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email'
            ]);

            $email = $request->query('email');
            
            // Check in admins table
            $exists = Admin::withoutGlobalScope('TenantScoped')
                ->where('email', $email)
                ->exists();

            // Check in employee_profiles table
            $employeeExists = EmployeeProfile::withoutGlobalScope('TenantScoped')
                ->where('email', $email)
                ->exists();

            $admin = null;
            if ($exists) {
                $adminModel = Admin::withoutGlobalScope('TenantScoped')
                    ->where('email', $email)
                    ->first();
                $admin = [
                    'id' => $adminModel->id,
                    'name' => $adminModel->name,
                    'email' => $adminModel->email,
                    'status' => $adminModel->status,
                ];
            }

            return response()->json([
                'success' => true,
                'exists' => $exists || $employeeExists,
                'checks' => [
                    'admin_exists' => $exists,
                    'employee_exists' => $employeeExists
                ],
                'admin' => $admin
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to check admin by email: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Kiểm tra trạng thái subdomain
     * GET /api/admin-setup/check-subdomain/{domain}
     */
    public function checkSubdomainStatus($domain)
    {
        try {
            // Nếu truyền vào chỉ là subdomain, tự ghép thêm zone_name
            $zoneName = config('services.cloudflare.zone_name', 'mykomo.co');
            if (strpos($domain, '.') === false) {
                $domain = $domain . '.' . $zoneName;
            }
            // Kiểm tra DNS record
            $dnsRecord = $this->cloudflareService->findRecordByName($domain);
            
            // Kiểm tra NPM proxy host
            $proxyHosts = $this->npmService->getProxyHosts();
            $proxyHost = null;
            
            if ($proxyHosts['success']) {
                foreach ($proxyHosts['data'] as $host) {
                    if (in_array($domain, $host['domain_names'])) {
                        $proxyHost = $host;
                        break;
                    }
                }
            }
            
            return response()->json([
                'success' => true,
                'domain' => $domain,
                'dns_record' => $dnsRecord,
                'proxy_host' => $proxyHost,
                'status' => [
                    'dns_exists' => !empty($dnsRecord),
                    'proxy_exists' => !empty($proxyHost),
                    'ssl_enabled' => $proxyHost['ssl_enabled'] ?? false
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to check subdomain status: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Kiểm tra subdomain có khả dụng để tạo mới hay không (tenant + DNS + proxy)
     * GET /api/admin-setup/check-subdomain-available/{subdomain}
     */
    public function checkSubdomainAvailable($subdomain)
    {
        try {
            $zoneName = config('services.cloudflare.zone_name', 'mykomo.co');
            $fullDomain = $subdomain . '.' . $zoneName;

            // 1) Kiểm tra trong bảng tenants
            $tenantExists = Tenant::where('domain', $fullDomain)->exists();

            // 2) Kiểm tra DNS record trên Cloudflare
            $dnsRecord = $this->cloudflareService->findRecordByName($fullDomain);
            $dnsExists = !empty($dnsRecord);

            // 3) Kiểm tra Nginx Proxy Manager host
            $proxyExists = false;
            $proxyHost = null;
            $proxyHosts = $this->npmService->getProxyHosts();
            if ($proxyHosts['success']) {
                foreach ($proxyHosts['data'] as $host) {
                    if (in_array($fullDomain, $host['domain_names'])) {
                        $proxyHost = $host;
                        $proxyExists = true;
                        break;
                    }
                }
            }

            $available = !$tenantExists && !$dnsExists && !$proxyExists;

            return response()->json([
                'success' => true,
                'subdomain' => $subdomain,
                'domain' => $fullDomain,
                'available' => $available,
                'checks' => [
                    'tenant_exists' => $tenantExists,
                    'dns_exists' => $dnsExists,
                    'proxy_exists' => $proxyExists,
                    'ssl_enabled' => $proxyHost['ssl_enabled'] ?? false
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to check subdomain availability: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Import master data cho tenant
     * POST /api/admin-setup/import-master-data/{tenantId}
     */
    public function importMasterData($tenantId)
    {
        try {
            $tenant = Tenant::findOrFail($tenantId);
            
            $result = $this->masterDataImportService->importMasterDataForTenant($tenant);
            
            return response()->json([
                'success' => true,
                'message' => 'Master data imported successfully',
                'data' => $result
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to import master data: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Kiểm tra master data của tenant
     * GET /api/admin-setup/check-master-data/{tenantId}
     */
    public function checkMasterData($tenantId)
    {
        try {
            $tenant = Tenant::findOrFail($tenantId);
            
            $hasMasterData = $this->masterDataImportService->hasMasterData($tenant);
            
            // Đếm số lượng records
            // Business types là system master data - dùng mysql connection
            $businessTypeCount = DB::connection('mysql')->table('business_types')->count();
            $serviceGroupCount = DB::connection('booking_db')->table('service_groups')->where('tenant_id', $tenantId)->count();
            $serviceCount = DB::connection('booking_db')->table('services')->where('tenant_id', $tenantId)->count();
            
            return response()->json([
                'success' => true,
                'tenant_id' => $tenantId,
                'has_master_data' => $hasMasterData,
                'counts' => [
                    'business_types' => $businessTypeCount,
                    'service_groups' => $serviceGroupCount,
                    'services' => $serviceCount
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to check master data: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Xóa master data của tenant
     * DELETE /api/admin-setup/delete-master-data/{tenantId}
     */
    public function deleteMasterData($tenantId)
    {
        try {
            $tenant = Tenant::findOrFail($tenantId);
            
            $result = $this->masterDataImportService->deleteMasterDataForTenant($tenant);
            
            return response()->json([
                'success' => $result['success'],
                'message' => $result['success'] ? 'Master data deleted successfully' : 'Failed to delete master data',
                'data' => $result
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete master data: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Debug subdomain redirect issue
     * GET /api/admin-setup/debug-subdomain/{domain}
     */
    public function debugSubdomain($domain)
    {
        try {
            // Kiểm tra DNS
            $dnsRecord = $this->cloudflareService->findRecordByName($domain);
            
            // Kiểm tra NPM proxy host
            $proxyHosts = $this->npmService->getProxyHosts();
            $proxyHost = null;
            
            if ($proxyHosts['success']) {
                foreach ($proxyHosts['data'] as $host) {
                    if (in_array($domain, $host['domain_names'])) {
                        $proxyHost = $host;
                        break;
                    }
                }
            }
            
            return response()->json([
                'success' => true,
                'domain' => $domain,
                'dns_record' => $dnsRecord,
                'proxy_host' => $proxyHost,
                'status' => [
                    'dns_exists' => !empty($dnsRecord),
                    'proxy_exists' => !empty($proxyHost),
                    'ssl_enabled' => $proxyHost['ssl_forced'] ?? false,
                    'forward_host' => $proxyHost['forward_host'] ?? null,
                    'forward_port' => $proxyHost['forward_port'] ?? null
                ],
                'recommendations' => [
                    'check_nginx_config' => 'Kiểm tra cấu hình Nginx trong NPM',
                    'check_ssl_certificate' => 'Kiểm tra SSL certificate có hợp lệ không',
                    'check_application_routing' => 'Kiểm tra routing trong application',
                    'check_firewall' => 'Kiểm tra firewall và port forwarding'
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Debug failed: ' . $e->getMessage(),
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Setup DNS cho subdomain đã tạo
     * POST /api/admin-setup/setup-dns/{tenantId}
     */
    public function setupDnsForTenant($tenantId)
    {
        try {
            $tenant = Tenant::findOrFail($tenantId);
            
            // Extract subdomain từ domain
            $zoneName = config('services.cloudflare.zone_name', 'mykomo.co');
            $subdomain = str_replace('.' . $zoneName, '', $tenant->domain);
            
            // Log::info('Setting up DNS for existing tenant', [
            //     'tenant_id' => $tenantId,
            //     'domain' => $tenant->domain,
            //     'subdomain' => $subdomain
            // ]);
            
            // Tạo DNS record và SSL
            $dnsResult = $this->setupDnsViaCloudflareAPI($subdomain);
            
            if ($dnsResult['success']) {
                return response()->json([
                    'success' => true,
                    'message' => 'DNS and SSL configured successfully!',
                    'data' => [
                        'tenant_id' => $tenantId,
                        'domain' => $tenant->domain,
                        'subdomain' => $subdomain,
                        'dns_setup' => $dnsResult,
                        'access_info' => [
                            'admin_login_url' => "https://{$tenant->domain}/admin/login",
                            'domain' => $tenant->domain,
                            'dns_ready' => true
                        ]
                    ]
                ]);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'DNS setup failed: ' . ($dnsResult['error'] ?? 'Unknown error'),
                    'data' => [
                        'tenant_id' => $tenantId,
                        'domain' => $tenant->domain,
                        'dns_setup' => $dnsResult
                    ]
                ], 500);
            }
            
        } catch (\Exception $e) {
            Log::error('DNS setup failed for tenant', [
                'tenant_id' => $tenantId,
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'DNS setup failed: ' . $e->getMessage(),
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy danh sách business types
     * GET /api/admin-setup/business-types
     */
    public function getBusinessTypes()
    {
        try {
            // Load từ database thay vì JSON file để lấy field logo mới thêm
            // Business types là system master data - dùng mysql connection
            // Kiểm tra column logo có tồn tại không
            $columns = DB::connection('mysql')->getSchemaBuilder()->getColumnListing('business_types');
            $hasLogoColumn = in_array('logo', $columns);
            
            $selectFields = ['id', 'business_name as name', 'description'];
            if ($hasLogoColumn) {
                $selectFields[] = 'logo';
            }
            
            $businessTypes = DB::connection('mysql')
                ->table('business_types')
                ->select($selectFields)
                ->orderBy('business_name')
                ->get()
                ->toArray();
                
            // Thêm logo = null nếu column không tồn tại
            if (!$hasLogoColumn) {
                foreach ($businessTypes as &$type) {
                    $type = (array) $type;
                    $type['logo'] = null;
                }
            }
            
            return response()->json([
                'success' => true,
                'data' => $businessTypes,
                'message' => 'Business types loaded successfully from database'
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to load business types from database', [
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to load business types: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Debug master data loading
     */
    public function debugMasterData()
    {
        try {
      
            
            // Test MasterDataHelper
            $businessTypes = \App\Helpers\MasterDataHelper::getBusinessTypes();
         
            
            $serviceGroups = \App\Helpers\MasterDataHelper::getServiceGroups();
            Log::info('DebugMasterData: Service groups loaded', ['count' => count($serviceGroups)]);
            
            $services = \App\Helpers\MasterDataHelper::getServices();
            Log::info('DebugMasterData: Services loaded', ['count' => count($services)]);
            
            return response()->json([
                'success' => true,
                'data' => [
                    'business_types_count' => count($businessTypes),
                    'service_groups_count' => count($serviceGroups),
                    'services_count' => count($services),
                    'sample_business_type' => $businessTypes[0] ?? null,
                    'sample_service_group' => $serviceGroups[0] ?? null,
                    'sample_service' => $services[0] ?? null,
                    'all_business_types' => $businessTypes,
                    'all_service_groups' => $serviceGroups,
                    'all_services' => $services
                ]
            ]);
            
        } catch (\Exception $e) {
            Log::error('DebugMasterData: Error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    }

    /**
     * Test master data loading
     */
    public function testMasterData()
    {
        try {
            Log::info('TestMasterData: Starting test');
            
            // Test file path
            $filePath = database_path('seeders/master_data/services_master_data.json');
          
            
            if (!file_exists($filePath)) {
                return response()->json([
                    'success' => false,
                    'error' => 'File not found',
                    'path' => $filePath
                ]);
            }
            
            // Test file content
            $content = file_get_contents($filePath);
            $contentLength = strlen($content);
           
            
            // Test JSON decode
            $data = json_decode($content, true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                return response()->json([
                    'success' => false,
                    'error' => 'JSON decode error: ' . json_last_error_msg(),
                    'content_preview' => substr($content, 0, 500)
                ]);
            }
            
        
            
            // Reset cache and test MasterDataHelper methods
            \App\Helpers\MasterDataHelper::resetCache();
            $businessTypes = \App\Helpers\MasterDataHelper::getBusinessTypes();
            $serviceGroups = \App\Helpers\MasterDataHelper::getServiceGroups();
            $services = \App\Helpers\MasterDataHelper::getServices();
            
          
            
            return response()->json([
                'success' => true,
                'file_info' => [
                    'path' => $filePath,
                    'exists' => true,
                    'size' => $contentLength,
                    'json_valid' => true
                ],
                'raw_data' => [
                    'business_types_count' => count($data['business_types'] ?? []),
                    'first_business_type' => $data['business_types'][0] ?? null
                ],
                'helper_results' => [
                    'business_types_count' => count($businessTypes),
                    'service_groups_count' => count($serviceGroups),
                    'services_count' => count($services),
                    'sample_business_type' => $businessTypes[0] ?? null,
                    'sample_service_group' => $serviceGroups[0] ?? null,
                    'sample_service' => $services[0] ?? null
                ]
            ]);
            
        } catch (\Exception $e) {
            Log::error('TestMasterData: Error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    }

    /**
     * Fix proxy host port cho domain hiện có
     */
    public function fixProxyHostPort($domain)
    {
        try {
            Log::info('Fixing proxy host port for domain', [
                'domain' => $domain
            ]);
            
            // Gọi CloudflareController để fix port
            $controller = new \App\Http\Controllers\Api\Tools\CloudflareController();
            $request = new \Illuminate\Http\Request();
            
            $response = $controller->enableSslForDomain($request, $domain);
            $responseData = json_decode($response->getContent(), true);
            
            return response()->json([
                'success' => $responseData['success'] ?? false,
                'message' => $responseData['success'] 
                    ? "Proxy host port fixed successfully for {$domain}"
                    : "Failed to fix proxy host port for {$domain}",
                'data' => $responseData
            ], $responseData['success'] ? 200 : 500);
            
        } catch (\Exception $e) {
            Log::error('Failed to fix proxy host port', [
                'domain' => $domain,
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'error' => 'Failed to fix proxy host port: ' . $e->getMessage()
            ], 500);
        }
    }

}