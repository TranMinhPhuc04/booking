<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;

it('converts html to pdf and uploads it', function () {
    $response = $this->postJson('/api/html-to-pdf', [
        'html' => '<h1>Hello Đại vương</h1><p>Đây là file PDF test.</p>',
    ]);

    $response->assertStatus(200);
    $response->assertJsonStructure(['url']);

    $this->assertStringContainsString('.pdf', $response->json('url'));
});
