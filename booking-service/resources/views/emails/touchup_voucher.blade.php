<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Touch-up Voucher - SOMA</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px 20px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: bold;
        }
        .content {
            padding: 30px 20px;
        }
        .voucher-box {
            background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%);
            border: 2px dashed #ff6b6b;
            border-radius: 15px;
            padding: 25px;
            margin: 20px 0;
            text-align: center;
        }
        .voucher-code {
            font-size: 24px;
            font-weight: bold;
            color: #d63031;
            background: white;
            padding: 15px;
            border-radius: 10px;
            margin: 15px 0;
            letter-spacing: 2px;
        }
        .voucher-value {
            font-size: 32px;
            font-weight: bold;
            color: #2d3436;
            margin: 10px 0;
        }
        .expiry-info {
            background-color: #ffeaa7;
            padding: 15px;
            border-radius: 10px;
            margin: 20px 0;
            border-left: 4px solid #fdcb6e;
        }
        .footer {
            background-color: #2d3436;
            color: white;
            padding: 20px;
            text-align: center;
        }
        .btn {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 25px;
            font-weight: bold;
            margin: 20px 0;
        }
        .highlight {
            background-color: #ffeaa7;
            padding: 2px 5px;
            border-radius: 3px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎁 Touch-up Voucher</h1>
            <p>Exclusive offer just for you!</p>
        </div>
        
        <div class="content">
            <h2>Dear {{ $customer_name }},</h2>
            
            <p>Thank you for choosing <strong>{{ $location_name }}</strong>! We're excited to offer you a special touch-up voucher as part of our commitment to your satisfaction.</p>
            
            <div class="voucher-box">
                <h3>✨ Your Touch-up Voucher</h3>
                <div class="voucher-value">${{ number_format($value, 2) }} OFF</div>
                <p>Valid for any touch-up service</p>
                <div class="voucher-code">{{ $voucher_code }}</div>
                <p><small>Present this code at your next appointment</small></p>
            </div>
            
            <div class="expiry-info">
                <h4>⏰ Important Information</h4>
                <p><strong>Valid until:</strong> <span class="highlight">{{ $end_date }}</span></p>
                <p><strong>Campaign:</strong> {{ $campaign_name }}</p>
            </div>
            
            <h3>How to Use Your Voucher:</h3>
            <ol>
                <li>Book your touch-up appointment</li>
                <li>Present this voucher code at check-in</li>
                <li>Enjoy your discounted service!</li>
            </ol>
            
            <h3>Terms & Conditions:</h3>
            <ul>
                <li>Valid for touch-up services only</li>
                <li>Cannot be combined with other offers</li>
                <li>Non-transferable and non-refundable</li>
                <li>Must be used before expiry date</li>
            </ul>
            
            <p style="text-align: center;">
                <a href="#" class="btn">Book Your Touch-up</a>
            </p>
        </div>
        
        <div class="footer">
            <p><strong>{{ $location_name }}</strong></p>
            <p>Thank you for choosing us!</p>
            <p><small>This is an automated email. Please do not reply.</small></p>
        </div>
    </div>
</body>
</html>
