<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class AppointmentCanceled extends Mailable
{
    use Queueable, SerializesModels;

    public $customerName;
    public $bookingCode;
    public $bookingDateTime;
    public $services;
    public $remainingServices;
    public $totalRemaining;
    public $salonName;
    public $salonLocation;
    public $salonAddress;
    public $salonCity;
    public $rebookLink;
    public $sudomain;

    public function __construct(array $data)
    {
        $this->customerName      = $data['customerName'];
        $this->bookingCode       = $data['bookingCode'];
        $this->bookingDateTime   = $data['bookingDateTime'];
        $this->services          = $data['services'];
        $this->remainingServices = $data['remainingServices'] ?? [];
        $this->totalRemaining    = $data['totalRemaining'] ?? 0;
        $this->salonName         = $data['salonName'];
        $this->salonLocation     = $data['salonLocation'] ?? '';
        $this->salonAddress      = $data['salonAddress']  ?? '';
        $this->salonCity         = $data['salonCity'] ?? '';
        $this->rebookLink        = $data['rebookLink'];
        $this->sudomain          = $data['sudomain']      ?? \Eds\EdsPackage\Models\Tenant::current()->domain ?? 'soma';
    }

    public function build()
    {
        $tenantName = \Eds\EdsPackage\Models\Tenant::current()->name ?? $this->salonName;
        $fromName = $tenantName;
        if (!empty($this->salonName)) {
            $fromName = $tenantName . '-' . $this->salonName;
        }

        return $this
            ->subject("Appointment Canceled – Booking #{$this->bookingCode}")
            ->from('monica@komobook.com', $fromName)
            ->replyTo('noreply@komobook.com', 'No Reply')
            ->view('emails.appointment_canceled')
            ->with([
                'customerName'      => $this->customerName,
                'bookingCode'       => $this->bookingCode,
                'bookingDateTime'   => $this->bookingDateTime,
                'services'          => $this->services,
                'remainingServices' => $this->remainingServices,
                'totalRemaining'    => $this->totalRemaining,
                'salonName'         => $this->salonName,
                'salonLocation'     => $this->salonLocation,
                'salonAddress'      => $this->salonAddress,
                'rebookLink'        => $this->rebookLink,
                'sudomain'          => $this->sudomain,
            ]);
    }
}
