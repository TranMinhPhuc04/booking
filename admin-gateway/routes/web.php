<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Public test endpoint (no middleware)
Route::post('/test-cloudflare', function(\Illuminate\Http\Request $request) {
    try {
        $subdomain = $request->input('subdomain', 'test-' . time());
        $target = $request->input('target', '1.2.3.4');
        $proxied = $request->boolean('proxied', false);
        $ttl = (int) $request->input('ttl', 1); // TTL = 1 (auto)

        \Log::info('Test Cloudflare request', [
            'subdomain' => $subdomain,
            'target' => $target,
            'proxied' => $proxied,
            'ttl' => $ttl
        ]);

        $dns = new \App\Services\CloudflareDnsService();
        
        if (filter_var($target, FILTER_VALIDATE_IP)) {
            $result = $dns->createSubdomainA($subdomain, $target, $proxied, $ttl);
            $recordType = 'A';
        } else {
            $result = $dns->createSubdomain($subdomain, $target, $proxied, $ttl);
            $recordType = 'CNAME';
        }

        \Log::info('Cloudflare result', $result);

        return response()->json([
            'success' => $result['success'] ?? false,
            'message' => $result['success'] ? "{$recordType} record created successfully" : 'Failed to create record',
            'data' => $result,
            'record_type' => $recordType,
        ]);

    } catch (\Throwable $e) {
        \Log::error('Test Cloudflare error', [
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);

        return response()->json([
            'success' => false,
            'error' => $e->getMessage(),
        ], 500);
    }
});
