<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class TherapistNewBookingNotification extends Mailable
{
    use Queueable, SerializesModels;

    public $therapistName;
    public $bookingCode;
    public $customerName;
    public $customerPhone;
    public $customerEmail;
    public $serviceName;       // string
    public $serviceFromTime;
    public $serviceToTime;
    public $salonName;
    public $salonAddress;
    public $salonCity;
    public $salonDomain;

    public function __construct(array $data)
    {
        $this->therapistName    = $data['therapistName'];
        $this->bookingCode      = $data['bookingCode'];
        $this->customerName     = $data['customerName'];
        $this->customerPhone    = $data['customerPhone'];
        $this->customerEmail    = $data['customerEmail'];
        $this->serviceName      = $data['serviceName'];
        $this->serviceFromTime  = $data['serviceFromTime'];
        $this->serviceToTime    = $data['serviceToTime'];
        $this->salonName        = $data['salonName'];
        $this->salonAddress     = $data['salonAddress'];
        $this->salonCity        = $data['salonCity'] ?? '';
        $this->salonDomain      = $data['salonDomain'] ?? 'komobook.com';
    }

    public function build()
    {
        $tenantName = \Eds\EdsPackage\Models\Tenant::current()->name ?? $this->salonName;
        $fromName = $tenantName;
        if (!empty($this->salonName)) {
            $fromName = $tenantName . '-' . $this->salonName;
        }
        return $this
            ->subject("New Booking Assigned – #{$this->bookingCode}")
            ->from("noreply@{$this->salonDomain}", $fromName)
            ->view('emails.therapist_new_booking');
    }
}
