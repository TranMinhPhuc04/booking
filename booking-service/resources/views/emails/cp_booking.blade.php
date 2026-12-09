<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Booking Updated</title>
    <style>
        body {
            font-family: 'Segoe UI', sans-serif;
            background-color: #f4f4f4;
            color: #333;
            padding: 30px;
        }

        .container {
            max-width: 600px;
            margin: auto;
            background: #ffffff;
            padding: 24px;
            border-radius: 12px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.06);
        }

        h2 {
            color: #1E88E5;
        }

        .label {
            font-weight: bold;
            display: inline-block;
            width: 160px;
            vertical-align: top;
        }

        .service-item {
            margin-left: 20px;
        }

        .footer {
            font-size: 13px;
            color: #777;
            margin-top: 24px;
            border-top: 1px solid #ddd;
            padding-top: 10px;
        }

        .badge {
            display: inline-block;
            padding: 4px 10px;
            background-color: #d1e7dd;
            color: #0f5132;
            border-radius: 8px;
            font-size: 13px;
        }

        .row {
            margin: 8px 0;
        }

        ul {
            padding-left: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h2>Booking Comfimed Successfully 🎉</h2>

        <p>Dear <strong>{{ $customerName }}</strong>,</p>

        <p>We’ve Comfimed your booking. Here are the latest details:</p>

        <div class="row"><span class="label">Booking Code:</span> <span class="badge">{{ $bookingCode }}</span></div>
        <div class="row"><span class="label">Date & Time:</span> {{ \Carbon\Carbon::parse($bookingDateTime)->format('D, d M Y H:i') }}</div>
        <div class="row"><span class="label">Salon Name:</span> {{ $salonName }}</div>
        <div class="row"><span class="label">Location:</span> {{ $salonLocation }}</div>
        <div class="row"><span class="label">Address:</span> {{ $salonAddress }}</div>

        <div class="row">
            <span class="label">Services:</span>
            <ul>
                @foreach ($services as $service)
                    <li class="service-item">{{ $service }}</li>
                @endforeach
            </ul>
        </div>
        <div class="row"><span class="label">Total Amount:</span> ${{ number_format($totalServiceAmount, 2) }}</div>
        <div class="row"><span class="label">Deposit Paid:</span> ${{ number_format($deposit, 2) }}</div>
        <div class="row"><span class="label">Remaining Balance:</span> ${{ number_format($balance, 2) }}</div>
   

        <br>

        <p>Please ensure you're on time and review the important notes below.</p>

        <h4>Important Notes:</h4>
        <ul>
            <li>✅ Please arrive 10–15 minutes early</li>
            <li>🚫 Children are not allowed for safety reasons</li>
            <li>💳 Payment on arrival: Card, Cash, Bank Transfer or AfterPay.</li>
        </ul>

        <div class="footer">
            <p>If you have any questions, feel free to reply to this email or contact our front desk.</p>
            <p>We’re looking forward to seeing you soon!</p>
            <p>— The {{ $salonName }} Team</p>
        </div>
    </div>
</body>
</html>
