<?php

namespace App\Models;

use Eds\EdsPackage\Traits\TenantScoped;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class BookingStatusHistory extends Model
{
    use HasFactory, HasUuids, TenantScoped;

    // Disable auto-increment for UUID
    public $incrementing = false;
    protected $keyType = 'string';
    
    protected $fillable = [
        'booking_id',
        'booking_code',
        'service_booking_id',
        'transaction_id',
        'previous_status',
        'new_status',
        'note',
        'created_by_admin_id',
    ];

    /**
     * Tạo note mô tả các thay đổi chi tiết
     */
    public static function generateUpdateNote(array $oldData, array $newData, string $updatedBy): string
    {
        // Mapping from incoming field names to output keys in note JSON
        $keyMap = [
            'from_time' => 'start_time',
            'to_time' => 'end_time',
            'discount_amount' => 'discount_amount',
            'deposit_amount' => 'deposit_amount',
            'therapist_id' => 'therapist',
            'service_id' => 'service_name',
            'created_by_employee_id' => 'created_by',
        ];

        // Build set of all fields to check
        $allFields = array_unique(array_merge(array_keys($oldData), array_keys($newData)));
        $changesAssoc = [];

        $updatedByFinal = $updatedBy;
        $creatorOldName = null;
        $creatorNewName = null;
        // Track deposit/discount changes for optional updated_by enrichment
        $depositChange = null;   // formatted "old → new"
        $discountChange = null;  // formatted "old → new"

        foreach ($allFields as $field) {
            // Chỉ xử lý các field mà newData có gửi lên rõ ràng
            if (!array_key_exists($field, $newData)) {
                continue;
            }
            $oldVal = $oldData[$field] ?? null;
            $newVal = $newData[$field] ?? null;

            if (!self::valuesAreDifferent($oldVal, $newVal)) {
                continue;
            }

            $outKey = $keyMap[$field] ?? $field;

            // Special cases for arrays/objects
            if ($field === 'booking') {
                $changesAssoc['booking'] = self::formatObjectSummary($oldVal) . ' → ' . self::formatObjectSummary($newVal);
                continue;
            }

            if ($field === 'service' || $field === 'service_object') {
                $changesAssoc['service_object'] = self::formatObjectSummary($oldVal) . ' → ' . self::formatObjectSummary($newVal);
                continue;
            }

            // Humanize therapist and service by name
            if ($field === 'therapist_id') {
                $oldName = self::formatFieldValue('therapist_id', $oldVal);
                $newName = self::formatFieldValue('therapist_id', $newVal);
                $changesAssoc['therapist_changed'] = $oldName . ' → ' . $newName;
                continue;
            }
            if ($field === 'service_id') {
                $oldName = self::formatFieldValue('service_id', $oldVal);
                $newName = self::formatFieldValue('service_id', $newVal);
                $changesAssoc['service_changed'] = $oldName . ' → ' . $newName;
                continue;
            }

            if ($field === 'created_by_employee_id') {
                $oldName = self::formatFieldValue('created_by_employee_id', $oldVal);
                $newName = self::formatFieldValue('created_by_employee_id', $newVal);
                $changesAssoc['created_by_changed'] = $oldName . ' → ' . $newName;
                $creatorOldName = $oldName;
                $creatorNewName = $newName;
                continue;
            }

            // Monetary fields format without currency - dùng key riêng biệt
            if (in_array($field, ['price','discount_amount','deposit_amount','total_bill','balance','voucher_price','stripe_card_fee','stripe_aferpay_fee','paid_amount','subtotal_after_discount'], true)) {
                $oldFormatted = number_format(self::normalizeAmount($oldVal), 0, ',', '.');
                $newFormatted = number_format(self::normalizeAmount($newVal), 0, ',', '.');
                
                // Dùng key riêng biệt cho từng loại tiền
                $moneyKeyMap = [
                    'price' => 'service_price',
                    'discount_amount' => 'discount_amount',
                    'deposit_amount' => 'deposit_amount', 
                    'total_bill' => 'total_bill',
                    'balance' => 'balance',
                    'voucher_price' => 'voucher_amount',
                    'subtotal_after_discount' => 'subtotal_after_discount'
                ];
                
                $moneyKey = $moneyKeyMap[$field] ?? $field;
                $changesAssoc[$moneyKey] = $oldFormatted . ' → ' . $newFormatted;

                // Store to enrich updated_by later
                if ($field === 'deposit_amount') {
                    $depositChange = $oldFormatted . ' → ' . $newFormatted;
                } elseif ($field === 'discount_amount') {
                    $discountChange = $oldFormatted . ' → ' . $newFormatted;
                }

                continue;
            }

            // Date/time humanization for specific fields - dùng key riêng biệt
            if (in_array($field, ['from_time','to_time','appointment_time'], true)) {
                $oldFormatted = $oldVal ? \Carbon\Carbon::parse($oldVal)->format('d/m/Y H:i') : 'None';
                $newFormatted = $newVal ? \Carbon\Carbon::parse($newVal)->format('d/m/Y H:i') : 'None';
                
                // Dùng key riêng biệt cho từng loại thời gian
                $timeKeyMap = [
                    'from_time' => 'start_time',
                    'to_time' => 'end_time',
                    'appointment_time' => 'appointment_time'
                ];
                
                $timeKey = $timeKeyMap[$field] ?? $field;
                $changesAssoc[$timeKey] = $oldFormatted . ' → ' . $newFormatted;
                continue;
            }

            // Default string rendering; booleans to 0/1? Keep as true/false text is fine
            $oldFormatted = self::formatFieldValue($field, $oldVal);
            $newFormatted = self::formatFieldValue($field, $newVal);
            $changesAssoc[$outKey] = $oldFormatted . ' → ' . $newFormatted;
        }

        // Status changed arrow style from status_request
        if (array_key_exists('status_request', $oldData) || array_key_exists('status_request', $newData)) {
            $oldStatus = $oldData['status_request'] ?? null;
            $newStatus = $newData['status_request'] ?? ($oldData['status_request'] ?? null);
            $arrow = self::getStatusChangedArrow($oldStatus, $newStatus);
            if ($arrow !== null) {
                $changesAssoc['status_changed'] = $arrow;
            }
        }

        // If creator changed and updated_by is not a detailed sentence, enrich it
        if ($creatorOldName !== null && $creatorNewName !== null) {
            $updatedByTrim = trim((string) $updatedByFinal);
            $hasDetailed = stripos($updatedByTrim, 'creator') !== false;
            if (!$hasDetailed) {
                $userPrefix = $updatedByTrim !== '' ? ($updatedByTrim . ' ') : '';
                $updatedByFinal = $userPrefix . 'changed creator from ' . $creatorOldName . ' to ' . $creatorNewName;
            }
        }

        // Enrich updated_by for deposit/discount changes if FE chưa gửi chi tiết
        $updatedByTrim2 = trim((string) $updatedByFinal);
        $details = [];
        if ($depositChange !== null && stripos($updatedByTrim2, 'deposit') === false) {
            $details[] = 'changed deposit from ' . str_replace(' → ', ' to ', $depositChange);
        }
        if ($discountChange !== null && stripos($updatedByTrim2, 'discount') === false) {
            $details[] = 'changed discount from ' . str_replace(' → ', ' to ', $discountChange);
        }
        if (!empty($details)) {
            $prefix = $updatedByTrim2 !== '' ? ($updatedByTrim2 . ' ') : '';
            $updatedByFinal = $prefix . implode('; ', $details);
        }

        $payload = [
            'updated_by' => $updatedByFinal,
            'changes' => $changesAssoc,
        ];

        return json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    private static function valuesAreDifferent($a, $b): bool
    {
        // Normalize numerics and datetimes for comparison
        if (self::isDateLike($a) && self::isDateLike($b)) {
            return (string) strtotime((string) $a) !== (string) strtotime((string) $b);
        }
        if (is_numeric($a) && is_numeric($b)) {
            return (float) $a !== (float) $b;
        }
        return ($a !== $b);
    }

    private static function isDateLike($v): bool
    {
        if ($v === null || $v === '') return false;
        try {
            return (bool) strtotime((string) $v);
        } catch (\Throwable $e) {
            return false;
        }
    }

    /**
     * Chuẩn hoá số tiền từ mọi định dạng (có thể kèm ký hiệu tiền tệ) về float
     */
    private static function normalizeAmount($value): float
    {
        if ($value === null || $value === '') {
            return 0.0;
        }
        if (is_numeric($value)) {
            return (float) $value;
        }
        // Loại bỏ mọi ký tự không phải chữ số, dấu chấm hoặc dấu phẩy
        $str = (string) $value;
        $str = preg_replace('/[^0-9,\.]/u', '', $str);
        // Nếu có cả dấu phẩy và chấm, ưu tiên chấm là phần thập phân
        if (strpos($str, ',') !== false && strpos($str, '.') !== false) {
            // Xoá dấu phẩy (thường là ngăn cách hàng nghìn), giữ dấu chấm
            $str = str_replace(',', '', $str);
        } else {
            // Chỉ có dấu phẩy: coi là dấu thập phân -> đổi sang chấm
            $str = str_replace(',', '.', $str);
        }
        return is_numeric($str) ? (float) $str : 0.0;
    }

    /**
     * Lấy nhãn hiển thị cho các field
     */
    private static function getFieldLabels(): array
    {
        return [
            'status_request' => 'Status',
            'therapist_id' => 'Therapist',
            'service_id' => 'Service',
            'price' => 'Price',
            'from_time' => 'Start Time',
            'to_time' => 'End Time',
            'booking_note' => 'Note',
            'instructions' => 'Instructions',
            'cancel_reason' => 'Cancel Reason',
            'discount_amount' => 'Discount',
            'deposit_amount' => 'Deposit',
            'updated_by' => 'Updated By',
            // Booking-level common fields (if provided in payload)
            'total_bill' => 'Total Bill',
            'balance' => 'Balance',
            'voucher_price' => 'Voucher Amount',
            'payment_status' => 'Payment Status',
            'payment_method' => 'Payment Method',
            'appointment_time' => 'Appointment Time',
            'booking_code' => 'Booking Code',
            'stripe_card_fee' => 'Stripe Card Fee',
            'stripe_aferpay_fee' => 'Stripe Afterpay Fee',
            'paid_amount' => 'Paid Amount',
            'subtotal_after_discount' => 'Service Subtotal',
        ];
    }

    /**
     * Format giá trị field để hiển thị
     */
    private static function formatFieldValue(string $field, $value): string
    {
        // Handle arrays/objects safely
        if (is_array($value) || is_object($value)) {
            return self::formatObjectSummary($value);
        }
        if (is_bool($value)) {
            return $value ? 'true' : 'false';
        }
        if ($value === null) {
            return 'None';
        }
        
        switch ($field) {
            case 'price':
            case 'discount_amount':
            case 'deposit_amount':
            case 'total_bill':
            case 'balance':
            case 'voucher_price':
            case 'stripe_card_fee':
            case 'stripe_aferpay_fee':
            case 'paid_amount':
            case 'subtotal_after_discount':
                return number_format(self::normalizeAmount($value), 0, ',', '.');
                
            case 'from_time':
            case 'to_time':
            case 'appointment_time':
                return $value ? \Carbon\Carbon::parse($value)->format('d/m/Y H:i') : 'None';
                
            case 'therapist_id':
                if ($value) {
                    // Dùng EmployeeProfile để tôn trọng soft-delete
                    $therapist = \App\Models\EmployeeProfile::whereNull('deleted_at')->find($value);
                    return $therapist ? "{$therapist->first_name} {$therapist->last_name}" : "ID: {$value}";
                }
                return 'None';
                
            case 'service_id':
                if ($value) {
                    // Tôn trọng soft-delete
                    $service = \App\Models\Service::whereNull('deleted_at')->find($value);
                    return $service ? $service->name : "ID: {$value}";
                }
                return 'None';

            case 'created_by_employee_id':
                if ($value) {
                    // Map sang tên người tạo: ưu tiên EmployeeProfile (tôn trọng soft-delete), fallback Admin
                    $creatorEmp = \App\Models\EmployeeProfile::whereNull('deleted_at')->find($value);
                    if ($creatorEmp) {
                        $fullName = trim(($creatorEmp->first_name ?? '').' '.($creatorEmp->last_name ?? ''));
                        return $fullName !== '' ? $fullName : "Employee ID: {$value}";
                    }
                    if ($admin = \App\Models\Admin::find($value)) {
                        return $admin->name ?: "Admin ID: {$value}";
                    }
                    return "ID: {$value}";
                }
                return 'None';
                
            case 'status_request':
                return $value ?: 'None';
                
            default:
                return (string) $value;
        }
    }

    /**
     * Lấy note cho thay đổi status
     */
    private static function getStatusChangeNote(?string $oldStatus, string $newStatus): ?string
    {
        if (!$oldStatus) {
            return "Status set to: {$newStatus}";
        }
        
        
        $statusLabels = [
            'Pending' => 'Pending',
            'Approved' => 'Approved',
            'Rejected' => 'Rejected',
            'Cancelled' => 'Cancelled',
            'AnyTherapist' => 'Any Therapist',
            'InService' => 'In Service',
            'Completed' => 'Completed',
            'WaitingPayment' => 'Waiting Payment',
            'Undentified' => 'Unidentified',
            'Expired' => 'Expired',
            'PartialPaid' => 'Partial Paid',
            'Done' => 'Done',
        ];
        
        $oldLabel = $statusLabels[$oldStatus] ?? $oldStatus;
        $newLabel = $statusLabels[$newStatus] ?? $newStatus;
        
        return "Status changed from {$oldLabel} to {$newLabel}";
    }

    private static function getStatusChangedArrow(?string $oldStatus, ?string $newStatus): ?string
    {
        if ($newStatus === null) {
            return null;
        }
        $statusLabels = [
            'Pending' => 'Pending',
            'Approved' => 'Approved',
            'Rejected' => 'Rejected',
            'Cancelled' => 'Cancelled',
            'AnyTherapist' => 'Any Therapist',
            'InService' => 'In Service',
            'Completed' => 'Completed',
            'WaitingPayment' => 'Waiting Payment',
            'Undentified' => 'Unidentified',
            'Expired' => 'Expired',
            'PartialPaid' => 'Partial Paid',
            'Done' => 'Done',
        ];
        $oldLabel = $statusLabels[$oldStatus] ?? ($oldStatus ?? '');
        $newLabel = $statusLabels[$newStatus] ?? $newStatus;
        if ($oldLabel === '') {
            return $newLabel;
        }
        return $oldLabel . ' → ' . $newLabel;
    }

    /**
     * Lấy note cho thay đổi thời gian
     */
    private static function getTimeChangeNote(array $oldData, array $newData): ?string
    {
        $timeChanges = [];
        
        if (isset($newData['from_time']) && isset($oldData['from_time']) && $oldData['from_time'] != $newData['from_time']) {
            $oldTime = \Carbon\Carbon::parse($oldData['from_time'])->format('d/m/Y H:i');
            $newTime = \Carbon\Carbon::parse($newData['from_time'])->format('d/m/Y H:i');
            $timeChanges[] = "Start time: {$oldTime} → {$newTime}";
        }
        
        if (isset($newData['to_time']) && isset($oldData['to_time']) && $oldData['to_time'] != $newData['to_time']) {
            $oldTime = \Carbon\Carbon::parse($oldData['to_time'])->format('d/m/Y H:i');
            $newTime = \Carbon\Carbon::parse($newData['to_time'])->format('d/m/Y H:i');
            $timeChanges[] = "End time: {$oldTime} → {$newTime}";
        }
        
        return !empty($timeChanges) ? implode(', ', $timeChanges) : null;
    }

    /**
     * Lấy note cho thay đổi giá
     */
    private static function getPriceChangeNote(array $oldData, array $newData): ?string
    {
        $priceChanges = [];
        
        if (isset($newData['price']) && isset($oldData['price']) && $oldData['price'] != $newData['price']) {
            $oldPrice = number_format(self::normalizeAmount($oldData['price']), 0, ',', '.');
            $newPrice = number_format(self::normalizeAmount($newData['price']), 0, ',', '.');
            $priceChanges[] = "Price: {$oldPrice} → {$newPrice}";
        }
        
        if (isset($newData['discount_amount']) && isset($oldData['discount_amount']) && $oldData['discount_amount'] != $newData['discount_amount']) {
            $oldDiscount = number_format(self::normalizeAmount($oldData['discount_amount']), 0, ',', '.');
            $newDiscount = number_format(self::normalizeAmount($newData['discount_amount']), 0, ',', '.');
            $priceChanges[] = "Discount: {$oldDiscount} → {$newDiscount}";
        }
        
        return !empty($priceChanges) ? implode(', ', $priceChanges) : null;
    }

    /**
     * Lấy note cho thay đổi therapist
     */
    private static function getTherapistChangeNote(array $oldData, array $newData): ?string
    {
        if (!isset($newData['therapist_id']) || !isset($oldData['therapist_id']) || $oldData['therapist_id'] == $newData['therapist_id']) {
            return null;
        }
        
        $oldTherapist = null;
        $newTherapist = null;
        
        if ($oldData['therapist_id']) {
            $oldTherapist = \App\Models\EmployeeProfile::whereNull('deleted_at')->find($oldData['therapist_id']);
        }
        
        if ($newData['therapist_id']) {
            $newTherapist = \App\Models\EmployeeProfile::whereNull('deleted_at')->find($newData['therapist_id']);
        }
        
        $oldName = $oldTherapist ? "{$oldTherapist->first_name} {$oldTherapist->last_name}" : 'None';
        $newName = $newTherapist ? "{$newTherapist->first_name} {$newTherapist->last_name}" : 'None';
        
        return "Therapist: {$oldName} → {$newName}";
    }

    /**
     * Tạo BookingStatusHistory với note tự động
     */
    public static function createWithNote(array $data, array $oldData = [], array $newData = [], string $updatedBy = 'system'): self
    {
        $note = self::generateUpdateNote($oldData, $newData, $updatedBy);
        
        return self::create(array_merge($data, [
            'note' => $note
        ]));
    }

    private static function formatObjectSummary($value): string
    {
        if ($value === null) {
            return 'None';
        }
        return 'full object';
    }
}
