<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Voucher của bạn - SOMA</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .header {
            background-color: #f8f9fa;
            padding: 20px;
            text-align: center;
            border-radius: 8px 8px 0 0;
        }
        .content {
            background-color: #ffffff;
            padding: 30px;
            border: 1px solid #e9ecef;
        }
        .voucher-box {
            background-color: #fff3cd;
            border: 2px dashed #ffc107;
            padding: 20px;
            margin: 20px 0;
            text-align: center;
            border-radius: 8px;
        }
        .voucher-code {
            font-size: 24px;
            font-weight: bold;
            color: #856404;
            letter-spacing: 2px;
        }
        .footer {
            background-color: #f8f9fa;
            padding: 20px;
            text-align: center;
            border-radius: 0 0 8px 8px;
            font-size: 12px;
            color: #6c757d;
        }
        .highlight {
            color: #dc3545;
            font-weight: bold;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🎉 Chúc mừng!</h1>
        <p>Bạn đã nhận được voucher từ {{ $location_name }}</p>
    </div>

    <div class="content">
        <h2>Xin chào {{ $customer_name }},</h2>
        
        <p>Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi. Chúng tôi rất vui mừng tặng bạn một voucher đặc biệt!</p>

        <div class="voucher-box">
            <h3>🎁 VOUCHER CỦA BẠN</h3>
            <div class="voucher-code">{{ $voucher_code }}</div>
            <p><strong>Giá trị:</strong> ${{ number_format($value, 2) }}</p>
            <p><strong>Hạn sử dụng:</strong> {{ $end_date }}</p>
        </div>

        <h3>📋 Hướng dẫn sử dụng:</h3>
        <ul>
            <li>Voucher có thể sử dụng cho tất cả dịch vụ tại SOMA</li>
            <li>Vui lòng đưa mã voucher này cho nhân viên khi thanh toán</li>
            <li>Voucher không thể chuyển nhượng hoặc hoàn tiền</li>
            <li>Mỗi voucher chỉ có thể sử dụng một lần</li>
        </ul>

        <p class="highlight">⚠️ Lưu ý: Voucher sẽ hết hạn vào ngày {{ $end_date }}</p>

        <p>Chúng tôi mong được phục vụ bạn lần nữa!</p>
        
        <p>Trân trọng,<br>
        <strong>Đội ngũ SOMA</strong></p>
    </div>

    <div class="footer">
        <p>Email này được gửi tự động từ hệ thống SOMA</p>
        <p>Nếu bạn có thắc mắc, vui lòng liên hệ với chúng tôi</p>
    </div>
</body>
</html>
