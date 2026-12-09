<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class CustomLinkMail extends Mailable
{
    use Queueable, SerializesModels;

public $brandName;
public $inviterName;
public $acceptUrl;
    /**
     * @param  string  $link  The URL passed in the payload (udoc)
     */
public function __construct(string $brandName, string $inviterName, string $acceptUrl)
{
    $this->brandName   = $brandName;
    $this->inviterName = $inviterName;
    $this->acceptUrl   = $acceptUrl;
}

public function build()
{
    return $this->subject('Invite to ' . $this->brandName)
                ->view('emails.custom_link')
                ->with([
                    'brandName'   => $this->brandName,
                    'inviterName' => $this->inviterName,
                    'acceptUrl'   => $this->acceptUrl,
                ]);
}
}
