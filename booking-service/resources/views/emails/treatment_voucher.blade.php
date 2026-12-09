<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Treatment Voucher - SOMA</title>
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
            background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
            border: 2px dashed #74b9ff;
            border-radius: 15px;
            padding: 25px;
            margin: 20px 0;
            text-align: center;
        }
        .voucher-code {
            font-size: 24px;
            font-weight: bold;
            color: #0984e3;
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
            <h1>🎁 Treatment Voucher</h1>
            <p>Special offer for your next treatment!</p>
        </div>
        
        <div class="content">
            <h2>Dear {{ $customer_name }},</h2>
            
            <p>Thank you for choosing <strong>{{ $location_name }}</strong>! We're delighted to offer you a special treatment voucher for your next visit.</p>
            
            <div class="voucher-box">
                <h3>✨ Your Treatment Voucher</h3>
                <div class="voucher-value">${{ number_format($value, 2) }} OFF</div>
                <p>Valid for any treatment service</p>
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
                <li>Book your treatment appointment</li>
                <li>Present this voucher code at check-in</li>
                <li>Enjoy your discounted service!</li>
            </ol>
            
            <h3>Terms & Conditions:</h3>
            <ul>
                <li>Valid for all treatment services</li>
                <li>Cannot be combined with other offers</li>
                <li>Non-transferable and non-refundable</li>
                <li>Must be used before expiry date</li>
            </ul>
            
            <p style="text-align: center;">
                <a href="#" class="btn">Book Your Treatment</a>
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
