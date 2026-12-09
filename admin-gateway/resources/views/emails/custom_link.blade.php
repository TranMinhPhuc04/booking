<!-- resources/views/emails/custom_link.blade.php -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Invite to {{ $brandName }}</title>
  <style>
    body, table, td, a {
      -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%;
    }
    table { border-collapse:collapse !important; width:100%!important; }
    body { margin:0; padding:0; width:100%!important; font-family: Arial, sans-serif; background-color: #f4f4f4; }

    .email-container {
      max-width:600px; margin:0 auto; background:#ffffff; border-radius:8px; overflow:hidden;
      box-shadow:0 2px 8px rgba(0,0,0,0.05);
    }
    .header {
      background-color:#ff69b4; color:#ffffff; text-align:center; padding:20px;
    }
    .header h1 {
      margin:0; font-size:24px; letter-spacing:1px;
    }
    .body {
      padding:30px 20px; color:#333333; line-height:1.6;
    }
    .body p {
      margin:0 0 1em;
    }
    .btn {
      display:inline-block; margin:20px 0; padding:12px 24px;
      background-color:#ff69b4; color:#ffffff; text-decoration:none;
      border-radius:4px; font-weight:bold;
    }
    .footer {
      background:#f1f1f1; text-align:center; padding:15px;
      font-size:12px; color:#777777;
    }
    .footer a {
      color:#ff69b4; text-decoration:none;
    }
  </style>
</head>
<body>
  <table role="presentation" width="100%">
    <tr>
      <td align="center">
        <div class="email-container">
          
          <!-- Header -->
          <div class="header">
            <h1>🚀 {{ $brandName }}</h1>
          </div>

          <!-- Body -->
          <div class="body">
            <p><strong>{{ $inviterName }}</strong> invited you to join them in <strong>{{ $brandName }}</strong></p>
            <p>Start planning and tracking work with {{ $inviterName }} and your team. You can share your work and view what your team is doing.</p>

            <a href="{{ $acceptUrl }}" class="btn">Accept invite</a>
          </div>

          <!-- Footer -->
          <div class="footer">
            <p>&copy; {{ date('Y') }} {{ $brandName }}. All rights reserved.</p>
          </div>

        </div>
      </td>
    </tr>
  </table>
</body>
</html>
