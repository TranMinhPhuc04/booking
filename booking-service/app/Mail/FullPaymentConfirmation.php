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
        $this->totalBill        = $data['totalBill'];
        $this->hotline          = $data['hotline'];
        $this->website          = $data['website'];
        $this->salonEmail       = $data['salonEmail'];
    }

    public function build()
    {
        return $this
            ->subject("Full Payment Confirmation – Booking #{$this->bookingCode}")
            ->from($this->salonEmail, $this->salonName)
            ->view('emails.payment_full_confirmation');
    }
}
