<?php

namespace Eds\EdsPackage\Services;

use Eds\EdsPackage\Models\Tenant;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\RequestException;
use Illuminate\Support\Facades\Log;

class BaseService
{
    protected Client $client;

   public function __construct(string $baseUri = null)
{
    $this->client = new Client([
        'base_uri' => $baseUri ?? config('services.microservice.base_uri'),
        'timeout' => 60.0, // tăng timeout nếu server xử lý lâu
        'decode_content' => true, // xử lý gzip nếu có
        'headers' => [
            'Accept' => 'application/json',
            'Accept-Encoding' => 'gzip, deflate', // bật gzip
        ],
        'curl' => [
            CURLOPT_BUFFERSIZE => 128 * 1024, // tăng buffer size (128KB)
        ],
    ]);
}


    /**
     * Make a GET request.
     */
protected function get(string $endpoint, array $params = []): array
{
    $headers = [];

    // 1) Tenant header precedence: incoming header > current tenant context
    $req = request();
    if ($req) {
        $incomingTenantId = $req->header('X-Tenant-Id') ?? $req->header('X-Tenant-ID');
        if ($incomingTenantId) {
            $headers['X-Tenant-Id'] = $incomingTenantId;
        } elseif ($tenant = Tenant::current()) {
            $headers['X-Tenant-Id'] = $tenant->id;
        }
    } elseif ($tenant = Tenant::current()) {
        $headers['X-Tenant-Id'] = $tenant->id;
    }

    // 2) JWT Authorization - ALWAYS forward if present
    if ($req && $token = $req->bearerToken()) {
        $headers['Authorization'] = "Bearer {$token}";
    }

    // 3) JWT user info từ Request attributes (optional)
    if ($user = $req->attributes->get('jwt_user')) {
        // scalar headers
        $headers['X-User-Id']   = $user->id;
        $headers['X-User-Role'] = (string) $req->attributes->get('jwt_role');

        // permissions có thể là array hoặc Collection
        $perms = $req->attributes->get('jwt_permissions', []);
        if ($perms instanceof \Illuminate\Support\Collection) {
            $perms = $perms->all();
        }
    }

	
    try {
        // Debug which tenant id is used
        Log::debug('HTTP GET Request', [
            'endpoint' => '/api/' . $endpoint,
            'headers'  => $headers,
            'query'    => $params,
        ]);
        $resp = $this->client->get("/api/{$endpoint}", [
            'query'   => $params,
            'headers' => $headers,
        ]);
        return json_decode($resp->getBody()->getContents(), true);
    } catch (\Exception $e) {
        Log::error("GET {$endpoint} failed: {$e->getMessage()}");
        return ['error' => $e->getMessage()];
    }
}


    


