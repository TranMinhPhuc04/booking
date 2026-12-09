<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Registration OTP Code</title>
  <style>
    /* Basic reset */
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table { border-collapse: collapse !important; }
    body { margin: 0; padding: 0; width: 100% !important; }

    /* Container */
    .email-wrapper {
      width: 100%;
      background-color: #f8f5f9;
      padding: 20px 0;
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    }
    .email-content {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }

    /* Header */
    .email-header {
      background-color: #ff69b4;
      color: #ffffff;
      text-align: center;
      padding: 20px;
    }
    .email-header h1 {
      margin: 0;
      font-size: 24px;
      letter-spacing: 1px;
    }

    /* Body */
    .email-body {
      padding: 30px 20px;
      color: #333333;
      line-height: 1.6;
    }
    .email-body p {
      margin: 0 0 1em;
    }
    .otp-code {
      display: inline-block;
      margin: 20px 0;
      padding: 15px 25px;
      font-size: 28px;
      font-weight: bold;
      color: #ff69b4;
      background-color: #fce4ec;
      border: 2px dashed #ff69b4;
      border-radius: 6px;
      letter-spacing: 4px;
    }

    /* Footer */
    .email-footer {
      background-color: #f1f1f1;
      color: #666666;
      text-align: center;
      padding: 15px;
      font-size: 12px;
    }
    .email-footer a {
      color: #ff69b4;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <div class="email-content">
            <!-- Header -->
            <div class="email-header">
              <h1>✨ {{ $appName }} ✨</h1>
            </div>

            <!-- Body -->
            <div class="email-body">
              <p>Hello <strong>{{ $customerName }}</strong>,</p>
              <p>Thank you for signing up at {{ $appName }}. Your One-Time Password (OTP) is:</p>

              <div class="otp-code">{{ $otp }}</div>

              <p>This code is valid for <strong>{{ $expiryMinutes }} minutes</strong>. Please do not share it with anyone.</p>
              <p>If you did not request this code, simply ignore this email.</p>
            </div>

            <!-- Footer -->

            </div>
          </div>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>
