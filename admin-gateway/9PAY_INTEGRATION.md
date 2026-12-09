# Hướng dẫn tích hợp 9Pay Payment Gateway

## 📋 Tổng quan

Tích hợp 9Pay payment gateway vào admin-gateway Laravel để xử lý thanh toán quốc tế.

## 🔧 Cấu hình

### 1. Cấu hình file .env

Thêm các biến môi trường sau vào file `.env`:

```env
# 9Pay Sandbox Credentials
NINEPAY_PARTNER_CODE=RGfttA
NINEPAY_SECRET_KEY=sVG1KE5OOtoNV1vTnniQGCTDwZ8mpkAkX3F
NINEPAY_CHECKSUM_KEY=vMRLa68Uzqa1dGElgzEPkvg91jC7qmvz
NINEPAY_ENDPOINT=https://sandbox-api.9pay.vn/payment/v2
NINEPAY_RETURN_URL=https://yourdomain.com/api/payment/return
NINEPAY_NOTIFY_URL=https://yourdomain.com/api/payment/webhook
NINEPAY_ENVIRONMENT=sandbox
NINEPAY_VERIFY_IP=false
NINEPAY_TIMEOUT=30
```

**Lưu ý quan trọng:**
- ⚠️ **KHÔNG BAO GIỜ** commit file `.env` lên Git
- Thay `https://yourdomain.com` bằng domain thực tế của bạn
- Khi deploy lên production, thay đổi các key sang key thật (merchant thật)
- Đảm bảo `NINEPAY_RETURN_URL` và `NINEPAY_NOTIFY_URL` có thể truy cập được từ internet (HTTPS)

### 2. Cấu hình trong 9Pay Merchant Portal