    /**
     * Make a POST request with custom headers.
     */
    protected function postWithHeaders(string $endpoint, array $data = [], array $customHeaders = []): array
    {
        try {
            $headers = [];
            
            // Add X-Tenant-Id header
            $currentTenant = Tenant::current();
            if ($currentTenant) {
                $headers['X-Tenant-Id'] = $currentTenant->id;
            } else {
                $req = request();
                if ($req && $req->hasHeader('X-Tenant-ID')) {
                    $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
                }
            }

            // Merge custom headers
            $headers = array_merge($headers, $customHeaders);

            // DEBUG: log outbound request
            Log::debug('HTTP POST Request with Headers', [
                'endpoint' => '/api/' . $endpoint,
                'headers' => $headers,
                'payload' => $data,
            ]);

            $response = $this->client->post('/api/' . $endpoint, ['json' => $data, 'headers' => $headers]);

            $responseBody = $response->getBody()->getContents();
            // DEBUG: log inbound response
            Log::debug('HTTP POST Response', [
                'endpoint' => '/api/' . $endpoint,
                'status_code' => $response->getStatusCode(),
                'body' => $responseBody,
            ]);
            $decodedResponse = json_decode($responseBody, true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                Log::error("JSON Decode Error: " . json_last_error_msg());
                return [
                    'error' => 'Invalid JSON response',
                    'raw_response' => $responseBody,
                    'code' => 9
                ];
            }
            return $decodedResponse;
        } catch (\Exception $e) {
            Log::error("POST Request Failed: {$e->getMessage()}", [
                'endpoint' => '/api/' . $endpoint,
                'payload' => $data,
            ]);

            // Check if a response exists
            if ($e instanceof RequestException && $e->hasResponse()) {
                $rawBody = (string) $e->getResponse()->getBody();
                $errorResponse = json_decode($rawBody, true);

                Log::error('HTTP POST Error Response', [
                    'endpoint' => '/api/' . $endpoint,
                    'status_code' => $e->getResponse()->getStatusCode(),
                    'raw_body' => $rawBody,
                    'decoded' => $errorResponse,
                ]);

                // Return the detailed error response
                return [
                    'error' => 'Validation failed',
                    'message' => $errorResponse,
                    'status_code' => $e->getResponse()->getStatusCode(),
                ];
            }

            // Return generic error
            return [
                'error' => 'Request failed',
                'message' => $e->getMessage(),
                'status_code' => 500,
            ];
        }
    }

    /**
     * Make a POST request for Excel export (handles binary data)
     */
    protected function postForExcel(string $endpoint, array $data = [], array $customHeaders = [], array $queryParams = []): array
    {
        try {
            $headers = [];
            
            // Add X-Tenant-Id header
            $currentTenant = Tenant::current();
            if ($currentTenant) {
                $headers['X-Tenant-Id'] = $currentTenant->id;
            } else {
                $req = request();
                if ($req && $req->hasHeader('X-Tenant-ID')) {
                    $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
                }
            }

            // Merge custom headers
            $headers = array_merge($headers, $customHeaders);

            // DEBUG: log outbound request
            Log::debug('HTTP POST Excel Request', [
                'endpoint' => '/api/' . $endpoint,
                'headers' => $headers,
                'payload' => $data,
                'query' => $queryParams,
            ]);

            $requestOptions = ['json' => $data, 'headers' => $headers];
            if (!empty($queryParams)) {
                $requestOptions['query'] = $queryParams;
            }

            $response = $this->client->post('/api/' . $endpoint, $requestOptions);

            $responseBody = $response->getBody()->getContents();
            $contentType = $response->getHeader('Content-Type')[0] ?? '';
            
            // DEBUG: log inbound response
            Log::debug('HTTP POST Excel Response', [
                'endpoint' => '/api/' . $endpoint,
                'status_code' => $response->getStatusCode(),
                'content_type' => $contentType,
                'body_size' => strlen($responseBody),
            ]);
            
            // For Excel files, return binary data directly
            return [
                'data' => $responseBody,
                'content_type' => $contentType,
                'is_binary' => true,
                'filename' => 'timesheet-export.xlsx'
            ];
            
        } catch (\Exception $e) {
            Log::error("POST Excel Request Failed: {$e->getMessage()}", [
                'endpoint' => '/api/' . $endpoint,
                'payload' => $data,
            ]);

            return [
                'error' => 'Export failed',
                'message' => $e->getMessage(),
                'status_code' => 500,
            ];
        }
    }

