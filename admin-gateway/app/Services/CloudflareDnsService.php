<?php

namespace App\Services;

use GuzzleHttp\Client;

class CloudflareDnsService
{
    private Client $httpClient;
    private string $apiBase;
    private string $apiToken;
    private string $zoneId;

    public function __construct()
    {
        $this->apiBase = 'https://api.cloudflare.com/client/v4';
        $this->apiToken = (string) config('services.cloudflare.api_token');
        $this->zoneId = (string) config('services.cloudflare.zone_id');
        $this->httpClient = new Client([
            'headers' => [
                'Authorization' => 'Bearer ' . $this->apiToken,
                'Content-Type' => 'application/json',
            ],
            'http_errors' => false,
            'timeout' => 10,
            'verify' => false, // Disable SSL verification for development
        ]);
    }

    public function ensureCname(string $name, string $target, bool $proxied = true, int $ttl = 120): array
    {
        $existing = $this->findRecordByName($name);
        if ($existing && ($existing['type'] ?? null) === 'CNAME') {
            $needUpdate = ($existing['content'] ?? '') !== $target || ($existing['proxied'] ?? null) !== $proxied || ($existing['ttl'] ?? 0) !== $ttl;
            if ($needUpdate) {
                return $this->updateRecord($existing['id'], [
                    'type' => 'CNAME',
                    'name' => $name,
                    'content' => $target,
                    'ttl' => $ttl,
                    'proxied' => $proxied,
                ]);
            }
            return ['success' => true, 'result' => $existing, 'updated' => false];
        }

        return $this->createRecord([
            'type' => 'CNAME',
            'name' => $name,
            'content' => $target,
            'ttl' => $ttl,
            'proxied' => $proxied,
        ]);
    }

    public function findRecordByName(string $name): ?array
    {
        $res = $this->httpClient->get("{$this->apiBase}/zones/{$this->zoneId}/dns_records", [
            'query' => ['name' => $name],
        ]);
        $data = json_decode((string) $res->getBody(), true) ?: [];
        if (!($data['success'] ?? false)) {
            return null;
        }
        $first = $data['result'][0] ?? null;
        return is_array($first) ? $first : null;
    }

    public function createRecord(array $payload): array
    {
        $res = $this->httpClient->post("{$this->apiBase}/zones/{$this->zoneId}/dns_records", [
            'json' => $payload,
        ]);
        return json_decode((string) $res->getBody(), true) ?: ['success' => false];
    }

    public function updateRecord(string $recordId, array $payload): array
    {
        $res = $this->httpClient->put("{$this->apiBase}/zones/{$this->zoneId}/dns_records/{$recordId}", [
            'json' => $payload,
        ]);
        return json_decode((string) $res->getBody(), true) ?: ['success' => false];
    }

    public function deleteRecord(string $recordId): array
    {
        $res = $this->httpClient->delete("{$this->apiBase}/zones/{$this->zoneId}/dns_records/{$recordId}");
        return json_decode((string) $res->getBody(), true) ?: ['success' => false];
    }

    public function deleteRecordByName(string $name): array
    {
        $record = $this->findRecordByName($name);
        if (!$record || !isset($record['id'])) {
            return ['success' => false, 'error' => 'Record not found'];
        }
        return $this->deleteRecord($record['id']);
    }

    public function createSubdomain(string $subdomain, string $target, bool $proxied = true, int $ttl = 300): array
    {
        // Validate subdomain format
        if (!preg_match('/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/', $subdomain)) {
            return [
                'success' => false,
                'error' => 'Invalid subdomain format. Only alphanumeric characters and hyphens allowed.'
            ];
        }

        // Get zone name from zone ID
        $zoneInfo = $this->getZoneInfo();
        if (!$zoneInfo) {
            return ['success' => false, 'error' => 'Unable to get zone information'];
        }

        $fullDomain = $subdomain . '.' . $zoneInfo['name'];
        
        return $this->ensureCname($fullDomain, $target, $proxied, $ttl);
    }

    public function createSubdomainA(string $subdomain, string $ip, bool $proxied = true, int $ttl = 300): array
    {
        // Validate subdomain format
        if (!preg_match('/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?$/', $subdomain)) {
            return [
                'success' => false,
                'error' => 'Invalid subdomain format. Only alphanumeric characters and hyphens allowed.'
            ];
        }

        // Validate IP format
        if (!filter_var($ip, FILTER_VALIDATE_IP)) {
            return [
                'success' => false,
                'error' => 'Invalid IP address format.'
            ];
        }

        // Get zone name from zone ID
        $zoneInfo = $this->getZoneInfo();
        if (!$zoneInfo) {
            return ['success' => false, 'error' => 'Unable to get zone information'];
        }

        $fullDomain = $subdomain . '.' . $zoneInfo['name'];
        
        return $this->createA($fullDomain, $ip, $proxied, $ttl);
    }

    public function getZoneInfo(): ?array
    {
        $res = $this->httpClient->get("{$this->apiBase}/zones/{$this->zoneId}");
        $data = json_decode((string) $res->getBody(), true) ?: [];
        
        if (!($data['success'] ?? false)) {
            return null;
        }
        
        return $data['result'] ?? null;
    }

    public function listRecords(string $type = null, int $page = 1, int $perPage = 100): array
    {
        $query = [
            'page' => $page,
            'per_page' => $perPage,
        ];
        
        if ($type) {
            $query['type'] = $type;
        }

        $res = $this->httpClient->get("{$this->apiBase}/zones/{$this->zoneId}/dns_records", [
            'query' => $query,
        ]);
        
        return json_decode((string) $res->getBody(), true) ?: ['success' => false];
    }

    public function createA(string $name, string $ip, bool $proxied = true, int $ttl = 300): array
    {
        $existing = $this->findRecordByName($name);
        if ($existing && ($existing['type'] ?? null) === 'A') {
            $needUpdate = ($existing['content'] ?? '') !== $ip || ($existing['proxied'] ?? null) !== $proxied || ($existing['ttl'] ?? 0) !== $ttl;
            if ($needUpdate) {
                return $this->updateRecord($existing['id'], [
                    'type' => 'A',
                    'name' => $name,
                    'content' => $ip,
                    'ttl' => $ttl,
                    'proxied' => $proxied,
                ]);
            }
            return ['success' => true, 'result' => $existing, 'updated' => false];
        }

        return $this->createRecord([
            'type' => 'A',
            'name' => $name,
            'content' => $ip,
            'ttl' => $ttl,
            'proxied' => $proxied,
        ]);
    }
}