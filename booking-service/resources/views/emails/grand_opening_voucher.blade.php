<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>🎉 Grand Opening Special - Your Voucher</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
        }
        .container {
            background-color: #ffffff;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo {
            font-size: 24px;
            font-weight: bold;
            color: #e91e63;
            margin-bottom: 10px;
        }
        .title {
            font-size: 28px;
            font-weight: bold;
            color: #333;
            margin-bottom: 10px;
        }
        .subtitle {
            font-size: 18px;
            color: #666;
            margin-bottom: 20px;
        }
        .voucher-box {
            background: linear-gradient(135deg, #e91e63, #9c27b0);
            color: white;
            padding: 25px;
            border-radius: 10px;
            text-align: center;
            margin: 20px 0;
        }
        .voucher-code {
            font-size: 24px;
            font-weight: bold;
            letter-spacing: 2px;
            margin: 10px 0;
            background: rgba(255,255,255,0.2);
            padding: 10px;
            border-radius: 5px;
        }
        .voucher-value {
            font-size: 32px;
            font-weight: bold;
            margin: 10px 0;
        }
        .details {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .detail-item {
            margin: 10px 0;
            padding: 5px 0;
        }
        .highlight {
            background-color: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 15px;
            margin: 20px 0;
        }
        .terms {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            font-size: 14px;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
            color: #666;
        }
        .btn {
            display: inline-block;
            background-color: #e91e63;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 25px;
            font-weight: bold;
            margin: 10px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">SOMA</div>
            <div class="title">🎉 Grand Opening Special</div>
            <div class="subtitle">Chỉ dành cho 20 khách hàng đầu tiên</div>
        </div>

        <p>Xin chào <strong>{{ $customer_name }}</strong>,</p>

        <p>Cảm ơn bạn đã tham gia chương trình <strong>Grand Opening Special</strong> của SOMA! Chúng tôi rất vui mừng thông báo rằng bạn đã nhận được voucher đặc biệt.</p>

        <div class="voucher-box">
            <div class="voucher-type">{{ $voucher_type }}</div>
            <div class="voucher-value">${{ number_format($value, 0) }} OFF</div>
            <div class="voucher-code">{{ $voucher_code }}</div>
            <div>Hạn sử dụng: {{ $end_date }}</div>
        </div>

        <div class="details">
            <h3>✨ Ưu đãi bao gồm:</h3>
            <div class="detail-item">✅ Tư vấn cá nhân hoá miễn phí</div>
            <div class="detail-item">✅ Bộ Aftercare cao cấp</div>
            <div class="detail-item">✅ Tặng $30 E-Voucher cho lần touch-up (3 tháng)</div>
            <div class="detail-item">✅ Tặng $50 E-Voucher cho lần điều trị tiếp theo (2 tháng)</div>
        </div>

        <div class="highlight">
            <strong>🎯 Dịch vụ áp dụng:</strong> Brows | Lips | Eyeliner
        </div>

        <div class="terms">
            <h4>📋 Điều khoản & Điều kiện:</h4>
            <ul>
                <li>Cần cọc $100 để giữ lịch</li>
                <li>Áp dụng cho các treatment giá full</li>
                <li>E-Voucher touch-up ($30) có hiệu lực trong 3 tháng</li>
                <li>E-Voucher treatment mới ($50) có hiệu lực trong 2 tháng</li>
                <li>Voucher được chuyển nhượng, không quy đổi tiền mặt</li>
                <li>Không áp dụng chung với các chương trình ưu đãi khác</li>
                <li>Lịch hẹn phải được đặt trong thời gian khuyến mãi</li>
                <li>Không hoàn cọc nếu khách huỷ sát giờ hoặc không đến</li>
            </ul>
        </div>

        <div style="text-align: center; margin: 30px 0;">
            <a href="#" class="btn">Đặt Lịch Ngay</a>
        </div>

        <div class="footer">
            <p><strong>SOMA - {{ $location_name }}</strong></p>
            <p>📍 Địa chỉ chi nhánh</p>
            <p>📞 Hotline: 0123 456 789</p>
            <p>🌐 Website: www.soma.com.au</p>
            <p style="font-size: 12px; color: #999;">
                Email này được gửi tự động. Vui lòng không trả lời email này.
            </p>
        </div>
    </div>
</body>
</html>