    /**
     * Make a POST request.
     */
    protected function post(string $endpoint, array $data = []): array
    {
        try {
            $headers = [];
            // add X-Tenant-Id header
            $currentTenant = Tenant::current();
            if ($currentTenant) {
                $headers['X-Tenant-Id'] = $currentTenant->id;
            } else {
                $req = request();
                if ($req && $req->hasHeader('X-Tenant-ID')) {
                    $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
                }
            }

            // Add JWT info từ Request attributes
            $req = request();
            if ($user = $req->attributes->get('jwt_user')) {
                // Authorization
                if ($token = $req->bearerToken()) {
                    $headers['Authorization'] = "Bearer {$token}";
                }

                // scalar headers
                $headers['X-User-Id']   = $user->id;
                $headers['X-User-Role'] = (string) $req->attributes->get('jwt_role');

                // permissions có thể là array hoặc Collection
                $perms = $req->attributes->get('jwt_permissions', []);
                if ($perms instanceof \Illuminate\Support\Collection) {
                    $perms = $perms->all();
                }
            }

            // DEBUG: log outbound request
            Log::debug('HTTP POST Request', [
                'endpoint' => '/api/' . $endpoint,
                'headers' => $headers,
                'payload' => $data,
            ]);

            $response = $this->client->post('/api/' . $endpoint, ['json' => $data, 'headers' => $headers]);

            $responseBody = $response->getBody()->getContents();
            // DEBUG: log inbound response
            Log::debug('HTTP POST Response', [
                'endpoint' => '/api/' . $endpoint,
                'status_code' => $response->getStatusCode(),
                'body' => $responseBody,
            ]);
            $decodedResponse = json_decode($responseBody, true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                Log::error("JSON Decode Error: " . json_last_error_msg());
                return [
                    'error' => 'Invalid JSON response',
                    'raw_response' => $responseBody,
                    'code' => 9
                ];
            }
            return $decodedResponse;
            // return json_decode($response->getBody()->getContents(), true);
        } catch (\Exception $e) {
            Log::error("POST Request Failed: {$e->getMessage()}", [
                'endpoint' => '/api/' . $endpoint,
                'payload' => $data,
            ]);

            // Check if a response exists
            if ($e instanceof RequestException && $e->hasResponse()) {
                $rawBody = (string) $e->getResponse()->getBody();
                $errorResponse = json_decode($rawBody, true);

                Log::error('HTTP POST Error Response', [
                    'endpoint' => '/api/' . $endpoint,
                    'status_code' => $e->getResponse()->getStatusCode(),
                    'raw_body' => $rawBody,
                    'decoded' => $errorResponse,
                ]);

                // Return the detailed error response
                return [
                    'error' => 'Validation failed',
                    'message' => $errorResponse,
                    'status_code' => $e->getResponse()->getStatusCode(),
                ];
            }

            // Return generic error
            return [
                'error' => 'Request failed',
                'message' => $e->getMessage(),
                'status_code' => 500,
            ];
        }
    }

    /**
     * Make a PATCH request.
     */
    protected function patch(string $endpoint, array $data = []): array
    {
        try {
            $headers = [];
            // add X-Tenant-Id header
            $currentTenant = Tenant::current();
            if ($currentTenant) {
                $headers['X-Tenant-Id'] = $currentTenant->id;
            } else {
                $req = request();
                if ($req && $req->hasHeader('X-Tenant-ID')) {
                    $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
                }
            }

            // Add JWT info from Request attributes
            $req = request();
            if ($user = $req->attributes->get('jwt_user')) {
                if ($token = $req->bearerToken()) {
                    $headers['Authorization'] = "Bearer {$token}";
                }
                $headers['X-User-Id'] = $user->id;
                $headers['X-User-Role'] = (string) $req->attributes->get('jwt_role');
                $perms = $req->attributes->get('jwt_permissions', []);
                if ($perms instanceof \Illuminate\Support\Collection) {
                    $perms = $perms->all();
                }
            }

            Log::debug('HTTP PATCH Request', [
                'endpoint' => '/api/' . $endpoint,
                'headers' => $headers,
                'payload' => $data,
            ]);

            $response = $this->client->patch('/api/' . $endpoint, ['json' => $data, 'headers' => $headers]);
            $responseBody = $response->getBody()->getContents();
            Log::debug('HTTP PATCH Response', [
                'endpoint' => '/api/' . $endpoint,
                'status_code' => $response->getStatusCode(),
                'body' => $responseBody,
            ]);
            $decodedResponse = json_decode($responseBody, true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                Log::error("JSON Decode Error: " . json_last_error_msg());
                return [
                    'error' => 'Invalid JSON response',
                    'raw_response' => $responseBody,
                    'code' => 9,
                ];
            }
            return $decodedResponse;
        } catch (\Exception $e) {
            Log::error("PATCH Request Failed: {$e->getMessage()}", [
                'endpoint' => '/api/' . $endpoint,
                'payload' => $data,
            ]);
            if ($e instanceof RequestException && $e->hasResponse()) {
                $rawBody = (string) $e->getResponse()->getBody();
                $errorResponse = json_decode($rawBody, true);
                Log::error('HTTP PATCH Error Response', [
                    'endpoint' => '/api/' . $endpoint,
                    'status_code' => $e->getResponse()->getStatusCode(),
                    'raw_body' => $rawBody,
                    'decoded' => $errorResponse,
                ]);
                return [
                    'error' => 'Validation failed',
                    'message' => $errorResponse,
                    'status_code' => $e->getResponse()->getStatusCode(),
                ];
            }
            return [
                'error' => 'Request failed',
                'message' => $e->getMessage(),
                'status_code' => 500,
            ];
        }
    }

