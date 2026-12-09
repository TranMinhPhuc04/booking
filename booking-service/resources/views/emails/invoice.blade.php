<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Salon Booking Invoice</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background-color: #f9f9f9;
            padding: 20px;
            color: #333;
        }

        .invoice-container {
            max-width: 600px;
            margin: auto;
            background: #fff;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }

        h2 {
            color: #444;
        }

        .summary {
            margin: 20px 0;
        }

        .services-list {
            margin-bottom: 20px;
        }

        .services-list ul {
            padding-left: 20px;
        }

        .footer {
            border-top: 1px solid #ddd;
            padding-top: 10px;
            font-size: 14px;
            color: #777;
        }

        .highlight {
            font-weight: bold;
            color: #000;
        }

        .notes {
            margin: 20px 0;
        }

        .notes ul {
            padding-left: 20px;
        }
    </style>
</head>

<body>
    <div class="invoice-container">
        <h2>Thank You for Booking With Us!</h2>
        <p>Dear {{ $customerName }},</p>
        <p>We’ve received your booking and deposit. Below is a summary of your appointment:</p>

        <div class="summary">
            <p><span class="highlight">Booking Code:</span> {{ $bookingCode }}</p>
            <p><span class="highlight">Total bill:</span> ${{ $totalServiceAmount }} <br>
            <p><span class="highlight">Deposit Paid:</span> ${{ $deposit }}</p>
            <p><span class="highlight">Remaining Balance:</span> ${{ $balance }} <br>
            <p><span class="highlight">Appointment Time:</span> {{ $bookingDateTime }}</p>
            <p><span class="highlight">Salon:</span> {{ $salonName }} - {{ $salonLocation }}</p>
            <p><span class="highlight">Address:</span> {{ $salonAddress }}</p>
        </div>

        <div class="services-list">
            <p><span class="highlight">Services:</span></p>
            <ul>
                @foreach ($services as $service)
                <li>{{ $service }}</li>
                @endforeach
            </ul>
        </div>
	
     
            Please pay at the salon upon arrival.</p>

        <div class="notes">
            <p><span class="highlight">Important Notes:</span></p>
            <ul style="list-style-type: none; padding-left: 0;">
              
                <li>✅ Please arrive 10 minutes early. Lateness of more than 15 minutes will result in cancellation and
                    loss of
                    deposit</li>
                <li>✅ No children allowed in the salon for safety reasons</li>
            </ul>
            <p><span class="highlight">Payment Method:</span>Card, Cash, Bank Transfer or AfterPay.</p>
        </div>

        <div class="footer">
            <p>If you have any questions, feel free to reply to this email or contact our front desk.</p>
            <p>We look forward to seeing you! 💇‍♀️</p>
            <p>— The {{ $salonName }} Team</p>
        </div>
    </div>
</body>

</html>