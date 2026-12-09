<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class TestVStorageConnection extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:test-v-storage-connection';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Command description';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('⏳ Đang upload ảnh biên lai...');

        try {
            // Test connection first
            $client = new \Aws\S3\S3Client([
                'version' => 'latest',
                'region' => env('VSTORAGE_REGION'),
                'endpoint' => env('VSTORAGE_ENDPOINT'),
                'credentials' => [
                    'key' => env('VSTORAGE_ACCESS_KEY'),
                    'secret' => env('VSTORAGE_SECRET_KEY'),
                ],
                'use_path_style_endpoint' => false,
                'http' => ['verify' => false]
            ]);

            // Verify bucket exists and is accessible
            $bucketExists = $client->doesBucketExist(env('VSTORAGE_BUCKET'));
            $this->info('Bucket exists: ' . ($bucketExists ? 'YES' : 'NO'));

            if (!$bucketExists) {
                throw new \Exception('Bucket does not exist or no access');
            }

            // Test with a simple text file first
            $testUpload = $client->putObject([
                'Bucket' => env('VSTORAGE_BUCKET'),
                'Key' => 'test.txt',
                'Body' => 'Test content',
                'ACL' => 'public-read'
            ]);

            $this->info('Simple file upload test: SUCCESS');
            $this->info('Test file URL: ' . $testUpload['ObjectURL']);

            // Now try the image upload
            $base64String = 'data:image/jpeg;base64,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';

            if (!str_contains($base64String, ',')) {
                throw new \Exception('❌ Base64 input không hợp lệ.');
            }

            [$meta, $data] = explode(',', $base64String);
            $this->info("🔍 Meta data: $meta");

            if (!preg_match('/data:image\/(\w+);base64/', $meta, $matches)) {
                throw new \Exception('❌ Không thể nhận diện loại ảnh.');
            }

            $extension = $matches[1];
            $this->info("🧾 Extension detect: .$extension");

            $fileContent = base64_decode($data);
            if ($fileContent === false) {
                throw new \Exception('❌ Không thể decode dữ liệu base64.');
            }

            if (empty($fileContent)) {
                throw new \Exception('❌ Decoded file content is empty');
            }

            $filename = 'receipt-' . now()->timestamp . '.' . $extension;
            $this->info("📁 File path dự kiến: $filename");

            // Try direct S3 client upload
            $result = $client->putObject([
                'Bucket' => env('VSTORAGE_BUCKET'),
                'Key' => $filename,
                'Body' => $fileContent,
                'ContentType' => 'image/jpeg',
                'ACL' => 'public-read'
            ]);

            $this->info("✅ Upload thành công! Truy cập file tại: " . $result['ObjectURL']);
        } catch (\Throwable $e) {
            $this->error('💥 Upload thất bại: ' . $e->getMessage());
            $this->error('📜 Stack trace: ' . $e->getTraceAsString());

            // Additional debug for S3 errors
            if ($e instanceof \Aws\S3\Exception\S3Exception) {
                $this->error('S3 Error Details:');
                $this->error('Status Code: ' . $e->getStatusCode());
                $this->error('Error Code: ' . $e->getAwsErrorCode());
                $this->error('Error Type: ' . $e->getAwsErrorType());
                $this->error('Request ID: ' . $e->getAwsRequestId());
            }
        }
    }
}