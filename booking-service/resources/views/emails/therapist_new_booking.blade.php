<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>New Booking Assigned – Booking #{{ $bookingCode }}</title>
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
            color: #1E90FF;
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
        <h2>Hi {{ $therapistName }},</h2>
        <p>
            A new booking has been assigned to you at <strong>{{ $salonName }}</strong>:
        </p>

        <ul>
            <li><strong>Booking ID:</strong> {{ $bookingCode }}</li>
            <li><strong>Customer:</strong> {{ $customerName }} ({{ $customerPhone }}, {{ $customerEmail }})</li>
            <li><strong>Service:</strong> {{ $serviceName }}</li>
            <li><strong>Time:</strong> {{ $serviceFromTime }} – {{ $serviceToTime }}</li>
            <li><strong>Location:</strong> {{ $salonAddress }}</li>
        </ul>

        <p>Please prepare accordingly. If you have any questions, contact your manager.</p>

        <div class="footer">
            <p>— The {{ $salonName }} Team</p>
        </div>
    </div>
</body>

</html>