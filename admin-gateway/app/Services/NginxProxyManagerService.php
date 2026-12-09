<?php

namespace App\Services;

use GuzzleHttp\Client;
use Illuminate\Support\Facades\Log;

class NginxProxyManagerService
{
    private Client $httpClient;
    private string $apiBase;
    private string $apiToken;
    private string $username;
    private string $password;

    public function __construct(?string $profile = null, array $overrides = [])
    {
        // Select config profile: default, prod, or staging
        if ($profile === 'prod') {
            $this->apiBase = config('services.npm_prod.api_url', config('services.npm.api_url'));
            $this->username = config('services.npm_prod.username', config('services.npm.username', 'admin@example.com'));
            $this->password = config('services.npm_prod.password', config('services.npm.password', 'changeme'));
        } elseif ($profile === 'staging') {
            $this->apiBase = config('services.npm_staging.api_url', config('services.npm.api_url'));
            $this->username = config('services.npm_staging.username', config('services.npm.username', 'admin@example.com'));
            $this->password = config('services.npm_staging.password', config('services.npm.password', 'changeme'));
        } else {
            $this->apiBase = config('services.npm.api_url');
            $this->username = config('services.npm.username', 'admin@example.com');
            $this->password = config('services.npm.password', 'changeme');
        }

        // Optional runtime overrides (support multi-region like AU)
        if (!empty($overrides)) {
            if (!empty($overrides['api_url'])) {
                $this->apiBase = (string) $overrides['api_url'];
            }
            if (!empty($overrides['username'])) {
                $this->username = (string) $overrides['username'];
            }
            if (!empty($overrides['password'])) {
                $this->password = (string) $overrides['password'];
            }
        }
        
        $this->httpClient = new Client([
            'base_uri' => $this->apiBase,
            'headers' => [
                'Content-Type' => 'application/json',
            ],
            'http_errors' => false,
            'timeout' => 30,
            'verify' => false,
        ]);
        
        $this->apiToken = $this->getApiToken();
    }

    private function getApiToken(): string
    {
        $response = $this->httpClient->post('/api/tokens', [
            'json' => [
                'identity' => $this->username,
                'secret' => $this->password,
            ]
        ]);

        $data = json_decode($response->getBody(), true);
        return $data['token'] ?? '';
    }

