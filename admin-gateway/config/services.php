<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'cloudflare' => [
        'api_token' => env('CF_API_TOKEN'),
        'zone_id' => env('CF_ZONE_ID'),
        'zone_name' => env('CF_ZONE_NAME', 'mykomo.co'),
        'default_ttl' => env('CF_DEFAULT_TTL', 120),
        'proxied' => env('CF_PROXIED', true),
    ],

    // Default NPM (fallback)
    'npm' => [
        'api_url' => env('NPM_API_URL', 'http://54.179.131.20:81'),
        'username' => env('NPM_USERNAME', 'admin@mykomo.dev'),
        'password' => env('NPM_PASSWORD', 'Komo2025!@#$'),
    ],

    // NPM per environment
    'npm_prod' => [
        'api_url' => env('NPM_API_URL_PROD', env('NPM_API_URL', 'http://54.179.131.20:81')),
        'username' => env('NPM_USERNAME_PROD', env('NPM_USERNAME', 'admin@mykomo.dev')),
        'password' => env('NPM_PASSWORD_PROD', env('NPM_PASSWORD', 'Komo2025!@#$')),
    ],
    'npm_staging' => [
        'api_url' => env('NPM_API_URL_STAGING', env('NPM_API_URL', 'http://54.179.131.20:81')),
        'username' => env('NPM_USERNAME_STAGING', env('NPM_USERNAME', 'admin@mykomo.dev')),
        'password' => env('NPM_PASSWORD_STAGING', env('NPM_PASSWORD', 'Komo2025!@#$')),
    ],

    'server' => [
        'ip' => env('SERVER_IP', '54.179.131.20'),
        'hostname' => env('SERVER_HOSTNAME', 'eds'), // Hostname nội bộ cho NPM
        'port' => env('SERVER_PORT', 10000),
    ],

];
