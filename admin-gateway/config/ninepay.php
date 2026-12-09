<?php

return [
    /*
    |--------------------------------------------------------------------------
    | 9Pay Configuration
    |--------------------------------------------------------------------------
    |
    | Cấu hình tích hợp 9Pay payment gateway
    | Tất cả các giá trị được lấy từ file .env để bảo mật
    |
    */

    'merchant_key' => env('NINEPAY_MERCHANT_KEY'), // merchantKey từ 9Pay
    'checksum_key' => env('NINEPAY_CHECKSUM_KEY'), // checksum key từ 9Pay
    'secret_key' => env('NINEPAY_SECRET_KEY'), // secret key cho flow portal (sand-payment)
    'endpoint' => env('NINEPAY_ENDPOINT', 'https://sandbox-api.9pay.vn/payment/v2'),

    // Đường dẫn callback
    'return_url' => env('NINEPAY_RETURN_URL'),
    'notify_url' => env('NINEPAY_NOTIFY_URL'),

    // Kiểm tra IP (tùy chọn - không dùng trong sandbox)
    'verify_ip' => env('NINEPAY_VERIFY_IP', false),
    'whitelist_ips' => env('NINEPAY_WHITELIST_IPS', ''), // Comma separated

    // Timeout cho HTTP request (giây)
    'timeout' => env('NINEPAY_TIMEOUT', 30),

    // Môi trường (sandbox/production)
    'environment' => env('NINEPAY_ENVIRONMENT', 'sandbox'),
];

