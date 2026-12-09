{{-- resources/views/emails/deposit_confirmation.blade.php --}}
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>Deposit Confirmation – Booking #{{ $bookingCode }}</title>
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

        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
        }

        th, td {
            text-align: left;
            padding: 8px;
            border-bottom: 1px solid #eee;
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
            Thank you for securing your appointment with <strong>{{ $salonName }}</strong>.
            We have received your deposit of <strong>${{ number_format($deposit, 2) }}</strong>,
            which has been successfully applied to your upcoming service on <strong>{{ $bookingDateTime }}</strong>.
        </p>

        <h3>Appointment Details:</h3>
        <ul>
            <li><strong>Booking ID:</strong> {{ $bookingCode }}</li>
            <li><strong>Appointment Time:</strong> {{ $bookingDateTime }}</li>
            <li><strong>Salon Address:</strong> {{ $salonAddress }}</li>
            <li><strong>Deposit Paid:</strong> ${{ number_format($deposit, 2) }}</li>
            <li><strong>Remaining Balance:</strong> ${{ number_format($remaining, 2) }}</li>
        </ul>

        <h3>Services Booked:</h3>
        <table>
            <thead>
                <tr>
                    <th>Service</th>
                    <th>Time</th>
                </tr>
            </thead>
            <tbody>
                @foreach($services as $svc)
                <tr>
                    <td>{{ $svc['name'] }}</td>
                    <td>{{ $svc['from_time'] }} – {{ $svc['to_time'] }}</td>
                </tr>
                @endforeach
            </tbody>
        </table>

        <p>
            We will send you a full booking confirmation within the next 24 hours.
            If you have any questions, just reply to this email.
        </p>

        <div class="footer">
            <p>We look forward to seeing you!<br>— The {{ $salonName }} Team</p>
        </div>
    </div>
</body>

</html>