    /**
     * Make a PUT request.
     */
   protected function put(string $endpoint, array $data = [], string $id)
    {
        $headers = [];

        if (Tenant::current()) {
            $headers['X-Tenant-Id'] = Tenant::current()->id;
        } else {
            $req = request();
            if ($req && $req->hasHeader('X-Tenant-ID')) {
                $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
            }
        }

        try {
  $req = request();
    if ($user = $req->attributes->get('jwt_user')) {
        // Authorization
        if ($token = $req->bearerToken()) {
            $headers['Authorization'] = "Bearer {$token}";
        }

        // scalar headers
        $headers['X-User-Id']   = $user->id;
        $headers['X-User-Role'] = (string) $req->attributes->get('jwt_role');

        // permissions có thể là array hoặc Collection
        $perms = $req->attributes->get('jwt_permissions', []);
        if ($perms instanceof \Illuminate\Support\Collection) {
            $perms = $perms->all();
        }
    }


            $response = $this->client->put('/api/' . $endpoint . '/' . $id, ['json' => $data, 'headers' => $headers]);

            // Log the raw response content for debugging purposes
            Log::debug('PUT Response:', [
                'status_code' => $response->getStatusCode(),
                'response_body' => $response->getBody()->getContents(),
            ]);

            // Retrieve the response body
            return json_decode($response->getBody(), true);
        } catch (\Exception $e) {
            // Log any errors for debugging
            Log::error("PUT Request Failed: {$e->getMessage()}", ['exception' => $e]);
            return [
                'error' => 'Request failed',
                'message' => $e->getMessage(),
                'status_code' => 500,
            ];
        }
    }



    /**
     * Make a DELETE request.
     */
    protected function delete(string $endpoint, string $id, array $params = []): array
    {
        $headers = [];

        if (Tenant::current()) {
            $headers['X-Tenant-Id'] = Tenant::current()->id;
        }

        try {
            $url = '/api/' . $endpoint . ($id !== '' ? '/' . $id : '');
            $response = $this->client->delete($url, [
                'headers' => $headers,
                'query' => $params
            ]);

            // Log the raw response content for debugging purposes
            Log::debug('DELETE Response:', [
                'status_code' => $response->getStatusCode(),
                'response_body' => $response->getBody()->getContents(),
            ]);


            // Return the response body as an array
            return json_decode($response->getBody(), true);
        } catch (\Exception $e) {
            // Log any errors for debugging
            Log::error("DELETE Request Failed: {$e->getMessage()}", ['exception' => $e]);
            return [
                'error' => 'Request failed',
                'message' => $e->getMessage(),
                'status_code' => 500,
            ];
        }
    }

