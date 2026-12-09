<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Exception;
use Aws\S3\S3Client;

class ImageUploadService
{
    public function uploadFile(UploadedFile $file, string $folder = 'uploads'): string
    {
        try {
            // Validate file
            if (!$file->isValid()) {
                throw new Exception('File upload không hợp lệ');
            }

            // Generate filename
            $extension = $file->getClientOriginalExtension();
            $filename = rtrim($folder, '/') . '/' . Str::uuid() . '.' . $extension;
            $fileContent = fopen($file->getRealPath(), 'r');

            // Get S3 client instance for direct access
            $s3Client = $this->getS3Client();

            // Upload with proper content type and public access
            $result = $s3Client->putObject([
                'Bucket' => config('filesystems.disks.s3.bucket', env('AWS_BUCKET')),
                'Key' => $filename,
                'Body' => $fileContent,
                'ACL' => 'public-read',
                'ContentType' => $file->getMimeType(),
                'ContentLength' => $file->getSize()
            ]);

            // Close file handle
            if (is_resource($fileContent)) {
                fclose($fileContent);
            }

            // Return public URL (using AWS S3 format)
            return $this->generateAwsS3Url($filename);
        } catch (Exception $e) {
            Log::error('Lỗi khi tải file lên S3: ' . $e->getMessage(), [
                'exception' => $e,
                'file' => $file->getClientOriginalName(),
                'folder' => $folder
            ]);

            throw new Exception('Lỗi khi tải file lên S3: ' . $e->getMessage());
        }
    }

    /**
     * Get configured S3 client instance
     */
    protected function getS3Client(): S3Client
    {
        $config = [
            'version' => 'latest',
            'region' => config('filesystems.disks.s3.region', env('AWS_DEFAULT_REGION', 'ap-southeast-1')),
            'credentials' => [
                'key' => config('filesystems.disks.s3.key', env('AWS_ACCESS_KEY_ID')),
                'secret' => config('filesystems.disks.s3.secret', env('AWS_SECRET_ACCESS_KEY')),
            ],
            'use_path_style_endpoint' => config('filesystems.disks.s3.use_path_style_endpoint', env('AWS_USE_PATH_STYLE_ENDPOINT', false)),
        ];

        // Add endpoint if configured (for custom S3-compatible services like VNG Cloud)
        $endpoint = config('filesystems.disks.s3.endpoint', env('AWS_ENDPOINT'));
        if ($endpoint) {
            $config['endpoint'] = $endpoint;
            // Usually need path-style for custom endpoints
            $config['use_path_style_endpoint'] = true;
        }

        return new S3Client($config);
    }

    /**
     * Generate AWS S3 Storage URL
     */
    protected function generateAwsS3Url(string $filename): string
    {
        $bucket = config('filesystems.disks.s3.bucket', env('AWS_BUCKET'));
        $region = config('filesystems.disks.s3.region', env('AWS_DEFAULT_REGION', 'ap-southeast-1'));
        $endpoint = config('filesystems.disks.s3.endpoint', env('AWS_ENDPOINT'));

        // If custom endpoint is provided (like VNG Cloud)
        if ($endpoint) {
            // Check if endpoint already contains bucket name
            if (str_contains($endpoint, $bucket)) {
                return rtrim($endpoint, '/') . '/' . ltrim($filename, '/');
            }
            // Otherwise, append bucket and filename
            return rtrim($endpoint, '/') . '/' . $bucket . '/' . ltrim($filename, '/');
        }

        // Standard AWS S3 URL format
        return sprintf(
            'https://%s.s3.%s.amazonaws.com/%s',
            $bucket,
            $region,
            ltrim($filename, '/')
        );
    }
}

