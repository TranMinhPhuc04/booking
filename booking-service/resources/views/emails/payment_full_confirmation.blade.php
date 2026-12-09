<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>Full Payment Confirmation – Booking #{{ $bookingCode }}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background-color: #f9f9f9;
            margin: 0;
            padding: 20px;
            color: #333;
        }

        .container {
            max-width: 600px;
            margin: auto;
            background: #ffffff;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
        }

        h2 {
            color: #F05123;
            margin-bottom: 10px;
        }

        h3 {
            color: #F05123;
            margin-top: 20px;
            margin-bottom: 10px;
        }

        p {
            line-height: 1.5;
        }

        ul {
            line-height: 1.6;
            margin-left: 20px;
        }

        .footer {
            margin-top: 30px;
            font-size: 13px;
            color: #777;
            border-top: 1px solid #eee;
            padding-top: 10px;
            text-align: center;
        }
    </style>
</head>

<body>
    <div class="container">
        <h2>Dear {{ $customerName }},</h2>
        <p>
            We have received your full payment of <strong>${{ number_format($totalBill, 2) }}</strong>
            for booking <strong>#{{ $bookingCode }}</strong> at <strong>{{ $salonName }}</strong>.
            Thank you for your prompt payment!
        </p>

        <h3>Appointment Details:</h3>
        <ul>
            <li><strong>Booking ID:</strong> {{ $bookingCode }}</li>
            <li><strong>Service(s):</strong>
                <ul>
                    @foreach($serviceNames as $svc)
                    <li>{{ $svc }}</li>
                    @endforeach
                </ul>
            </li>
            <li><strong>Appointment Time:</strong> {{ $bookingDateTime }}</li>
            <li><strong>Salon Address:</strong> {{ $salonAddress }}</li>
            <li><strong>Total Paid:</strong> ${{ number_format($totalBill, 2) }}</li>
        </ul>

        <p>We look forward to serving you at your appointment. If you have any questions, please reach out:</p>
        <p>📞 Hotline: {{ $hotline }} | 🌐 Website: <a href="{{ $website }}" target="_blank">{{ $website }}</a> | 📩
            Email: <a href="mailto:{{ $salonEmail }}">{{ $salonEmail }}</a></p>

        <div class="footer">
            <p>Thân chào,<br>— Đội ngũ {{ $salonName }}</p>
        </div>
    </div>
</body>

</html>