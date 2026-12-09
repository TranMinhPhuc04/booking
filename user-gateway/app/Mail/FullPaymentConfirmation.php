<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class FullPaymentConfirmation extends Mailable
{
    use Queueable, SerializesModels;

    public $customerName;
    public $bookingCode;
    public $serviceNames;      // mảng string
    public $bookingDateTime;
    public $salonName;
    public $salonAddress;
    public $salonCity;
    public $totalBill;         // int cents
    public $hotline;
    public $website;
    public $salonEmail;

    public function __construct(array $data)
    {
        $this->customerName     = $data['customerName'];
        $this->bookingCode      = $data['bookingCode'];
        $this->serviceNames     = $data['serviceNames'];
        $this->bookingDateTime  = $data['bookingDateTime'];
        $this->salonName        = $data['salonName'];
        $this->salonAddress     = $data['salonAddress'];
        $this->salonCity        = $data['salonCity'] ?? '';
        $this->totalBill        = $data['totalBill'];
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
            ->subject("Full Payment Confirmation – Booking #{$this->bookingCode}")
            ->from($this->salonEmail, $fromName)
            ->view('emails.payment_full_confirmation');
    }
}
