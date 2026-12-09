<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class SendEmailController extends Controller
{
    public function sendInvoice(Request $request)
    {
        try {
            // Lấy dữ liệu từ request body và validate
            $data = $request->validate([
                'customerName' => 'required|string',
                'bookingId' => 'required|string',
                'bookingDateTime' => 'required|string',
                'deposit' => 'required|numeric',
                'balance' => 'required|numeric',
                'services' => 'required|array',
                'salonLocation' => 'required|string',
                'salonName' => 'required|string',
                'email' => 'required|email',
            ]);

            // Gửi email với template Blade
            Mail::send('emails.invoice', $data, function ($message) use ($data) {
                $message->to($data['email'])
                    ->subject('Your Salon Booking Invoice')
                    ->from('infra@komobook.com', 'Komobook Salon');
            });

            return response()->json([
                'success' => true,
                'message' => 'Email sent successfully!',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to send email.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
