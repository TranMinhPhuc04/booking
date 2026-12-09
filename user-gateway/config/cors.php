<?php

// Cấu hình CORS khác nhau theo môi trường
$isStaging = env('APP_ENV') === 'staging';

return [

    /*
    |---------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |---------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'stripe/payment'],  // Ensure specific endpoint is included

    'allowed_methods' => ['*'],  // Allow all HTTP methods

    'allowed_origins' => $isStaging ? [
        'http://localhost:3000',
        'http://localhost:10005',
        'http://localhost:10000',
    ] : [
        'http://localhost:3000',
        'http://localhost:10005',
        'https://admin-fe.eyedesignsalon.net',
        'https://dev.eyedesignsalon.net',
        "https://api-cp.komobook.com",
        'https://salon.mykomo.co',
        'http://localhost:10000',
        'https://komoboookt.com',
        'https://*.mykomo.co',
        'https://*.komobook.com', // Cho phép tất cả subdomains của komobook.com
        'https://eds.komobook.com' // Cho phép domain cụ thể
    ],

    'allowed_origins_patterns' => $isStaging ? [
        '/^https?:\/\/(?!localhost).*$/', // Cho phép tất cả domains ngoài localhost (chỉ staging)
    ] : [],


    'allowed_headers' => ['*'],  // Allow all headers

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,  // Allow credentials if you're sending cookies or auth tokens

];
