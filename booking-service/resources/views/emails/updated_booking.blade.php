{{-- resources/views/emails/reschedule_confirmation.blade.php --}}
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
            box-shadow: 0 4px 10px rgba(0, 0, 0, 0.06);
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
    <h2>Dear {{ $customerName }},</h2>
    <p>
        We would like to confirm that your appointment has been successfully rescheduled.
        Please find the updated details below:
    </p>

    <h4>Updated Appointment Details</h4>
    <div class="row"><span class="label">Booking ID:</span> {{ $bookingCode }}</div>
    <div class="row"><span class="label">Service:</span> {{ implode(', ', $services) }}</div>
    <div class="row"><span class="label">New Appointment Time:</span> {{ \Carbon\Carbon::parse($bookingDateTime)->format('l, d M Y H:i') }}</div>
    <div class="row"><span class="label">Salon Address:</span> {{ $salonAddress }}</div>
    <div class="row"><span class="label">Deposit Paid:</span> ${{ number_format($deposit, 2) }} AUD</div>
    <div class="row"><span class="label">Remaining Balance:</span> ${{ number_format($balance, 2) }} (to be paid on the day of your appointment)</div>

    <br>

    <h4>⚠️ Important Reminders:</h4>
    <ul>
        <li>No alcohol/caffeine 24h before</li>
        <li>No antibiotics (2 months) or Accutane (1 year)</li>
        <li>No Botox/filler 2–6 weeks before & after</li>
        <li>No chemical peels 2 weeks before</li>
        <li>No sun tanning 1 week prior</li>
        <li>No blood thinners 1 week prior</li>
        <li>No makeup or contact lens (for eyeliner tattoo)</li>
        <li>No lash extensions/serum (for eyeliner tattoo)</li>
        <li>No waxing/tinting (for brow tattoo)</li>
        <li>Cold sore history? Take Acyclovir/Valtrax (for lip blush tattoo)</li>
        <li>No one pregnant, breastfeeding, or under 18</li>
    </ul>

    <h4>💡 Salon Policy</h4>
    <ul>
        <li>No children allowed in the salon for safety and comfort reasons.</li>
        <li>Please arrive on time. Arrivals more than 20 minutes late may result in a cancelled appointment.</li>
        <li>Rescheduling or cancellations must be made at least 72 hours in advance.</li>
        <li>Please complete the required consent form prior to your appointment.</li>
        <li>👉 <a href="{{ $consentLink1 }}">{{ $consentLink1 }}</a></li>
        <li>👉 <a href="{{ $consentLink2 }}">{{ $consentLink2 }}</a></li>
    </ul>

    <h4>💳 Payment on Arrival</h4>
    <p>Card, Cash, Bank Transfer or AfterPay</p>

    <br>

    <p>If you have any questions or need to make changes, please contact us:</p>
    <ul>
        <li>📞 Hotline: {{ $hotline }}</li>
        <li>🌐 Website: <a href="{{ $website }}">{{ $website }}</a></li>
        <li>📩 Email: <a href="mailto:{{ $salonEmail }}">{{ $salonEmail }}</a></li>
    </ul>

    <div class="footer">
        <p>We’re excited to see you soon!</p>
        <p>Warm regards,<br>The {{ $salonName }} Team</p>
    </div>
</div>
</body>
</html>