    /**
     * Make a GET request and return binary data (for Excel files)
     */
    protected function getBinary(string $endpoint, array $params = []): string
    {
        $headers = [];

        // 1) Tenant header
        if ($tenant = Tenant::current()) {
            $headers['X-Tenant-Id'] = $tenant->id;
        } else {
            $req = request();
            if ($req && $req->hasHeader('X-Tenant-ID')) {
                $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
            }
        }

        // 2) JWT info từ Request attributes
        $req = request();
        if ($user = $req->attributes->get('jwt_user')) {
            // Authorization
            if ($token = $req->bearerToken()) {
                $headers['Authorization'] = "Bearer {$token}";
            }
        }

        // 3) Accept binary data
        $headers['Accept'] = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

        try {
            $response = $this->client->get($endpoint, [
                'query' => $params,
                'headers' => $headers,
                'timeout' => 300, // 5 minutes for Excel export
                'connect_timeout' => 30, // 30 seconds connection timeout
            ]);

            // Return binary data directly
            return $response->getBody()->getContents();
        } catch (\Exception $e) {
            Log::error("Binary GET Request Failed: {$e->getMessage()}", ['exception' => $e]);
            throw $e;
        }
    }

    /**
     * Make a DELETE request with query parameters.
     */
    protected function deleteWithParams(string $endpoint, array $params = []): array
    {
        $headers = [];

        // 1) Tenant header
        if ($tenant = Tenant::current()) {
            $headers['X-Tenant-Id'] = $tenant->id;
        } else {
            $req = request();
            if ($req && $req->hasHeader('X-Tenant-ID')) {
                $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
            }
        }

        // 2) JWT info từ Request attributes
        $req = request();
        if ($user = $req->attributes->get('jwt_user')) {
            // Authorization
            if ($token = $req->bearerToken()) {
                $headers['Authorization'] = "Bearer {$token}";
            }

            // scalar headers
            $headers['X-User-Id']   = $user->id;
            $headers['X-User-Role'] = (string) $req->attributes->get('jwt_role');

            // permissions có thể là array hoặc Collection
            $perms = $req->attributes->get('jwt_permissions', []);
            if ($perms instanceof \Illuminate\Support\Collection) {
                $perms = $perms->all();
            }
        }

        try {
            // Debug logging
            Log::info("BaseService DELETE request to: /api/{$endpoint}");
            Log::info("BaseService query params:", $params);
            Log::info("BaseService headers:", $headers);
            
            $resp = $this->client->delete("/api/{$endpoint}", [
                'query'   => $params,
                'headers' => $headers,
            ]);
            return json_decode($resp->getBody()->getContents(), true);
        } catch (\Exception $e) {
            Log::error("DELETE {$endpoint} failed: {$e->getMessage()}");
            return ['error' => $e->getMessage()];
        }
    }

    /**
     * Make a GET request forcing a specific tenant header (override).
     */
    protected function getForTenant(string $endpoint, array $params, string $tenantId): array
    {
        $headers = [
            'X-Tenant-Id' => $tenantId,
        ];

        // Forward JWT if available
        $req = request();
        if ($req) {
            if ($token = $req->bearerToken()) {
                $headers['Authorization'] = "Bearer {$token}";
            }
            if ($user = $req->attributes->get('jwt_user')) {
                $headers['X-User-Id']   = $user->id;
                $headers['X-User-Role'] = (string) $req->attributes->get('jwt_role');
            }
        }

        try {
            $resp = $this->client->get("/api/{$endpoint}", [
                'query'   => $params,
                'headers' => $headers,
            ]);
            return json_decode($resp->getBody()->getContents(), true);
        } catch (\Exception $e) {
            Log::error("GET {$endpoint} (tenant {$tenantId}) failed: {$e->getMessage()}");
            return ['error' => $e->getMessage()];
        }
    }

}
