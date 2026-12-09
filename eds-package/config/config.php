<?php

return [
    'connection' => [
        'driver' => 'mysql',
        'host' => env('TENANT_DB_HOST', '127.0.0.1'),
        'port' => env('TENANT_DB_PORT', '3306'),
        'database' => env('TENANT_DB_DATABASE', 'tenant_db'),
        'username' => env('TENANT_DB_USERNAME', 'root'),
        'password' => env('TENANT_DB_PASSWORD', ''),
        'charset' => 'utf8mb4',
        'collation' => 'utf8mb4_unicode_ci',
        'prefix' => '',
        'strict' => true,
        'engine' => null,
    ],
    'landlord_database_connection_name' => 'tenant_manager',


// // STAGGING PROD
    'booking_base_uri' => env('BOOKING_BASE_URI', 'http://booking-service-dev:80'),
    'admin_base_uri' => env('ADMIN_BASE_URI', 'http://admin-service-dev:80'),
    'user_base_uri' => env('USER_BASE_URI', 'http://user-service-dev:3000'),

// //////////////////////////////////////LOCAL WITH DOMAINS
  // 'booking_base_uri' => env('BOOKING_BASE_URI', 'http://localhost:3003'),
  // 'admin_base_uri' => env('ADMIN_BASE_URI', 'http://localhost:3002'),
  // 'user_base_uri' => env('USER_BASE_URI', 'http://localhost:3001'),
];