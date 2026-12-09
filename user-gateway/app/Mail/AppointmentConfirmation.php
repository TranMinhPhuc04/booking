<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class AppointmentConfirmation extends Mailable
{
    use Queueable, SerializesModels;

    // Các biến mà Blade cần sử dụng
    public $customerName;
    public $customerPhone;
    public $customerEmail;
    public $bookingCode;
    public $service;             // string hoặc array nếu nhiều dịch vụ
    public $bookingDateTime;     // string đã format
    public $salonAddress;
    public $salonCity;
    public $deposit;             // int (cents)
    public $remaining;           // int (cents)
    public $hotline;
    public $website;
    public $salonName;
    public $salonEmail;
    public $consentFormLink;
    public $termsLink;
    public $privacyLink;
    public $keyword;             // dùng cho phần Pre‐Care condition
    public $therapists; 
    /**
     * @param array $data  mảng truyền vào constructor
     *   - customerName, customerPhone, customerEmail
     *   - bookingCode, service, bookingDateTime
     *   - salonName, salonAddress, salonEmail
     *   - deposit, remaining, hotline, website
     *   - consentFormLink, termsLink, privacyLink, keyword (nếu có)
     */
    public function __construct(array $data)
    {
        $this->customerName     = $data['customerName'];
        $this->customerPhone    = $data['customerPhone'];
        $this->customerEmail    = $data['customerEmail'];
        $this->bookingCode      = $data['bookingCode'];
        $this->service          = $data['service'];
        $this->bookingDateTime  = $data['bookingDateTime'];
        $this->salonName        = $data['salonName'];
        $this->salonAddress     = $data['salonAddress'];
        $this->salonCity        = $data['salonCity'] ?? '';
        $this->salonEmail       = $data['salonEmail'];
        $this->deposit          = $data['deposit'];
        $this->remaining        = $data['remaining'];
        $this->hotline          = $data['hotline'];
        $this->website          = $data['website'];
        $this->consentFormLink  = $data['consentFormLink'];
        $this->termsLink        = $data['termsLink'];
        $this->privacyLink      = $data['privacyLink'];
        $this->keyword          = $data['keyword'] ?? null;
        $this->therapists       = $data['therapists'] ?? [];
    }

    public function build()
    {
        $tenantName = \Eds\EdsPackage\Models\Tenant::current()->name ?? $this->salonName;
        $fromName = $tenantName;
        if (!empty($this->salonName)) {
            $fromName = $tenantName . '-' . $this->salonName;
        }

        return $this
            ->subject("Appointment Confirmation – Booking #{$this->bookingCode}")
            ->from('monica@komobook.com', $fromName)
            ->replyTo('noreply@komobook.com', 'No Reply')
            ->view('emails.appointment_confirmation');
    }
}
