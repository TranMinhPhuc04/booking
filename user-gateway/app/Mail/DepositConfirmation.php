<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class DepositConfirmation extends Mailable
{
    use Queueable, SerializesModels;

    public $customerName;
    public $bookingCode;
    public $services;           // string hoặc array
    public $bookingDateTime;
    public $salonName;
    public $salonAddress;
    public $salonCity;
    public $deposit;         // int (cents)
    public $remaining;       // int (cents)
    public $hotline;
    public $website;
    public $salonEmail;

    public function __construct(array $data)
    {
        $this->customerName     = $data['customerName'];
        $this->bookingCode      = $data['bookingCode'];
        $this->services         = $data['services'];
        $this->bookingDateTime  = $data['bookingDateTime'];
        $this->salonName        = $data['salonName'];
        $this->salonAddress     = $data['salonAddress'];
        $this->salonCity        = $data['salonCity'] ?? '';
        $this->deposit          = $data['deposit'];
        $this->remaining        = $data['remaining'];
        $this->hotline          = $data['hotline'];
        $this->website          = $data['website'];
        $this->salonEmail       = $data['salonEmail'];
    }

    public function build()
    {
        $tenantName = \Eds\EdsPackage\Models\Tenant::current()->name ?? $this->salonName;
        $fromName = $tenantName;
        if (!empty($this->salonName)) {
            $fromName = $tenantName . '-' . $this->salonName;
        }
        return $this
            ->subject("Deposit Confirmation – Booking #{$this->bookingCode}")
            ->from('monica@komobook.com', $fromName)
            ->replyTo('noreply@komobook.com', 'No Reply')
            ->view('emails.deposit_confirmation');
    }
}
