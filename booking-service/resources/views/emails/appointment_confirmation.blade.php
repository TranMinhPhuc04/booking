{{-- resources/views/emails/appointment_confirmation.blade.php --}}
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>Appointment Confirmation – Booking #{{ $bookingCode }} at {{ $salonName }}</title>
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

        .service-item {
            margin-bottom: 16px;
        }

        .service-item a {
            color: #F05123;
            text-decoration: none;
        }
    </style>
</head>

<body>
    <div class="container">
        <h2>Dear {{ $customerName }},</h2>
        <p>
            Thank you for booking your appointment at <strong>{{ $salonName }}</strong> through our website.
            We’re pleased to confirm your cosmetic tattoo appointment with the following details:
        </p>

        <h3>Appointment Details:</h3>
        <ul>
            {{-- Booking ID hiển thị riêng --}}
            <li><strong>Booking ID:</strong> {{ $bookingCode }}</li>

            {{-- Lặp qua từng dịch vụ + therapist --}}
            @foreach($therapists as $t)
                <li class="service-item">
                    <strong>Service:</strong> {{ $t['service'] }}<br>
                    <strong>Therapist:</strong> {{ $t['name'] }}<br>
                    <strong>Time:</strong>
    {{ \Carbon\Carbon::parse($t['from_time'])->format('d M Y H:i') }}
    – {{ \Carbon\Carbon::parse($t['to_time'])->format('d M Y H:i') }}<br>
                    @if(!empty($t['consentFormLink']))
                        <strong>Consent Form:</strong>
                        <a href="{{ $t['consentFormLink'] }}" target="_blank">Download Consent Form</a>
                    @endif
                </li>
            @endforeach

            {{-- Các thông tin chung --}}
         
            <li><strong>Salon Address:</strong> {{ $salonAddress }}</li>
            <li><strong>Deposit Paid:</strong> ${{ number_format($deposit, 2) }}</li>
            <li><strong>Remaining Balance:</strong> ${{ number_format($remaining, 2) }} <em>(to be paid on the day of your appointment)</em></li>
        </ul>

        <p style="margin-top: 8px; font-size: 13px; color: #555;">
            <strong>Note:</strong> The deposit includes all applicable fees.
        </p>

        <h3>Client Information:</h3>
        <ul>
            <li>Full Name: {{ $customerName }}</li>
            <li>Phone Number: {{ $customerPhone }}</li>
            <li>Email: {{ $customerEmail }}</li>
        </ul>

        <p><strong>Important Information – Please Read Carefully:</strong></p>
        <ul>
            <li>Children are not permitted on the premises. To ensure a safe, calm, and professional environment, please make alternative childcare arrangements.</li>
            <li><a href="{{ $termsLink }}" target="_blank">Terms of service</a> | <a href="{{ $privacyLink }}" target="_blank">Privacy Policy</a></li>
        </ul>

        <p><strong>Cancellation & Rescheduling Policy</strong></p>
        <ul>
            <li>You may reschedule with at least 72 hours' notice.</li>
            <li>Cancellations made within 72 hours of your appointment will result in loss of your deposit.</li>
            <li>If you arrive more than 20 minutes late, your appointment may be cancelled, and your deposit will be forfeited.</li>
            <li>Please allow extra time for parking and traffic, especially during peak hours.</li>
        </ul>

        <p><strong>Retouch Appointments</strong><br>
            Retouch sessions can be booked no earlier than 4 weeks after your initial treatment and are valid for up to 8 weeks.
        </p>

        <p><strong>Pre-Care Guidelines (Very Important!)</strong></p>
        <ul>
            <li>No antibiotics or Accutane for at least 2 months (Accutane: 1 year).</li>
            <li>No Botox/Fillers in the treatment area for 2–6 weeks before &amp; after.</li>
            <li>No chemical peels for 2 weeks before (eyebrows: no peels 10 weeks after).</li>
            <li>No alcohol/caffeine 24 hours before.</li>
            <li>No one pregnant, breastfeeding, or under 18 may receive treatment.</li>
            <li>No blood thinners (e.g., aspirin, ibuprofen, fish oil) 1 week before.</li>
            <li>No strenuous exercise 24 hours before.</li>
            <li>Arrive makeup-free on the treatment area (especially for eyeliner).</li>
        </ul>

        @if(isset($keyword) && $keyword === 'lip')
            <p><strong>💋 PMU LIPS</strong></p>
            <p>If you’ve ever had a cold sore, request a prescription for Acyclovir/Valtrax from your doctor. Take 3 days before and after your appointment.</p>
            <ul>
                <li>No spicy, salty, or citrus foods on the day of.</li>
                <li>No sun tanning 1 week before.</li>
            </ul>
        @elseif(isset($keyword) && $keyword === 'eyeliner')
            <p><strong>👁 PMU EYELINER</strong></p>
            <ul>
                <li>No eye makeup or contact lenses on the day.</li>
                <li>No lash serums (1 month before &amp; after).</li>
                <li>No lash extensions (2 weeks before, 4 weeks after).</li>
                <li>No sun tanning 1 week before.</li>
            </ul>
        @elseif(isset($keyword) && $keyword === 'eyebrows')
            <p><strong>🌿 PMU EYEBROWS</strong></p>
            <p>No brow waxing or tinting before the procedure.</p>
        @endif

        <p><strong>💳 Payment on Arrival:</strong><br>
            Card, Cash, Bank Transfer or AfterPay
        </p>

        <div class="footer">
            <p>If you have any questions or need to make changes, please contact us:</p>
            <p>📞 Hotline: {{ $hotline }} | 🌐 Website: <a href="{{ $website }}" target="_blank">{{ $website }}</a> | 📩 Email: <a href="mailto:{{ $salonEmail }}">{{ $salonEmail }}</a></p>
            <p>We’re excited to see you soon!</p>
            <p>Warm regards,<br>The {{ $salonName }} Team</p>
        </div>
    </div>
</body>

</html>
