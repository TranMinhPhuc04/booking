<?php

namespace App\Http\Controllers\Api\Tools;

use App\Http\Controllers\Controller;
use App\Services\CloudflareDnsService;
use App\Services\NginxProxyManagerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CloudflareController extends Controller
{
    /**
     * Tạo subdomain tự động
     * POST /api/tools/cloudflare/subdomain
     */
    public function createSubdomain(Request $request): JsonResponse
    {
        $request->validate([
            'subdomain' => ['required', 'string', 'regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/'],
            'target' => ['required', 'string'],
            'proxied' => ['sometimes', 'boolean'],
            'ttl' => ['sometimes', 'string'],
        ]);

        $subdomain = $request->string('subdomain');
        $target = $request->string('target');
        $proxied = $request->boolean('proxied', (bool) config('services.cloudflare.proxied', true));
        
        // Handle TTL: "auto" = 1, otherwise parse as integer
        $ttlInput = $request->input('ttl', config('services.cloudflare.default_ttl', 300));
        $ttl = ($ttlInput === 'auto' || $ttlInput === 'Auto') ? 1 : (int) $ttlInput;

        try {
            // Log request details
            \Log::info('Cloudflare subdomain creation request', [
                'subdomain' => $subdomain,
                'target' => $target,
                'proxied' => $proxied,
                'ttl' => $ttl,
                'is_ip' => filter_var($target, FILTER_VALIDATE_IP) !== false
            ]);

            $dns = new CloudflareDnsService();
            
            // Auto-detect IP vs hostname
            if (filter_var($target, FILTER_VALIDATE_IP)) {
                // Target is IP - create A record
                \Log::info('Creating A record for IP target');
                $result = $dns->createSubdomainA($subdomain, $target, $proxied, $ttl);
                $recordType = 'A';
            } else {
                // Target is hostname - create CNAME record
                \Log::info('Creating CNAME record for hostname target');
                $result = $dns->createSubdomain($subdomain, $target, $proxied, $ttl);
                $recordType = 'CNAME';
            }
            
            // Log result details
            \Log::info('Cloudflare API result', [
                'success' => $result['success'] ?? false,
                'result' => $result,
                'record_type' => $recordType
            ]);
            
            if ($result['success']) {
                return response()->json([
                    'success' => true,
                    'message' => "Subdomain {$recordType} record created successfully",
                    'data' => $result['result'],
                    'subdomain' => $subdomain,
                    'full_domain' => $result['result']['name'] ?? null,
                    'record_type' => $recordType,
                ], 201);
            } else {
                \Log::error('Cloudflare API failed', [
                    'error' => $result['error'] ?? 'Unknown error',
                    'result' => $result
                ]);
                return response()->json([
                    'success' => false,
                    'error' => $result['error'] ?? 'Failed to create subdomain',
                    'details' => $result
                ], 400);
            }
        } catch (\Throwable $e) {
            \Log::error('Cloudflare subdomain creation exception', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo CNAME record
     * POST /api/tools/cloudflare/cname
     */
    public function addCname(Request $request): JsonResponse
    {
        $request->validate([
            'name' => ['required', 'string'],
            'target' => ['required', 'string'],
            'proxied' => ['sometimes', 'boolean'],
            'ttl' => ['sometimes', 'string'],
        ]);

        $name = $request->string('name');
        $target = $request->string('target');
        $proxied = $request->boolean('proxied', (bool) config('services.cloudflare.proxied', true));
        
        // Handle TTL: "auto" = 1, otherwise parse as integer
        $ttlInput = $request->input('ttl', config('services.cloudflare.default_ttl', 300));
        $ttl = ($ttlInput === 'auto' || $ttlInput === 'Auto') ? 1 : (int) $ttlInput;

        try {
            $dns = new CloudflareDnsService();
            $result = $dns->ensureCname($name, $target, $proxied, $ttl);
            
            if ($result['success']) {
                return response()->json([
                    'success' => true,
                    'message' => 'CNAME record created/updated successfully',
                    'data' => $result['result'],
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'error' => $result['error'] ?? 'Failed to create CNAME record',
                ], 400);
            }
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo A record
     * POST /api/tools/cloudflare/a-record
     */
    public function addARecord(Request $request): JsonResponse
    {
        $request->validate([
            'name' => ['required', 'string'],
            'ip' => ['required', 'ip'],
            'proxied' => ['sometimes', 'boolean'],
            'ttl' => ['sometimes', 'string'],
        ]);

        $name = $request->string('name');
        $ip = $request->string('ip');
        $proxied = $request->boolean('proxied', (bool) config('services.cloudflare.proxied', true));
        
        // Handle TTL: "auto" = 1, otherwise parse as integer
        $ttlInput = $request->input('ttl', config('services.cloudflare.default_ttl', 300));
        $ttl = ($ttlInput === 'auto' || $ttlInput === 'Auto') ? 1 : (int) $ttlInput;

        try {
            $dns = new CloudflareDnsService();
            $result = $dns->createA($name, $ip, $proxied, $ttl);
            
            if ($result['success']) {
                return response()->json([
                    'success' => true,
                    'message' => 'A record created/updated successfully',
                    'data' => $result['result'],
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'error' => $result['error'] ?? 'Failed to create A record',
                ], 400);
            }
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Xóa DNS record
     * DELETE /api/tools/cloudflare/record/{name}
     */
    public function deleteRecord(string $name): JsonResponse
    {
        try {
            $dns = new CloudflareDnsService();
            $result = $dns->deleteRecordByName($name);
            
            if ($result['success']) {
                return response()->json([
                    'success' => true,
                    'message' => 'DNS record deleted successfully',
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'error' => $result['error'] ?? 'Failed to delete DNS record',
                ], 400);
            }
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy thông tin DNS record
     * GET /api/tools/cloudflare/record/{name}
     */
    public function getRecord(string $name): JsonResponse
    {
        try {
            $dns = new CloudflareDnsService();
            $record = $dns->findRecordByName($name);
            
            if ($record) {
                return response()->json([
                    'success' => true,
                    'data' => $record,
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'error' => 'DNS record not found',
                ], 404);
            }
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy danh sách DNS records
     * GET /api/tools/cloudflare/records
     */
    public function listRecords(Request $request): JsonResponse
    {
        $request->validate([
            'type' => ['sometimes', 'string', 'in:A,AAAA,CNAME,MX,TXT,NS,SOA,SRV,PTR'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $type = $request->input('type');
        $page = (int) $request->input('page', 1);
        $perPage = (int) $request->input('per_page', 50);

        try {
            $dns = new CloudflareDnsService();
            $result = $dns->listRecords($type, $page, $perPage);
            
            return response()->json($result, 200);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy thông tin zone
     * GET /api/tools/cloudflare/zone
     */
    public function getZoneInfo(): JsonResponse
    {
        try {
            $dns = new CloudflareDnsService();
            $zoneInfo = $dns->getZoneInfo();
            
            if ($zoneInfo) {
                return response()->json([
                    'success' => true,
                    'data' => $zoneInfo,
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'error' => 'Unable to get zone information',
                ], 400);
            }
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Kiểm tra cấu hình Cloudflare
     * GET /api/tools/cloudflare/config
     */
    public function checkConfig(): JsonResponse
    {
        try {
            $apiToken = config('services.cloudflare.api_token');
            $zoneId = config('services.cloudflare.zone_id');
            
            $config = [
                'api_token_set' => !empty($apiToken),
                'zone_id_set' => !empty($zoneId),
                'api_token_length' => strlen($apiToken ?? ''),
                'zone_id_length' => strlen($zoneId ?? ''),
                'default_ttl' => config('services.cloudflare.default_ttl', 300),
                'proxied' => config('services.cloudflare.proxied', true),
            ];
            
            // Test API connection
            if (!empty($apiToken) && !empty($zoneId)) {
                try {
                    $dns = new CloudflareDnsService();
                    $zoneInfo = $dns->getZoneInfo();
                    $config['api_connection'] = $zoneInfo ? 'success' : 'failed';
                    $config['zone_name'] = $zoneInfo['name'] ?? null;
                } catch (\Throwable $e) {
                    $config['api_connection'] = 'error';
                    $config['api_error'] = $e->getMessage();
                }
            } else {
                $config['api_connection'] = 'not_configured';
            }
            
            return response()->json([
                'success' => true,
                'config' => $config,
            ], 200);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo subdomain + NPM proxy host với SSL
     * POST /api/tools/cloudflare/subdomain-with-proxy
     */
    public function createSubdomainWithProxy(Request $request): JsonResponse
    {
        $request->validate([
            'subdomain' => ['required', 'string', 'regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/'],
            'target' => ['required', 'string'],
            'forward_hostname' => ['required', 'string'],
            'forward_port' => ['required', 'integer', 'min:1', 'max:65535'],
            'proxied' => ['sometimes', 'boolean'],
            'ttl' => ['sometimes', 'string'],
            'enable_ssl' => ['sometimes', 'boolean'],
            'scheme' => ['sometimes', 'string', 'in:http,https'],
        ]);

        $subdomain = $request->string('subdomain');
        $target = $request->string('target');
        $forwardHostname = $request->string('forward_hostname');
        $forwardPort = (int) $request->input('forward_port');
        $proxied = $request->boolean('proxied', (bool) config('services.cloudflare.proxied', true));
        $enableSsl = $request->boolean('enable_ssl', true);
        $scheme = $request->string('scheme', 'http');
        
        // Handle TTL
        $ttlInput = $request->input('ttl', config('services.cloudflare.default_ttl', 300));
        $ttl = ($ttlInput === 'auto' || $ttlInput === 'Auto') ? 1 : (int) $ttlInput;

        try {
            // 1. Tạo DNS record trên Cloudflare
            $dns = new CloudflareDnsService();
            $dnsResult = null;
            
            if (filter_var($target, FILTER_VALIDATE_IP)) {
                $dnsResult = $dns->createSubdomainA($subdomain, $target, $proxied, $ttl);
                $recordType = 'A';
            } else {
                $dnsResult = $dns->createSubdomain($subdomain, $target, $proxied, $ttl);
                $recordType = 'CNAME';
            }

            if (!$dnsResult['success']) {
                $errorMessage = 'Unknown error';
                if (isset($dnsResult['error'])) {
                    $errorMessage = is_array($dnsResult['error']) ? json_encode($dnsResult['error']) : $dnsResult['error'];
                }
                
                return response()->json([
                    'success' => false,
                    'error' => 'Failed to create DNS record: ' . $errorMessage,
                    'dns_result' => $dnsResult,
                ], 400);
            }

            // 2. Tạo Proxy Host trong NPM
            $npm = new NginxProxyManagerService();
            $serverIp = config('services.server.ip');
            $npmConfig = [
                'domain' => $subdomain . '.' . config('services.cloudflare.zone_name', 'mykomo.co'),
                'forward_hostname' => $serverIp, // Dùng IP từ config
                'forward_port' => $forwardPort,
                'scheme' => (string) $scheme, // Convert Stringable to string
                'enable_ssl' => $enableSsl,
                'block_exploits' => true,
                'websockets_support' => false,
                'hsts_enabled' => true,
            ];

            \Log::info('NPM config', $npmConfig);
            $npmResult = $npm->createProxyHost($npmConfig);
            \Log::info('NPM result', $npmResult);

            // 3. Nếu enable SSL, tạo SSL certificate trước, rồi assign cho proxy host
            if ($enableSsl && isset($npmResult['success']) && $npmResult['success']) {
                $fullDomain = $subdomain . '.' . config('services.cloudflare.zone_name', 'mykomo.co');
                
                // Chờ 3 giây để NPM tạo proxy host xong
                sleep(3);
                
                // Kiểm tra SSL certificate đã có trước
                \Log::info("Checking existing SSL certificate for domain", [
                    'domain' => $fullDomain
                ]);
                
                $existingCert = $npm->getExistingSslCertificate($fullDomain);
                $certificateId = null;
                $sslCertResult = null;
                
                if ($existingCert) {
                    // Sử dụng certificate đã có
                    $certificateId = $existingCert['id'];
                    $sslCertResult = ['success' => true, 'id' => $certificateId, 'existing' => true];
                    \Log::info('Using existing SSL certificate', [
                        'certificate_id' => $certificateId,
                        'expires_on' => $existingCert['expires_on'] ?? 'unknown'
                    ]);
                } else {
                    // Tạo SSL certificate mới
                    \Log::info("Creating new SSL certificate for domain", [
                        'domain' => $fullDomain
                    ]);
                    
                    $sslCertResult = $npm->createSslCertificate($fullDomain);
                    \Log::info('SSL certificate creation result', $sslCertResult);
                    
                    if (isset($sslCertResult['success']) && $sslCertResult['success'] && isset($sslCertResult['id'])) {
                        $certificateId = $sslCertResult['id'];
                    }
                }
                
                // Nếu có certificate ID, assign cho proxy host
                if ($certificateId) {
                    
                    \Log::info("Assigning SSL certificate to proxy host", [
                        'proxy_id' => $npmResult['id'],
                        'certificate_id' => $certificateId
                    ]);
                    
                    // Update proxy host với SSL certificate
                    $sslResult = $npm->updateProxyHost($npmResult['id'], [
                        'domain' => $fullDomain,
                        'forward_hostname' => config('services.server.ip'),
                        'forward_port' => $forwardPort,
                        'scheme' => 'http',
                        'enable_ssl' => true, // Quan trọng: phải có enable_ssl = true
                        'certificate_id' => $certificateId, // Dùng certificate ID thực tế
                        'ssl_forced' => true,
                        'http2_support' => true,
                        'hsts_enabled' => true,
                        'hsts_subdomains' => false,
                    ]);
                    
                    \Log::info('SSL certificate assignment result', $sslResult);
                } else {
                    // Fallback: thử force SSL generation như cũ
                    \Log::warning('SSL certificate creation failed, trying fallback method', [
                        'error' => $sslCertResult['error'] ?? 'Unknown error'
                    ]);
                    
                    $sslResult = $npm->forceSslCertificate($npmResult['id'], $fullDomain);
                }
                
                // Thêm SSL result vào response
                $npmResult['ssl_certificate_creation'] = $sslCertResult;
                $npmResult['ssl_certificate_assignment'] = $sslResult;
            }
            

            if (!isset($npmResult['success']) || !$npmResult['success']) {
                $errorMessage = 'Unknown error';
                if (isset($npmResult['error'])) {
                    $errorMessage = is_array($npmResult['error']) ? json_encode($npmResult['error']) : $npmResult['error'];
                }
                
                return response()->json([
                    'success' => false,
                    'error' => 'Failed to create NPM proxy host: ' . $errorMessage,
                    'dns_created' => true,
                    'npm_result' => $npmResult,
                ], 400);
            }

            $message = 'Subdomain and proxy host created successfully';
            $sslStatus = 'disabled';
            
            if ($enableSsl) {
                $message .= ' with automatic SSL certificate generation';
                $sslStatus = 'generating';
                
                // Kiểm tra SSL certificate creation
                if (isset($npmResult['ssl_certificate_creation']) && isset($npmResult['ssl_certificate_creation']['success'])) {
                    if ($npmResult['ssl_certificate_creation']['success']) {
                        $sslStatus = 'certificate_created';
                        $message .= ' - SSL certificate created successfully!';
                        
                        // Kiểm tra SSL certificate assignment
                        if (isset($npmResult['ssl_certificate_assignment']) && isset($npmResult['ssl_certificate_assignment']['success'])) {
                            if ($npmResult['ssl_certificate_assignment']['success']) {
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
                    'dns' => $dnsResult,
                    'npm' => $npmResult,
                ],
                'subdomain' => $subdomain,
                'full_domain' => $subdomain . '.' . config('services.cloudflare.zone_name', 'mykomo.co'),
                'record_type' => $recordType,
                'ssl_enabled' => $enableSsl,
                'ssl_status' => $sslStatus,
                'note' => $enableSsl ? 'SSL certificate generation attempted automatically' : null,
            ], 201);

        } catch (\Throwable $e) {
            \Log::error('Create subdomain with proxy error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Bản V2: Tạo subdomain + NPM proxy host với SSL (logic mới, giữ nguyên hàm cũ)
     * POST /api/tools/cloudflare/subdomain-with-proxy-v2
     */
    public function createSubdomainWithProxyV2(Request $request): JsonResponse
    {
        $request->validate([
            'subdomain' => ['required', 'string', 'regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/'],
            'target' => ['required', 'string'],
            'forward_hostname' => ['required', 'string'],
            'forward_port' => ['required', 'integer', 'min:1', 'max:65535'],
            'proxied' => ['sometimes', 'boolean'],
            'ttl' => ['sometimes', 'string'],
            'enable_ssl' => ['sometimes', 'boolean'],
            'scheme' => ['sometimes', 'string', 'in:http,https'],
        ]);

        $subdomain = $request->string('subdomain');
        $target = $request->string('target');
        $forwardHostname = $request->string('forward_hostname');
        $forwardPort = (int) $request->input('forward_port');
        $proxied = $request->boolean('proxied', (bool) config('services.cloudflare.proxied', true));
        $enableSsl = $request->boolean('enable_ssl', true);
        $scheme = $request->string('scheme', 'http');
        
        // Handle TTL
        $ttlInput = $request->input('ttl', config('services.cloudflare.default_ttl', 300));
        $ttl = ($ttlInput === 'auto' || $ttlInput === 'Auto') ? 1 : (int) $ttlInput;

        try {
            // 1. Tạo DNS record trên Cloudflare
            $dns = new \App\Services\CloudflareDnsService();
            $dnsResult = null;
            
            if (filter_var($target, FILTER_VALIDATE_IP)) {
                $dnsResult = $dns->createSubdomainA($subdomain, $target, $proxied, $ttl);
                $recordType = 'A';
            } else {
                $dnsResult = $dns->createSubdomain($subdomain, $target, $proxied, $ttl);
                $recordType = 'CNAME';
            }

            if (!$dnsResult['success']) {
                $errorMessage = 'Unknown error';
                if (isset($dnsResult['error'])) {
                    $errorMessage = is_array($dnsResult['error']) ? json_encode($dnsResult['error']) : $dnsResult['error'];
                }
                
                return response()->json([
                    'success' => false,
                    'error' => 'Failed to create DNS record: ' . $errorMessage,
                    'dns_result' => $dnsResult,
                ], 400);
            }

            // 2. Tạo Proxy Host trong NPM
            // Chọn profile NPM theo forward_hostname: nếu trỏ hostname nội bộ (eds) thì dùng cấu hình PROD
            $npmProfile = ((string) $forwardHostname) === (string) config('services.server.hostname', 'eds') ? 'prod' : null;
            $npm = new \App\Services\NginxProxyManagerService($npmProfile);
            // Create proxy host WITHOUT forcing SSL first to allow HTTP-01 challenge
            $npmConfig = [
                'domain' => $subdomain . '.' . config('services.cloudflare.zone_name', 'mykomo.co'),
                'forward_hostname' => (string) $forwardHostname,
                'forward_port' => $forwardPort,
                'scheme' => (string) $scheme, // Convert Stringable to string
                'enable_ssl' => false,
                'block_exploits' => true,
                'websockets_support' => false,
                'hsts_enabled' => true,
            ];

            \Log::info('NPM config V2', $npmConfig);
            $npmResult = $npm->createProxyHost($npmConfig);
            \Log::info('NPM result V2', $npmResult);

            // 3. Nếu enable SSL, tạo SSL certificate trước, rồi assign cho proxy host
            if ($enableSsl && isset($npmResult['success']) && $npmResult['success']) {
                $fullDomain = $subdomain . '.' . config('services.cloudflare.zone_name', 'mykomo.co');
                
                // Chờ 3 giây để NPM tạo proxy host xong
                sleep(3);
                
                // Kiểm tra SSL certificate đã có trước
                \Log::info("Checking existing SSL certificate for domain (V2)", [
                    'domain' => $fullDomain
                ]);
                
                $existingCert = $npm->getExistingSslCertificate($fullDomain);
                $certificateId = null;
                $sslCertResult = null;
                
                if ($existingCert) {
                    // Sử dụng certificate đã có
                    $certificateId = $existingCert['id'];
                    $sslCertResult = ['success' => true, 'id' => $certificateId, 'existing' => true];
                } else {
                    // Tạo SSL certificate mới
                    $sslCertResult = $npm->createSslCertificate($fullDomain);
                    if (isset($sslCertResult['success']) && $sslCertResult['success'] && isset($sslCertResult['id'])) {
                        $certificateId = $sslCertResult['id'];
                    }
                }
                
                // Nếu có certificate ID, assign cho proxy host
                if ($certificateId) {
                    $sslResult = $npm->updateProxyHost($npmResult['id'], [
                        'domain' => $fullDomain,
                        'forward_hostname' => (string) $forwardHostname,
                        'forward_port' => $forwardPort,
                        'scheme' => 'http',
                        'enable_ssl' => true, // Quan trọng: phải có enable_ssl = true
                        'certificate_id' => $certificateId, // Dùng certificate ID thực tế
                        'ssl_forced' => true,
                        'http2_support' => true,
                        'hsts_enabled' => true,
                        'hsts_subdomains' => false,
                    ]);
                } else {
                    // Fallback: thử force SSL generation như cũ
                    $sslResult = $npm->forceSslCertificate($npmResult['id'], $fullDomain);
                }
                
                // Thêm SSL result vào response
                $npmResult['ssl_certificate_creation'] = $sslCertResult;
                $npmResult['ssl_certificate_assignment'] = $sslResult ?? null;
            }
            

            if (!isset($npmResult['success']) || !$npmResult['success']) {
                $errorMessage = 'Unknown error';
                if (isset($npmResult['error'])) {
                    $errorMessage = is_array($npmResult['error']) ? json_encode($npmResult['error']) : $npmResult['error'];
                }
                
                return response()->json([
                    'success' => false,
                    'error' => 'Failed to create NPM proxy host: ' . $errorMessage,
                    'dns_created' => true,
                    'npm_result' => $npmResult,
                ], 400);
            }

            $message = 'Subdomain and proxy host created successfully (V2)';
            $sslStatus = 'disabled';
            
            if ($enableSsl) {
                $message .= ' with automatic SSL certificate generation';
                $sslStatus = 'generating';
                
                // Kiểm tra SSL certificate creation
                if (isset($npmResult['ssl_certificate_creation']) && isset($npmResult['ssl_certificate_creation']['success'])) {
                    if ($npmResult['ssl_certificate_creation']['success']) {
                        $sslStatus = 'certificate_created';
                        
                        // Kiểm tra SSL certificate assignment
                        if (isset($npmResult['ssl_certificate_assignment']) && isset($npmResult['ssl_certificate_assignment']['success'])) {
                            if ($npmResult['ssl_certificate_assignment']['success']) {
                                $sslStatus = 'generated';
                            } else {
                                $sslStatus = 'assignment_failed';
                            }
                        }
                    } else {
                        $sslStatus = 'failed';
                    }
                }
            }

            return response()->json([
                'success' => true,
                'message' => $message,
                'data' => [
                    'dns' => $dnsResult,
                    'npm' => $npmResult,
                ],
                'subdomain' => $subdomain,
                'full_domain' => $subdomain . '.' . config('services.cloudflare.zone_name', 'mykomo.co'),
                'record_type' => $recordType,
                'ssl_enabled' => $enableSsl,
                'ssl_status' => $sslStatus,
                'note' => $enableSsl ? 'SSL certificate generation attempted automatically' : null,
            ], 201);

        } catch (\Throwable $e) {
            \Log::error('Create subdomain with proxy V2 error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Setup Wildcard DNS (*.mykomo.co) như WordPress Multisite
     * POST /api/tools/cloudflare/setup-wildcard
     */
    public function setupWildcardDns(Request $request): JsonResponse
    {
        try {
            $dns = new CloudflareDnsService();
            
            // Tạo wildcard A record
            $wildcardResult = $dns->createA('*.mykomo.co', config('services.server.ip'), true, 1);
            
            if (!$wildcardResult['success']) {
                return response()->json([
                    'success' => false,
                    'error' => 'Failed to create wildcard DNS: ' . ($wildcardResult['error'] ?? 'Unknown error'),
                ], 400);
            }
            
            return response()->json([
                'success' => true,
                'message' => 'Wildcard DNS (*.mykomo.co) setup successfully!',
                'wildcard_domain' => '*.mykomo.co',
                'target_ip' => config('services.server.ip'),
                'dns_result' => $wildcardResult,
                'note' => 'Now all subdomains will work automatically!'
            ], 201);
            
        } catch (\Throwable $e) {
            \Log::error('Setup wildcard DNS error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo subdomain đơn giản (chỉ DNS, không cần NPM)
     * POST /api/tools/cloudflare/auto-subdomain
     */
    public function createAutoSubdomain(Request $request): JsonResponse
    {
        $request->validate([
            'subdomain' => ['required', 'string', 'regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/'],
            'target_ip' => ['sometimes', 'string'],
        ]);

        $subdomain = $request->string('subdomain');
        $targetIp = $request->input('target_ip', config('services.server.ip')); // Mặc định IP server

        try {
            // Chỉ tạo DNS record trên Cloudflare
            $dns = new CloudflareDnsService();
            $dnsResult = $dns->createSubdomainA($subdomain, $targetIp, true, 1);

            if (!isset($dnsResult['success']) || !$dnsResult['success']) {
                $errorMessage = 'Unknown error';
                if (isset($dnsResult['error'])) {
                    $errorMessage = is_array($dnsResult['error']) ? json_encode($dnsResult['error']) : $dnsResult['error'];
                }

                return response()->json([
                    'success' => false,
                    'error' => 'Failed to create DNS record: ' . $errorMessage,
                ], 400);
            }

            return response()->json([
                'success' => true,
                'message' => 'Subdomain created successfully!',
                'subdomain' => $subdomain,
                'full_domain' => $subdomain . '.mykomo.co',
                'url' => 'https://' . $subdomain . '.mykomo.co',
                'target_ip' => $targetIp,
                'dns_result' => $dnsResult,
                'note' => 'DNS propagation may take 1-5 minutes'
            ], 201);

        } catch (\Throwable $e) {
            \Log::error('Create auto subdomain error', [
                'error' => $e->getMessage(),
                'subdomain' => $subdomain,
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Force SSL generation cho proxy host
     * POST /api/tools/cloudflare/force-ssl/{domain}
     */
    public function forceSslGeneration(Request $request, string $domain): JsonResponse
    {
        try {
            $npm = new NginxProxyManagerService();
            
            // Lấy danh sách proxy hosts để tìm ID
            $hosts = $npm->getProxyHosts();
            $targetHost = null;
            
            if (isset($hosts['data'])) {
                foreach ($hosts['data'] as $host) {
                    if (in_array($domain, $host['domain_names'] ?? [])) {
                        $targetHost = $host;
                        break;
                    }
                }
            }
            
            if (!$targetHost) {
                return response()->json([
                    'success' => false,
                    'error' => 'Proxy host not found for domain: ' . $domain,
                ], 404);
            }
            
            // Force SSL generation bằng cách update với SSL config đầy đủ
            $updateResult = $npm->updateProxyHost($targetHost['id'], [
                'domain' => $domain,
                'forward_hostname' => $targetHost['forward_host'],
                'forward_port' => $targetHost['forward_port'],
                'scheme' => 'http',
                'enable_ssl' => true,
            ]);
            
            if ($updateResult['success']) {
                return response()->json([
                    'success' => true,
                    'message' => 'SSL generation forced for ' . $domain,
                    'data' => $updateResult,
                    'note' => 'SSL certificate generation may take 1-2 minutes'
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'error' => 'Failed to force SSL generation: ' . ($updateResult['error'] ?? 'Unknown error'),
                ], 400);
            }
            
        } catch (\Throwable $e) {
            \Log::error('Force SSL generation error', [
                'error' => $e->getMessage(),
                'domain' => $domain
            ]);

            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Cập nhật SSL cho proxy host hiện có
     * PUT /api/tools/cloudflare/enable-ssl/{domain}
     */
    public function enableSslForDomain(Request $request, string $domain): JsonResponse
    {
        try {
            $npm = new NginxProxyManagerService();
            
            // Lấy danh sách proxy hosts để tìm ID
            $hosts = $npm->getProxyHosts();
            $targetHost = null;
            
            if (isset($hosts['data'])) {
                foreach ($hosts['data'] as $host) {
                    if (in_array($domain, $host['domain_names'] ?? [])) {
                        $targetHost = $host;
                        break;
                    }
                }
            }
            
            if (!$targetHost) {
                return response()->json([
                    'success' => false,
                    'error' => 'Proxy host not found for domain: ' . $domain,
                ], 404);
            }
            
            // Cập nhật để enable SSL với port đúng từ config
            $updateResult = $npm->updateProxyHost($targetHost['id'], [
                'domain' => $domain,
                'forward_hostname' => config('services.server.ip'), // Dùng IP từ config
                'forward_port' => 10000, // Force port 10000 to fix redirect loop issue
                'scheme' => 'http',
                'enable_ssl' => true,
            ]);
            
            if ($updateResult['success']) {
                return response()->json([
                    'success' => true,
                    'message' => 'SSL enabled successfully for ' . $domain,
                    'data' => $updateResult,
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'error' => 'Failed to enable SSL: ' . ($updateResult['error'] ?? 'Unknown error'),
                ], 400);
            }
            
        } catch (\Throwable $e) {
            \Log::error('Enable SSL error', [
                'error' => $e->getMessage(),
                'domain' => $domain
            ]);

            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo subdomain cho tenant
     * POST /api/tools/cloudflare/tenant-subdomain
     */
    public function createTenantSubdomain(Request $request): JsonResponse
    {
        $request->validate([
            'tenant_name' => ['required', 'string', 'regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/'],
            'service_type' => ['required', 'string', 'in:admin,booking,user,frontend'],
            'target_ip' => ['required', 'string'],
        ]);

        $tenantName = $request->string('tenant_name');
        $serviceType = $request->string('service_type');
        $targetIp = $request->string('target_ip');

        // Tạo subdomain theo pattern: {tenant}-{service}.yourdomain.com
        $subdomain = $tenantName . '-' . $serviceType;
        
        try {
            $dns = new CloudflareDnsService();
            $result = $dns->createA($subdomain, $targetIp, true, 300);
            
            if ($result['success']) {
                return response()->json([
                    'success' => true,
                    'message' => 'Tenant subdomain created successfully',
                    'data' => [
                        'subdomain' => $subdomain,
                        'full_domain' => $result['result']['name'] ?? null,
                        'service_type' => $serviceType,
                        'tenant_name' => $tenantName,
                    ],
                ], 201);
            } else {
                return response()->json([
                    'success' => false,
                    'error' => $result['error'] ?? 'Failed to create tenant subdomain',
                ], 400);
            }
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tạo subdomain + proxy (STAGING - dùng IP server + port 10000)
     * POST /api/tools/cloudflare/subdomain-with-proxy/staging
     */
    public function createSubdomainWithProxyStaging(Request $request): JsonResponse
    {
        $request->validate([
            'subdomain' => ['required', 'string', 'regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/'],
        ]);

        $serverIp = (string) config('services.server.ip');
        $serverPort = (int) config('services.server.port', 10000);

        $stagingRequest = new Request([
            'subdomain' => (string) $request->string('subdomain'),
            'target' => $serverIp,
            'forward_hostname' => $serverIp,
            'forward_port' => $serverPort,
            'proxied' => false,
            'ttl' => 'auto',
            'enable_ssl' => true,
            'scheme' => 'http',
        ]);

        // Gọi bản V2 để giữ nguyên bản cũ
        return $this->createSubdomainWithProxyV2($stagingRequest);
    }

    /**
     * Tạo subdomain + proxy (PROD - dùng hostname eds + port 10000)
     * POST /api/tools/cloudflare/subdomain-with-proxy/prod
     */
    public function createSubdomainWithProxyProd(Request $request): JsonResponse
    {
        $request->validate([
            'subdomain' => ['required', 'string', 'regex:/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/'],
        ]);

        $hostname = (string) config('services.server.hostname', 'eds');
        // Force port 10000 for PROD to avoid misconfig
        $serverPort = 10000;
        // Use public IP for DNS A record to satisfy Let's Encrypt HTTP-01
        $publicIp = (string) config('services.server.ip', '54.179.131.20');

        $prodRequest = new Request([
            'subdomain' => (string) $request->string('subdomain'),
            // DNS target should be public IP (A record)
            'target' => $publicIp,
            'forward_hostname' => $hostname,
            'forward_port' => $serverPort,
            'proxied' => false,
            'ttl' => 'auto',
            'enable_ssl' => true,
            'scheme' => 'http',
        ]);

        // Gọi bản V2 để giữ nguyên bản cũ
        return $this->createSubdomainWithProxyV2($prodRequest);
    }
}