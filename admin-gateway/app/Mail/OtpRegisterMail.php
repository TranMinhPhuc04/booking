<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class OtpRegisterMail extends Mailable
{
    use Queueable, SerializesModels;

    public $otp;
    public $customerName;
    public $expiryMinutes;
    public $appName;
    public $appUrl;
    public $supportEmail;

    public function __construct(
        string $otp,
        string $customerName,
        int $expiryMinutes = 5
    ) {
        $this->otp           = $otp;
        $this->customerName  = $customerName;
        $this->expiryMinutes = $expiryMinutes;
        $this->appName       = "Komobook";
        $this->appUrl        = config('app.url');
        $this->supportEmail  = 'support@salon.com'; // hoặc từ config
    }

    public function build()
    {
        return $this->subject("[$this->appName] Your OTP Code")
                    ->view('emails.otp_register')
                    ->with([
                        'otp'           => $this->otp,
                        'customerName'  => $this->customerName,
                        'expiryMinutes' => $this->expiryMinutes,
                        'appName'       => $this->appName,
                        'appUrl'        => $this->appUrl,
                        'supportEmail'  => $this->supportEmail,
                    ]);
    }
}
