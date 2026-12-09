<?php
return [
    // Thời gian tối đa đợi response (giây)
    'timeout' => env('HTTP_CLIENT_TIMEOUT', 10),
    // Thời gian tối đa đợi kết nối (giây)
    'connect_timeout' => env('HTTP_CLIENT_CONNECT_TIMEOUT', 3),
    // Số lần retry khi gặp lỗi (gồm timeout, 5xx,…)
    'retry_times' => env('HTTP_CLIENT_RETRY_TIMES', 2),
    // Khoảng delay giữa các lần retry (ms)
    'retry_sleep_ms' => env('HTTP_CLIENT_RETRY_SLEEP_MS', 200),
];
