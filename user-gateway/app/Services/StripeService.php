<?php

namespace App\Services;

use Stripe\Stripe;
use Stripe\PaymentIntent;
use Exception;

class StripeService
{
    public function __construct()
    {
        Stripe::setApiKey(config('services.stripe.secret'));
    }

    // Tạo Payment Intent (thanh toán thẻ)
    public function createPaymentIntent($amount, $currency = 'usd', $metadata = [])
    {
        try {
            return PaymentIntent::create([
                'amount' => $amount * 100, // Stripe dùng đơn vị cent
                'currency' => $currency,
                'description' => 'Payment for order',
                'metadata' => $metadata,
            ]);
        } catch (Exception $e) {
            throw new Exception('Error creating payment intent: ' . $e->getMessage());
        }
    }
}
