<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>Complete Your Payment</title>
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

        .checkout-button {
            display: inline-flex;
            vertical-align: middle;
            align-items: center;
            font-size: 0;
            overflow: hidden;
            border-radius: 8px;
            margin-top: 20px;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
            text-decoration: none;
        }

        .checkout-button .btn-text,
        .checkout-button .btn-price {
            font-size: 16px;
            line-height: 1;
            white-space: nowrap;
        }

        .checkout-button .btn-text {
            background-color: #F05123;
            color: #fff;
            padding: 14px 20px;
        }

        .checkout-button .btn-price {
            background-color: #FDD1B3;
            color: #000;
            padding: 14px 12px;
        }


        .fallback {
            margin-top: 20px;
            font-size: 14px;
            color: #555;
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
        <h2>Hello {{ $customerName }},</h2>
        <p>Thank you for your booking at <strong>{{ $salonName }}</strong>.</p>
        <p>You’re just one step away to confirm your appointment, please complete your payment using the button below:
        </p>

        <a href="{{ $paymentLink }}" target="_blank" rel="noopener" class="checkout-button">
            <span class="btn-text">
                <strong>Checkout with Stripe</strong>
            </span>
            <span class="btn-price">
                ${{ number_format($total/100, 2) }}
            </span>
        </a>
<p style="margin-top: 8px; font-size: 13px; color: #555;">
    <em>This amount includes all payment processing fees.
</em>
</p>
        <div class="fallback">
            <p>If the button doesn’t work, copy and paste this URL into your browser:</p>
            <p><a href="{{ $paymentLink }}">{{ $paymentLink }}</a></p>
        </div>

        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">

        <p><strong>Booking Code:</strong> {{ $bookingCode }}</p>
        <p><strong>Appointment:</strong> {{ $bookingDateTime }}</p>
        <p><strong>Salon Address:</strong> {{ $salonAddress }}</p>

        <P>Please complete your payment using this link <strong>24 hours</strong> to secure your booking. If you have
            any questions or need
            assistance, simply reply to this email.
        </p>

        <div class="footer">
            <p>We look forward to seeing you!<br>— The {{ $salonName }} Team</p>
        </div>
    </div>
</body>

</html>