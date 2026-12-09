<?php
namespace App\Services;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Exception;
use Mpdf\Mpdf;
use Aws\S3\S3Client;
use Illuminate\Support\Facades\Log;
class HtmlToPdfUploadService
{
public function convertHtmlAndUpload(string $html, string $folder = 'pdfs'): string
{
      try {
        // 1. Sanitize HTML: loại bỏ class & style dư thừa
        $html = preg_replace('/\sclass="[^"]*"/', '', $html);
        $html = preg_replace('/\sstyle="[^"]*"/', '', $html);

        // 2. Chuẩn bị đường dẫn
        $filename  = Str::uuid() . '.pdf';
        $cloudPath = trim($folder, '/') . '/' . $filename;
        $localPath = storage_path("app/temp_pdfs/{$filename}");
        if (!file_exists(dirname($localPath))) {
            mkdir(dirname($localPath), 0755, true);
        }

        // 3. Khởi tạo mPDF
        $mpdf = new Mpdf(['tempDir' => storage_path('app/mpdf-temp')]);

        // 4. Tạm chặn PHP notices (E_NOTICE) trong phạm vi WriteHTML
        $prevHandler = set_error_handler(function ($errno, $errstr, $errfile, $errline) {
            // Bỏ qua notices, chuyển lại cho handler mặc định những error khác
            return $errno === E_NOTICE;
        });

        $mpdf->WriteHTML($html);

        // Khôi phục handler cũ
        restore_error_handler();

        // 5. Xuất file PDF
        $mpdf->Output($localPath, 'F');

        // 6. Upload lên S3
        $this->getS3Client()->putObject([
            'Bucket'      => config('app.aws_bucket', 's3-komo-dev'),
            'Key'         => $cloudPath,
            'SourceFile'  => $localPath,
            'ACL'         => 'public-read',
            'ContentType' => 'application/pdf',
        ]);

        // 7. Xóa file tạm
        if (file_exists($localPath)) {
            unlink($localPath);
        }

        return $this->generateAwsS3Url($cloudPath);

    } catch (\Throwable $e) {
        // Log chi tiết để debug nếu vẫn có lỗi
        Log::error('convertHtmlAndUpload error', [
            'message'      => $e->getMessage(),
            'exception'    => get_class($e),
            'file'         => $e->getFile(),
            'line'         => $e->getLine(),
            'trace'        => $e->getTraceAsString(),
            'html_length'  => strlen($html),
        ]);
        throw new \Exception('Lỗi khi convert HTML sang PDF: ' . $e->getMessage());
    }
}
 public function convertBase64ToPngAndUpload(string $base64, string $folder = 'images'): string
    {
        try {
            // 1. Tách header nếu có
            if (preg_match('/^data:image\/(\w+);base64,/', $base64, $match)) {
                $ext    = strtolower($match[1]) === 'jpeg' ? 'jpg' : strtolower($match[1]);
                $base64 = substr($base64, strpos($base64, ',') + 1);
            } else {
                // mặc định png
                $ext = 'png';
            }

            // 2. Decode Base64
            $binary = base64_decode($base64);
            if ($binary === false) {
                throw new Exception('Base64 decode failed');
            }

            // 3. Sinh tên file và path lên S3
            $filename  = Str::uuid() . '.' . $ext;
            $cloudPath = trim($folder, '/') . '/' . $filename;

            // 4. Upload trực tiếp binary lên S3
            $this->getS3Client()->putObject([
                'Bucket'      => config('app.aws_bucket', 's3-komo-dev'),
                'Key'         => $cloudPath,
                'Body'        => $binary,
                'ACL'         => 'public-read',
                'ContentType' => 'image/' . $ext,
            ]);

            // 5. Trả URL public
            return $this->generateAwsS3Url($cloudPath);

        } catch (\Throwable $e) {
            Log::error('convertBase64ToPngAndUpload error', [
                'message'   => $e->getMessage(),
                'exception' => get_class($e),
                'file'      => $e->getFile(),
                'line'      => $e->getLine(),
                'trace'     => $e->getTraceAsString(),
                'b64_length'=> strlen($base64),
            ]);
            throw new Exception('Lỗi khi upload ảnh từ Base64: ' . $e->getMessage());
        }
    }
    protected function getS3Client(): S3Client
    {
        return new S3Client([
            'version'                 => 'latest',
            'region'                  => config('app.aws_region', 'us-east-1'),
            'credentials'             => [
                'key'    => config('app.aws_access_key_id'),
                'secret' => config('app.aws_secret_access_key'),
            ],
            'use_path_style_endpoint' => false,
        ]);
    }

    protected function generateAwsS3Url(string $path): string
    {
        $bucket = config('app.aws_bucket', 'komo-dev');
        $region = config('app.aws_region', 'ap-southeast-1');

        // Standard AWS S3 URL format
        return sprintf(
            'https://%s.s3.%s.amazonaws.com/%s',
            $bucket,
            $region,
            ltrim($path, '/')
        );
    }
}
