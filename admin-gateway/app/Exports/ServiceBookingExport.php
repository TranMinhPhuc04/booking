<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class ServiceBookingExport implements FromArray, WithHeadings, WithStyles
{
    protected array $data;

    public function __construct(array $data)
    {
        $this->data = $data;
    }

    public function array(): array
    {
        return $this->data;
    }

    public function headings(): array
    {
        // Tự động phát hiện headers từ dữ liệu đầu tiên
        if (empty($this->data)) {
            return [];
        }
        
        // Lấy keys từ row đầu tiên
        $firstRow = $this->data[0];
        if (is_array($firstRow)) {
            $headers = array_keys($firstRow);
            
            // Map headers để hiển thị đẹp hơn
            $headerMap = [
                'create_date' => 'Create Date',
                'scheduled_date' => 'Scheduled Date',
                'scheduled_time' => 'Scheduled Time',
                'client_name' => 'Client Name',
                'location' => 'Location',
                'treatment_name' => 'Treatment Name',
                'subtotal' => 'Subtotal',
                'discount' => 'Discount',
                'total' => 'Total',
                'deposit' => 'Deposit',
                'remaining' => 'Remaining',
                'payment_method' => 'Payment Method',
                'status' => 'Status',
                'id' => 'ID',
                'name' => 'Name',
                'phone' => 'Phone',
                'email' => 'Email',
                'therapist' => 'Therapist',
                'service' => 'Service',
                'from_time' => 'From Time',
                'to_time' => 'To Time',
                'price' => 'Price',
                'service_booking_code' => 'Service Booking Code',
                'created_date' => 'Created Date',
                'cancel_reason' => 'Cancel Reason',
            ];
            
            return array_map(function($header) use ($headerMap) {
                return $headerMap[$header] ?? ucfirst(str_replace('_', ' ', $header));
            }, $headers);
        }
        
        // Fallback headers mặc định nếu cần
        return [
            'Booking Code',
            'Customer Name',
            'Phone',
            'Email',
            'Therapist',
            'Service',
            'Location',
            'From Time',
            'To Time',
            'Status',
            'Price',
            'Service Booking Code',
            'Created Date',
        ];
    }

    public function styles(Worksheet $sheet)
    {
        return [
            // Style the first row as bold text
            1 => ['font' => ['bold' => true]],
        ];
    }
}
