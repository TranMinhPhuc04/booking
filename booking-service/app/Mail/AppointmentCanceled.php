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
    public $totalServiceAmount;  // tổng ban đầu
    public $totalRemaining;      // tổng còn lại sau hủy
    public $salonName;
    public $salonLocation;
    public $salonAddress;
    public $rebookLink;
    public $sudomain;

    public function __construct(array $data)
    {
        $this->customerName      = $data['customerName'];
        $this->bookingCode       = $data['bookingCode'];
        $this->bookingDateTime   = $data['bookingDateTime'];
        $this->services          = $data['services'];
        $this->remainingServices = $data['remainingServices'] ?? [];

        // **Sửa ở đây: không dùng $this->$totalServiceAmount và key không có dấu $**
        $this->totalServiceAmount = $data['totalServiceAmount'] ?? 0;
        $this->totalRemaining     = $data['totalRemaining']    ?? 0;

        $this->salonName      = $data['salonName'];
        $this->salonLocation  = $data['salonLocation'] ?? '';
        $this->salonAddress   = $data['salonAddress']  ?? '';
        $this->rebookLink     = $data['rebookLink'];
        $this->sudomain       = $data['sudomain']
            ?? \Eds\EdsPackage\Models\Tenant::current()->domain
            ?? 'soma';
    }

    public function build()
    {
        return $this
            ->subject("Appointment Canceled – Booking #{$this->bookingCode}")
            ->from('monica@mykomo.co', \Eds\EdsPackage\Models\Tenant::current()->name ?? $this->salonName)
            ->replyTo('noreply@mykomo.co', 'No Reply')
            ->view('emails.appointment_canceled')
            ->with([
                'customerName'        => $this->customerName,
                'bookingCode'         => $this->bookingCode,
                'bookingDateTime'     => $this->bookingDateTime,
                'services'            => $this->services,
                'remainingServices'   => $this->remainingServices,
                'totalServiceAmount'  => $this->totalServiceAmount,  // tổng ban đầu
                'totalRemaining'      => $this->totalRemaining,      // tổng còn lại sau hủy
                'salonName'           => $this->salonName,
                'salonLocation'       => $this->salonLocation,
                'salonAddress'        => $this->salonAddress,
                'rebookLink'          => $this->rebookLink,
                'sudomain'            => $this->sudomain,
            ]);
    }
}
