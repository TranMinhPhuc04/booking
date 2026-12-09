<?php 
namespace App\Services;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Exception;
use Illuminate\Support\Facades\Log;
use Aws\S3\S3Client;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\ServiceBookingExport;

class ExcelExportUploadService
{
    public function exportAndUpload(array $data, string $folder = 'exports'): string
    {
        try {
            $filename = Str::uuid() . '.xlsx';
            $localPath = storage_path("app/temp_excel/{$filename}");
            $cloudPath = trim($folder, '/') . '/' . $filename;

            // 1. Đảm bảo thư mục temp_excel tồn tại
            if (!file_exists(dirname($localPath))) {
                mkdir(dirname($localPath), 0755, true);
            }

            // 2. Tạo Excel file sử dụng phương thức fallback trực tiếp
            $this->createExcelFileAlternative($data, $localPath);

            // 3. Kiểm tra file đã được tạo
            if (!file_exists($localPath)) {
                Log::error('File not created at: ' . $localPath);
                throw new Exception('Không thể tạo file Excel local tại: ' . $localPath);
            }

            $fileSize = filesize($localPath);
            if ($fileSize === 0) {
                throw new Exception('File Excel được tạo nhưng rỗng (0 bytes)');
            }

            Log::info('Excel file created successfully', [
                'path' => $localPath,
                'size' => $fileSize
            ]);

            // 4. Upload lên S3/VNG Cloud
            $this->getS3Client()->putObject([
                'Bucket'      => config('filesystems.disks.vstorage.bucket'),
                'Key'         => $cloudPath,
                'SourceFile'  => $localPath,
                'ACL'         => 'public-read',
                'ContentType' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ]);

            // 5. Xoá file local
            if (file_exists($localPath)) {
                unlink($localPath);
            }

            // 6. Trả URL public
            return $this->generateVngCloudUrl($cloudPath);

        } catch (Exception $e) {
            Log::error('Excel Export Error: ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
                'data_count' => count($data)
            ]);

            // Cleanup file local nếu có
            if (isset($localPath) && file_exists($localPath)) {
                unlink($localPath);
            }

            throw new Exception('Lỗi khi export Excel: ' . $e->getMessage());
        }
    }

    /**
     * Tạo Excel file từ dữ liệu array sử dụng ServiceBookingExport
     */
    protected function createExcelFile(array $data, string $filePath): void
    {
        try {
            // Phương thức chính
            $relativePath = str_replace(storage_path('app/'), '', $filePath);
            Excel::store(new ServiceBookingExport($data), $relativePath, 'local');
        } catch (Exception $e) {
            // Fallback: sử dụng phương thức khác nếu cần
            Log::warning('Primary Excel creation method failed, trying alternative: ' . $e->getMessage());
            $this->createExcelFileAlternative($data, $filePath);
        }
    }

    /**
     * Phương thức tạo Excel file thay thế
     */
    protected function createExcelFileAlternative(array $data, string $filePath): void
    {
        try {
            Log::info('Creating Excel file using PhpSpreadsheet', [
                'filePath' => $filePath,
                'dataCount' => count($data)
            ]);
            
            // Kiểm tra cấu trúc dữ liệu
            if (empty($data)) {
                Log::warning('Data is empty, creating empty Excel file');
                $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
                $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
                $writer->save($filePath);
                return;
            }
            
            // Reset array keys để đảm bảo có index 0
            $data = array_values($data);
            
            // Log dữ liệu để debug
            if (!empty($data) && isset($data[0])) {
                Log::info('First row data sample:', [
                    'firstRow' => $data[0],
                    'firstRowKeys' => is_array($data[0]) ? array_keys($data[0]) : []
                ]);
            }
            
            // Tạo file Excel trực tiếp bằng PhpSpreadsheet
            $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();
            
            // Thêm headers - kiểm tra lại sau khi reset keys
            if (empty($data) || !isset($data[0])) {
                Log::error('Data is empty or missing first row after reset', [
                    'dataCount' => count($data),
                    'dataType' => gettype($data)
                ]);
                throw new Exception('Dữ liệu không hợp lệ: không có dữ liệu để export');
            }
            
            $firstRow = $data[0];
            if (!is_array($firstRow)) {
                Log::error('First row is not an array', ['firstRow' => $firstRow]);
                throw new Exception('Dữ liệu không đúng định dạng: row đầu tiên không phải array');
            }
            
            $headers = array_keys($firstRow);
            Log::info('Adding headers to Excel', ['headers' => $headers, 'headerCount' => count($headers)]);
            
            // Tìm index của cột "Total Spent" để format
            $totalSpentColIndex = null;
            foreach ($headers as $colIndex => $header) {
                $sheet->setCellValueByColumnAndRow((int)$colIndex + 1, 1, $header);
                if ($header === 'Total Spent') {
                    $totalSpentColIndex = $colIndex;
                }
            }
            
            // Thêm dữ liệu
            foreach ($data as $rowIndex => $row) {
                if (!is_array($row)) {
                    Log::warning('Skipping non-array row', ['rowIndex' => $rowIndex, 'row' => $row]);
                    continue;
                }
                
                // Log chi tiết row đầu tiên để debug
                if ($rowIndex === 0) {
                    Log::info('Processing first row:', [
                        'row' => $row,
                        'rowKeys' => array_keys($row),
                        'rowValues' => array_values($row)
                    ]);
                }
                
                // Sử dụng array_values để lấy giá trị theo thứ tự
                $rowValues = array_values($row);
                foreach ($rowValues as $colIndex => $value) {
                    // Đảm bảo value không bị null
                    $cellValue = $value ?? '';
                    $cell = $sheet->getCellByColumnAndRow((int)$colIndex + 1, (int)$rowIndex + 2);
                    $cell->setValue($cellValue);
                    
                    // Format cột "Total Spent" là number với 2 chữ số thập phân
                    if ($colIndex === $totalSpentColIndex && $totalSpentColIndex !== null) {
                        // Remove comma from value để convert to number
                        $numericValue = str_replace(',', '', $cellValue);
                        if (is_numeric($numericValue)) {
                            $cell->setValue((float)$numericValue);
                            $cell->getStyle()->getNumberFormat()->setFormatCode('#,##0.00');
                        }
                    }
                    
                    // Log chi tiết cho cột đầu tiên của row đầu tiên
                    if ($rowIndex === 0 && $colIndex === 0) {
                        Log::info('First cell details:', [
                            'colIndex' => $colIndex,
                            'value' => $value,
                            'cellValue' => $cellValue,
                            'excelCol' => (int)$colIndex + 1,
                            'excelRow' => (int)$rowIndex + 2
                        ]);
                    }
                }
                
                // Log mỗi 10 rows để kiểm tra
                if ($rowIndex % 10 == 0) {
                    Log::info("Processed row {$rowIndex}", [
                        'rowData' => $row,
                        'rowValues' => $rowValues,
                        'rowKeys' => array_keys($row)
                    ]);
                }
            }
            
            Log::info('Excel content prepared, saving file...');
            
            // Tạo writer và lưu file
            $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
            $writer->save($filePath);
            
            Log::info('Excel file saved successfully', [
                'filePath' => $filePath,
                'fileExists' => file_exists($filePath),
                'fileSize' => file_exists($filePath) ? filesize($filePath) : 'N/A'
            ]);
            
        } catch (Exception $e) {
            Log::error('Error creating Excel file with PhpSpreadsheet', [
                'error' => $e->getMessage(),
                'filePath' => $filePath,
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    /**
     * Tạo S3Client với cấu hình giống HtmlToPdfUploadService
     */
    protected function getS3Client(): S3Client
    {
        return new S3Client([
            'version'                 => 'latest',
            'region'                  => config('filesystems.disks.vstorage.region'),
            'endpoint'                => config('filesystems.disks.vstorage.endpoint'),
            'credentials'             => [
                'key'    => config('filesystems.disks.vstorage.key'),
                'secret' => config('filesystems.disks.vstorage.secret'),
            ],
            'use_path_style_endpoint' => config('filesystems.disks.vstorage.use_path_style_endpoint', false),
            'http'                    => ['verify' => false],
        ]);
    }

    /**
     * Generate VNG Cloud URL giống HtmlToPdfUploadService
     */
    protected function generateVngCloudUrl(string $path): string
    {
        $bucket   = config('filesystems.disks.vstorage.bucket');
        $region   = config('filesystems.disks.vstorage.region');
        $endpoint = config('filesystems.disks.vstorage.endpoint');

        if (str_contains($endpoint, $bucket)) {
            return rtrim($endpoint, '/') . '/' . ltrim($path, '/');
        }

        return sprintf(
            'https://%s.%s.vstorage.vngcloud.vn/%s',
            $bucket,
            $region,
            ltrim($path, '/')
        );
    }

    /**
     * Test kết nối VNG Cloud Storage
     */
    public function testVngCloudConnection(): bool
    {
        try {
            $testContent = 'test';
            $testPath = 'test/test.txt';
            
            $this->getS3Client()->putObject([
                'Bucket'      => config('filesystems.disks.vstorage.bucket'),
                'Key'         => $testPath,
                'Body'        => $testContent,
                'ACL'         => 'public-read',
                'ContentType' => 'text/plain',
            ]);
            
            // Xóa file test
            $this->getS3Client()->deleteObject([
                'Bucket' => config('filesystems.disks.vstorage.bucket'),
                'Key'    => $testPath,
            ]);
            
            return true;
        } catch (Exception $e) {
            Log::error('VNG Cloud connection test failed: ' . $e->getMessage());
            return false;
        }
    }
}
