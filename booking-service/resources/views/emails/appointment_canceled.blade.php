<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>Appointment Canceled</title>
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
            color: #444;
            margin-bottom: 10px;
        }

        p {
            line-height: 1.5;
        }

        .row {
            margin: 10px 0;
        }

        .label {
            font-weight: bold;
        }

        .badge {
            background: #eee;
            padding: 2px 6px;
            border-radius: 4px;
        }

        ul {
            margin: 5px 0 0 20px;
            padding: 0;
        }

        .service-item {
            margin-bottom: 4px;
        }

        .action-button {
            display: inline-block;
            text-decoration: none;
            border-radius: 8px;
            margin-top: 20px;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
            padding: 14px 20px;
            background-color: #F05123;
            color: #fff;
            font-size: 16px;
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
        <h2>Hi {{ $customerName }},</h2>
        <p>We’re sorry to see you’ve changed your plans!</p>
        <p>Your appointment for our <strong>{{ $salonName }}</strong> Salon has been successfully canceled:</p>
        <div class="row">
            <span class="label">Booking Code:</span>
            <span class="badge">{{ $bookingCode }}</span>
        </div>
  <div class="row">
        <span class="label">Salon Location:</span>
        {{ $salonLocation ?? '' }}
    </div>
    <div class="row">
        <span class="label">Salon Address:</span>
        {{ $salonAddress ?? 'Address not available' }}
    </div>
        <div class="row">
            <!-- Đống này của dịch vụ bị cancel -->
            <span class="label">Services:</span>
            <ul>
                @foreach ($services as $service)
                <li class="service-item">{{ $service }}</li>
                @endforeach
            </ul>
        </div>
     
@if (empty($remainingServices) || count($remainingServices) === 0)
    <p>Looks like you don’t have any other services booked.</p>
  <a href="https://{{ $sudomain }}.mykomo.co" class="action-button">
        <strong>👉 Create a New Booking</strong>
    </a>
@endif
        <!--  -->
        <!-- Nếu còn dịch vụ khác trong cùng booking đang active -->
        @if(!empty($remainingServices))
        <p>The following services are still active in your booking:</p>
        <ul>
            @foreach ($remainingServices as $svc)
            <li>{{ $svc }}</li>
            @endforeach
        </ul>
        <div class="row">
            <span class="label">Date &amp; Time:</span>
            {{ \Carbon\Carbon::parse($bookingDateTime)->format('d M Y \a\t H:i') }}
        </div>
        <div class="row">
            <!-- Tổng tiền phải trả của dịch vụ còn lại = Remaining - dịch vụ bị hủy -->
            <span class="label">Total Amount:</span>
            ${{ number_format($totalServiceAmount, 2) }}
        </div>
        @endif
        <p>If you have any questions or need assistance, feel free to reply to this email. We’re here to make your next
            visit as smooth and delightful as possible.</p>
        <p>Looking forward to welcoming you back soon! ✨</p>
        <div class="footer">
            <p>We look forward to seeing you!<br>— The {{ $salonName }} Team</p>
        </div>
    </div>
</body>

</html>