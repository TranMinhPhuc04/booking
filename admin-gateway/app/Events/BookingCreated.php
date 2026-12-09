<?php

namespace App\Events;

use App\Models\Booking;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;



class BookingCreated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public Booking $booking;

    public function __construct(Booking $booking)
    {
        $this->booking = $booking;
    }

    // Channel công khai, FE có thể subscribe echo.channel('public-updates')
    public function broadcastOn()
    {
        return new Channel('public-updates');
    }

    // Tên event mà FE sẽ listen
    public function broadcastAs()
    {
        return 'booking.created';
    }

    // Payload gửi kèm
    public function broadcastWith()
    {
        return [
            'message' => "have a booking created",
        ];
    }
}
