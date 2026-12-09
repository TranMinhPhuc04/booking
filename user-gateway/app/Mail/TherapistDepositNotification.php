<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class TherapistDepositNotification extends Mailable
{
    use Queueable, SerializesModels;

    public $therapistName;
    public $bookingCode;
    public $serviceName;
    public $serviceFromTime;
    public $serviceToTime;
    public $customerName;
    public $customerPhone;
    public $salonName;
    public $salonAddress;
    public $salonCity;
    public $deposit;            // int cents
    public $salonDomain;

    public function __construct(array $data)
    {
        $this->therapistName    = $data['therapistName'];
        $this->bookingCode      = $data['bookingCode'];
        $this->serviceName      = $data['serviceName'];
        $this->serviceFromTime  = $data['serviceFromTime'];
        $this->serviceToTime    = $data['serviceToTime'];
        $this->customerName     = $data['customerName'];
        $this->customerPhone    = $data['customerPhone'];
        $this->salonName        = $data['salonName'];
        $this->salonAddress     = $data['salonAddress'];
        $this->salonCity        = $data['salonCity'] ?? '';
        $this->deposit          = $data['deposit'];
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
            ->subject("Deposit Received – Booking #{$this->bookingCode}")
            ->from("noreply@{$this->salonDomain}", $fromName)
            ->view('emails.therapist_deposit_notification');
    }
}
