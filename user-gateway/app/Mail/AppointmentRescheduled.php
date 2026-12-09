<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class AppointmentRescheduled extends Mailable
{
    use Queueable, SerializesModels;

    public $customerName;
    public $bookingCode;
    public $bookingDateTime;
    public $salonName;
    public $salonLocation;
    public $salonAddress;
    public $salonCity;
    public $services;
    public $totalServiceAmount;
    public $deposit;
    public $balance;
    public $therapists;
    public $consentLink1;
    public $consentLink2;
    public $hotline;
    public $website;
    public $salonEmail;

    /**
     * @param array $data Common data from controller
     */
    public function __construct(array $data)
    {
        $this->customerName        = $data['customerName'];
        $this->bookingCode         = $data['bookingCode'];
        $this->bookingDateTime     = $data['bookingDateTime'];
        $this->salonName           = $data['salonName'];
        $this->salonLocation       = $data['salonLocation'];
        $this->salonAddress        = $data['salonAddress'];
        $this->salonCity           = $data['salonCity'] ?? '';
        $this->services            = $data['services'];
        $this->totalServiceAmount  = $data['totalServiceAmount']; // ← gán ở đây
        $this->deposit             = $data['deposit'];
        $this->balance             = $data['balance'];
        $this->therapists = $data['therapists'] ?? [];
        $this->consentLink1 = $data['consentLink1'] ?? null;
        $this->consentLink2 = $data['consentLink2'] ?? null;
        $this->hotline      = $data['hotline'] ?? null;
        $this->website      = $data['website'] ?? null;
        $this->salonEmail   = $data['salonEmail'] ?? null;
    }

    public function build()
    {
        $data = [
            'customerName'       => $this->customerName,
            'bookingCode'        => $this->bookingCode,
            'bookingDateTime'    => $this->bookingDateTime,
            'salonName'          => $this->salonName,
            'salonLocation'      => $this->salonLocation,
            'salonAddress'       => $this->salonAddress,
            'services'           => $this->services,
            'totalServiceAmount' => $this->totalServiceAmount,
            'deposit'            => $this->deposit,
            'balance'            => $this->balance,
            'therapists' => $this->therapists,
            'consentLink1' => $this->consentLink1,
            'consentLink2' => $this->consentLink2,
            'hotline'      => $this->hotline,
            'website'      => $this->website,
            'salonEmail'   => $this->salonEmail,


        ];

        // Log data truyền vào để debug
        //    \Log::error('AppointmentRescheduled Mail Data', $data);

        $tenantName = \Eds\EdsPackage\Models\Tenant::current()->name ?? $this->salonName;
        $fromName = $tenantName;
        if (!empty($this->salonName)) {
            $fromName = $tenantName . '-' . $this->salonName;
        }

        return $this->subject("Appointment Reschedule Confirmation | Booking ID: {$this->bookingCode}")
            ->from('monica@komobook.com', $fromName)
            ->replyTo('noreply@komobook.com', 'No Reply')
            ->view('emails.updated_booking')
            ->with($data);
    }
}
