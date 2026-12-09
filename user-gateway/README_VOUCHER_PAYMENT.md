# Voucher Payment Link API

## Tổng quan
API này cho phép tạo payment link cho booking và tự động tạo voucher code giống như hàm `store` trong `BookingController`.

## Endpoint
```
POST /api/stripe/payment-link
```

## Headers
```
X-Tenant-ID: {tenant_id}
Content-Type: application/json
```

## Request Body
```json
{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "location_id": "uuid-string",
    "booking_note": "Optional booking note",
    "appointment_time": "2025-01-15 14:00:00",
    "therapists": [
        {
            "therapist_id": "uuid-string",
            "service_id": "uuid-string",
            "price": 100.00,
            "from_time": "2025-01-15 14:00:00",
            "to_time": "2025-01-15 15:00:00",
            "discount_amount": 10.00,
            "status_request": "Pending"
        }
    ],
    "amount": 50.00,
    "custom_deposit": 50.00,
    "discount": 10.00,
    "is_custom_deposit": true,
    "success_url": "https://your-domain.com/success",
    "cancel_url": "https://your-domain.com/cancel",
    "created_by_employee_id": "uuid-string",
    "comment": "Optional comment",
    "send_email": true
}
```

## Response
```json
{
    "booking": {
        "id": "uuid",
        "first_name": "John",
        "last_name": "Doe",
        "email": "john@example.com",
        "phone": "+1234567890",
        "booking_code": "BOOK-ABC12345",
        "total_bill": 100.00,
        "deposit_amount": 50.00,
        "balance": 50.00,
        "payment_status": "WaitingPayment",
        "payment_method": "stripePaymentLink"
    },
    "checkout_url": "https://checkout.stripe.com/pay/cs_test_...",
    "session_id": "cs_test_...",
    "vouchers": [
        {
            "code": "TUBOOK-ABC1234530",
            "value": 30.00,
            "type": "Touch-up",
            "expired_at": "2025-04-15 14:00:00"
        },
        {
            "code": "TRBOOK-ABC1234550",
            "value": 50.00,
            "type": "Treatment",
            "expired_at": "2025-03-15 14:00:00"
        }
    ]
}
```

## Tính năng tự động

### 1. Tạo Voucher Code
- **Touch-up Voucher ($30)**: Hạn sử dụng 3 tháng từ ngày treatment
- **Treatment Voucher ($50)**: Hạn sử dụng 2 tháng từ ngày treatment

### 2. Mã Voucher Format
- **Touch-up**: `TU{BOOKING_CODE}30` (VD: TUBOOK-ABC1234530)
- **Treatment**: `TR{BOOKING_CODE}50` (VD: TRBOOK-ABC1234550)

### 3. Tự động tạo
- Voucher được tạo tự động sau khi tạo ServiceBooking
- Không cần gọi API riêng để tạo voucher
- Voucher được liên kết với booking thông qua `BookingVoucher`

## Luồng xử lý
1. Validate input data
2. Tạo Booking record
3. Tạo ServiceBooking records
4. **Tự động tạo voucher codes**
5. Tạo Stripe Checkout Session
6. Gửi email payment link (nếu có email)
7. Trả về response với voucher codes

## Lưu ý
- Voucher chỉ được tạo khi có ít nhất 1 ServiceBooking
- Voucher có hạn sử dụng dựa trên ngày treatment đầu tiên
- Mỗi voucher có mã duy nhất dựa trên booking_code
- Voucher được tạo với trạng thái `is_used: false` và `is_sent: false`
