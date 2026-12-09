<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Exception;
use Illuminate\Support\Facades\Log;
use Aws\S3\S3Client;

class ImageUploadService
{
    public function uploadFile(UploadedFile $file, string $folder = 'receipts'): string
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
                'Bucket' => config('app.aws_bucket', 's3-komo-dev'),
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
            Log::error('Lỗi khi tải file lên vStorage: ' . $e->getMessage(), [
                'exception' => $e,
                'file' => $file->getClientOriginalName(),
                'folder' => $folder
            ]);

            throw new Exception('Lỗi khi tải file lên vStorage: ' . $e->getMessage());
        }
    }

    /**
     * Get configured S3 client instance
     */
    protected function getS3Client(): S3Client
    {
        return new S3Client([
            'version' => 'latest',
            'region' => config('app.aws_region', 'us-east-1'),
            'credentials' => [
                'key' => config('app.aws_access_key_id'),
                'secret' => config('app.aws_secret_access_key'),
            ],
            'use_path_style_endpoint' => false,
        ]);
    }

    /**
     * Generate AWS S3 Storage URL
     */
    protected function generateAwsS3Url(string $filename): string
    {
        $bucket = config('app.aws_bucket', 'komo-dev');
        $region = config('app.aws_region', 'ap-southeast-1');

        // Standard AWS S3 URL format
        return sprintf(
            'https://%s.s3.%s.amazonaws.com/%s',
            $bucket,
            $region,
            ltrim($filename, '/')
        );
    }
}