    public function createProxyHost(array $config): array
    {
        try {
            // Ensure we have a token
            if (!$this->apiToken) {
                $this->apiToken = $this->getApiToken();
            }

            // Base payload - chỉ các fields cần thiết
            $payload = [
                'domain_names' => [$config['domain']],
                'forward_scheme' => $config['scheme'] ?? 'http',
                'forward_host' => $config['forward_hostname'],
                'forward_port' => $config['forward_port'],
            ];

            // Chỉ thêm SSL properties khi enable SSL
            if ($config['enable_ssl'] ?? false) {
                $payload['certificate_id'] = 0; // Let's Encrypt
                $payload['ssl_forced'] = true;
                $payload['http2_support'] = true;
                $payload['hsts_enabled'] = true;
                $payload['hsts_subdomains'] = false;
            }

            Log::info('NPM createProxyHost request', [
                'url' => $this->apiBase . '/api/nginx/proxy-hosts',
                'payload' => $payload,
                'token_length' => strlen($this->apiToken)
            ]);

            $response = $this->httpClient->post('/api/nginx/proxy-hosts', [
                'headers' => [
                    'Authorization' => 'Bearer ' . $this->apiToken,
                ],
                'json' => $payload
            ]);

            $responseBody = $response->getBody()->getContents();
            $data = json_decode($responseBody, true) ?: [];
            
            Log::info('NPM createProxyHost response', [
                'status_code' => $response->getStatusCode(),
                'response_body' => $data,
                'raw_body' => $responseBody
            ]);
            
            // NPM API trả về data trực tiếp, không có wrapper success
            if ($response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
                return array_merge($data, ['success' => true]);
            } else {
                return array_merge($data, ['success' => false, 'error' => $data['message'] ?? 'NPM API error']);
            }
        } catch (\Throwable $e) {
            Log::error('NPM createProxyHost Exception', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'config' => $config
            ]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function updateProxyHost(int $id, array $config): array
    {
        try {
            // Ensure we have a token
            if (!$this->apiToken) {
                $this->apiToken = $this->getApiToken();
            }

            // Base payload - chỉ các fields cần thiết
            $payload = [
                'domain_names' => [$config['domain']],
                'forward_scheme' => $config['scheme'] ?? 'http',
                'forward_host' => $config['forward_hostname'],
                'forward_port' => $config['forward_port'],
            ];

            // Chỉ thêm SSL properties khi enable SSL
            if ($config['enable_ssl'] ?? false) {
                // Set certificate_id từ config hoặc default 0
                $payload['certificate_id'] = $config['certificate_id'] ?? 0;
                $payload['ssl_forced'] = true;
                $payload['http2_support'] = true;
                $payload['hsts_enabled'] = true;
                $payload['hsts_subdomains'] = false;
            }

            Log::info('NPM updateProxyHost payload', [
                'id' => $id,
                'payload' => $payload
            ]);

            $response = $this->httpClient->put("/api/nginx/proxy-hosts/{$id}", [
                'headers' => [
                    'Authorization' => 'Bearer ' . $this->apiToken,
                ],
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true) ?: [];

            Log::info('NPM updateProxyHost response', [
                'status_code' => $response->getStatusCode(),
                'data' => $data
            ]);

            // NPM API returns data directly, no wrapper success
            if ($response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
                return array_merge($data, ['success' => true]);
            } else {
                return array_merge($data, ['success' => false, 'error' => $data['message'] ?? 'NPM API error']);
            }
        } catch (\Throwable $e) {
            Log::error('NPM updateProxyHost Exception', ['error' => $e->getMessage()]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function deleteProxyHost(int $id): array
    {
        $response = $this->httpClient->delete("/api/nginx/proxy-hosts/{$id}", [
            'headers' => [
                'Authorization' => 'Bearer ' . $this->apiToken,
            ]
        ]);

        return json_decode($response->getBody(), true) ?: ['success' => false];
    }

    public function getProxyHost(int $id): array
    {
        $response = $this->httpClient->get("/api/nginx/proxy-hosts/{$id}", [
            'headers' => [
                'Authorization' => 'Bearer ' . $this->apiToken,
            ]
        ]);

        return json_decode($response->getBody(), true) ?: ['success' => false];
    }

    public function getProxyHosts(): array
    {
        try {
            $this->authenticate();

            $response = $this->httpClient->get('/api/nginx/proxy-hosts', [
                'headers' => [
                    'Authorization' => 'Bearer ' . $this->apiToken,
                ],
            ]);

            $data = json_decode($response->getBody(), true) ?: [];

            if ($response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
                return array_merge($data, ['success' => true]);
            } else {
                return array_merge($data, ['success' => false, 'error' => $data['message'] ?? 'NPM API error']);
            }
        } catch (\Throwable $e) {
            Log::error('NPM getProxyHosts Exception', ['error' => $e->getMessage()]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * Get existing SSL certificate for a domain
     */
    public function getExistingSslCertificate(string $domain): ?array
    {
        try {
            // Ensure we have a token
            if (!$this->apiToken) {
                $this->apiToken = $this->getApiToken();
            }

            $response = $this->httpClient->get('/api/nginx/certificates', [
                'headers' => [
                    'Authorization' => 'Bearer ' . $this->apiToken,
                ],
            ]);

            $data = json_decode($response->getBody(), true) ?: [];

            if ($response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
                // Tìm certificate cho domain
                foreach ($data as $cert) {
                    if (in_array($domain, $cert['domain_names'] ?? [])) {
                        return $cert;
                    }
                }
            }
            
            return null;
        } catch (\Throwable $e) {
            Log::error('NPM getExistingSslCertificate Exception', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Create SSL certificate for a domain
     */
    public function createSslCertificate(string $domain, array $options = []): array
    {
        try {
            Log::info('NPM createSslCertificate start', [
                'api_base' => $this->apiBase,
                'domain' => $domain,
                'dns_challenge' => (bool)($options['dns_challenge'] ?? false),
                'cf_token_len' => strlen((string) config('services.cloudflare.api_token')),
            ]);
            // Ensure we have a token
            if (!$this->apiToken) {
                $this->apiToken = $this->getApiToken();
            }

            // Create SSL certificate payload - hỗ trợ HTTP-01 hoặc DNS-01 (Cloudflare)
            $useDnsChallenge = (bool) ($options['dns_challenge'] ?? false);
            $payload = [
                'domain_names' => [$domain],
                'provider' => 'letsencrypt',
                'meta' => [
                    'letsencrypt_email' => 'admin@mykomo.dev',
                    'letsencrypt_agree' => true,
                    'dns_challenge' => $useDnsChallenge,
                ],
            ];

            if ($useDnsChallenge) {
                // Configure DNS challenge for Cloudflare
                $payload['meta']['dns_provider'] = 'cloudflare';
                // NPM expects "ini"-style credentials string
                $cfToken = (string) config('services.cloudflare.api_token');
                $payload['meta']['dns_provider_credentials'] = "dns_cloudflare_api_token = {$cfToken}";
            }

            Log::info('NPM createSslCertificate payload', [
                'domain' => $domain,
                'payload' => $payload
            ]);

            $response = $this->httpClient->post('/api/nginx/certificates', [
                'headers' => [
                    'Authorization' => 'Bearer ' . $this->apiToken,
                ],
                'json' => $payload
            ]);

            $raw = $response->getBody();
            $data = json_decode($raw, true) ?: [];

            Log::info('NPM createSslCertificate response', [
                'status_code' => $response->getStatusCode(),
                'data' => $data
            ]);

            // NPM API returns data directly, no wrapper success
            if ($response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
                return array_merge($data, ['success' => true]);
            } else {
                return array_merge($data, ['success' => false, 'error' => $data['message'] ?? 'NPM API error']);
            }
        } catch (\Throwable $e) {
            Log::error('NPM createSslCertificate Exception', ['error' => $e->getMessage()]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * Force SSL certificate generation for a proxy host
     */
    public function forceSslCertificate(int $id, string $domain): array
    {
        try {
            // Ensure we have a token
            if (!$this->apiToken) {
                $this->apiToken = $this->getApiToken();
            }

            // Force SSL certificate generation - chỉ dùng properties hợp lệ
            $payload = [
                'domain_names' => [$domain],
                'certificate_id' => 0, // Let's Encrypt
                'ssl_forced' => true,
                'http2_support' => true,
                'hsts_enabled' => true,
                'hsts_subdomains' => false,
            ];

            Log::info('NPM forceSslCertificate payload', [
                'id' => $id,
                'domain' => $domain,
                'payload' => $payload
            ]);

            $response = $this->httpClient->put("/api/nginx/proxy-hosts/{$id}", [
                'headers' => [
                    'Authorization' => 'Bearer ' . $this->apiToken,
                ],
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true) ?: [];

            Log::info('NPM forceSslCertificate response', [
                'status_code' => $response->getStatusCode(),
                'data' => $data
            ]);

            // NPM API returns data directly, no wrapper success
            if ($response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
                return array_merge($data, ['success' => true]);
            } else {
                return array_merge($data, ['success' => false, 'error' => $data['message'] ?? 'NPM API error']);
            }
        } catch (\Throwable $e) {
            Log::error('NPM forceSslCertificate Exception', ['error' => $e->getMessage()]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
}