1. Đăng nhập vào [9Pay Merchant Portal](https://sand-mcv2.9pay.vn)
   - Username: `mykomo`
   - Password: `G3a20ac#0t`

2. Cấu hình webhook URL:
   - Vào mục **Cài đặt** > **Webhook**
   - Đặt webhook URL: `https://yourdomain.com/api/payment/webhook`
   - Đặt return URL: `https://yourdomain.com/api/payment/return`

3. **Cấu hình tài khoản ngân hàng cho QR Payment:**
   - Vào mục **Tài khoản** hoặc **Cấu hình thanh toán** > **QR Payment**
   - Nhập thông tin tài khoản ngân hàng của bạn:
     - **Số tài khoản**: Số tài khoản ngân hàng
     - **Tên chủ tài khoản**: Tên chủ tài khoản (đúng như trong sổ sách ngân hàng)
     - **Ngân hàng**: Chọn ngân hàng (Vietcombank, Vietinbank, BIDV, Techcombank, v.v.)
     - **Chi nhánh**: Chi nhánh mở tài khoản (nếu có)
   - Lưu thông tin
   - **Lưu ý**: Sau khi cấu hình, khi gọi API với `method = "QR"`, 9Pay sẽ tự động hiển thị QR code với thông tin tài khoản đã cấu hình

## 🚀 Sử dụng

### 1. Tạo link thanh toán

**API Endpoint:** `POST /api/payment/create`

**Request Body:**
```json
{
    "order_id": "ORDER_123456",
    "amount": 100000,
    "description": "Thanh toán đơn hàng #ORDER_123456",
    "customer_name": "Nguyễn Văn A",
    "customer_email": "customer@example.com",
    "customer_phone": "0900000000",
    "lang": "vi"
}
```

**Response:**
```json
{
    "success": true,
    "data": {
        "redirect_url": "https://sandbox-payment.9pay.vn/...",
        "order_id": "ORDER_123456"
    }
}
```

### 2. Test endpoint

**API Endpoint:** `GET /api/payment/test`

Truy cập endpoint này để test nhanh tích hợp 9Pay. Hệ thống sẽ tự động tạo một đơn hàng test với số tiền 10.000 VND.

### 3. Tra cứu trạng thái đơn hàng

**API Endpoint:** `POST /api/payment/query`

**Request Body:**
```json
{
    "order_id": "ORDER_123456"
}
```

**Response:**
```json
{
    "success": true,
    "data": {
        "orderId": "ORDER_123456",
        "status": "SUCCESS",
        "amount": 100000,
        ...
    }
}
```

## 🔄 Callback và Webhook

### Return URL (Callback)

Khi người dùng hoàn tất thanh toán, 9Pay sẽ redirect về `NINEPAY_RETURN_URL` với các tham số:
- `orderId`: Mã đơn hàng
- `status`: Trạng thái thanh toán (SUCCESS, FAILED, etc.)
- `amount`: Số tiền
- `checksum`: Chữ ký xác thực

**Endpoint:** `GET /api/payment/return`

### Webhook

9Pay sẽ gửi thông báo về `NINEPAY_NOTIFY_URL` khi có thay đổi trạng thái thanh toán.

**Endpoint:** `POST /api/payment/webhook`

**Lưu ý:**
- Webhook được verify bằng checksum tự động
- Tất cả webhook đều được log vào `storage/logs/9pay.log`
- Webhook phải trả về `OK` (HTTP 200) nếu thành công

## 📝 Logging

Tất cả các hoạt động liên quan đến 9Pay đều được log vào file riêng:

**File log:** `storage/logs/9pay.log`

Log bao gồm:
- Request/Response khi tạo link thanh toán
- Webhook nhận được
- Callback từ 9Pay
- Lỗi xảy ra

## 🔒 Bảo mật

### 1. Checksum Verification

Tất cả các request từ 9Pay đều được verify checksum tự động:
- Return callback: Verify checksum trước khi xử lý
- Webhook: Verify checksum trước khi cập nhật trạng thái

### 2. Environment Variables

- Tất cả các key được lưu trong `.env` (không hard-code)
- Không commit `.env` lên Git
- Sử dụng `config:cache` khi deploy để tối ưu performance

### 3. IP Whitelist (Tùy chọn)

Có thể cấu hình IP whitelist trong `.env`:
```env
NINEPAY_VERIFY_IP=true
NINEPAY_WHITELIST_IPS=1.2.3.4,5.6.7.8
```

## 🧪 Testing

### 1. Test Local

1. Chạy Laravel development server:
```bash
php artisan serve
```

2. Truy cập test endpoint:
```
http://127.0.0.1:8000/api/payment/test
```

3. Hệ thống sẽ redirect sang giao diện thanh toán sandbox của 9Pay

### 2. Test với Postman

1. Test tạo link thanh toán:
```
POST http://localhost:8000/api/payment/create
Content-Type: application/json

{
    "order_id": "TEST_ORDER_001",
    "amount": 10000,
    "description": "Test payment"
}
```

2. Test webhook (giả lập):
```
POST http://localhost:8000/api/payment/webhook
Content-Type: application/json

{
    "orderId": "TEST_ORDER_001",
    "status": "SUCCESS",
    "amount": 10000,
    "checksum": "..."
}
```

## 🔄 Tích hợp với Booking System

Để tích hợp với hệ thống booking, cần cập nhật các method trong `PaymentController`:

### 1. Cập nhật Return Callback

Trong `PaymentController::return()`, thêm logic cập nhật trạng thái booking:

```php
// Lấy booking theo order_id
$booking = Booking::where('order_id', $orderId)->first();

if ($booking) {
    $booking->update([
        'payment_status' => $status === 'SUCCESS' ? 'paid' : 'failed',
        'payment_amount' => $amount,
        'paid_at' => $status === 'SUCCESS' ? now() : null,
    ]);
}
```

### 2. Cập nhật Webhook

Trong `PaymentController::webhook()`, thêm logic tương tự:

```php
$booking = Booking::where('order_id', $orderId)->first();

if ($booking) {
    $booking->update([
        'payment_status' => $status === 'SUCCESS' ? 'paid' : 'failed',
        'payment_amount' => $amount,
        'paid_at' => $status === 'SUCCESS' ? now() : null,
    ]);
}
```

## 📚 Tài liệu tham khảo

- **9Pay Developer Documentation:** [https://developers.9pay.vn/thanh-toan-the-quoc-te/redirect](https://developers.9pay.vn/thanh-toan-the-quoc-te/redirect)
- **9Pay Merchant Portal (Sandbox):** [https://sand-mcv2.9pay.vn](https://sand-mcv2.9pay.vn)
- **Tài liệu tích hợp (Google Docs):** [Tài liệu tích hợp](https://docs.google.com/document/d/1TnDy7D5OMqmCrpt2Y43vH50eaQecTnMK/edit)

## 🐛 Troubleshooting

### Lỗi: "9Pay configuration is missing"

**Nguyên nhân:** Thiếu cấu hình trong `.env`

**Giải pháp:** Kiểm tra và thêm các biến môi trường cần thiết vào `.env`

### Lỗi: "Invalid checksum"

**Nguyên nhân:** Checksum không khớp

**Giải pháp:**
- Kiểm tra `NINEPAY_CHECKSUM_KEY` trong `.env`
- Đảm bảo dữ liệu không bị thay đổi trong quá trình truyền

### Lỗi: "Redirect URL not found in response"

**Nguyên nhân:** API 9Pay không trả về redirect URL

**Giải pháp:**
- Kiểm tra log trong `storage/logs/9pay.log`
- Kiểm tra response từ API 9Pay
- Đảm bảo `NINEPAY_ENDPOINT` đúng

### Webhook không nhận được

**Nguyên nhân:** URL không thể truy cập từ internet

**Giải pháp:**
- Đảm bảo server có thể truy cập từ internet (HTTPS)
- Kiểm tra firewall/security group
- Sử dụng ngrok hoặc similar tool để test local

## 🔄 Chuyển sang Production

Khi sẵn sàng chuyển sang production:

1. **Lấy key thật từ 9Pay:**
   - Đăng nhập vào merchant portal production
   - Lấy `PARTNER_CODE`, `SECRET_KEY`, `CHECKSUM_KEY` mới

2. **Cập nhật .env:**
```env
NINEPAY_PARTNER_CODE=<PARTNER_CODE_THẬT>
NINEPAY_SECRET_KEY=<SECRET_KEY_THẬT>
NINEPAY_CHECKSUM_KEY=<CHECKSUM_KEY_THẬT>
NINEPAY_ENDPOINT=https://api.9pay.vn/payment/v2
NINEPAY_RETURN_URL=https://yourdomain.com/api/payment/return
NINEPAY_NOTIFY_URL=https://yourdomain.com/api/payment/webhook
NINEPAY_ENVIRONMENT=production
```

3. **Cấu hình webhook trong 9Pay Merchant Portal:**
   - Cập nhật webhook URL sang domain production
   - Test webhook để đảm bảo hoạt động

4. **Clear config cache:**
```bash
php artisan config:clear
php artisan config:cache
```

## 📞 Hỗ trợ

Nếu gặp vấn đề, vui lòng:
1. Kiểm tra log trong `storage/logs/9pay.log`
2. Kiểm tra tài liệu 9Pay
3. Liên hệ support 9Pay nếu cần

