<?php

use App\Http\Controllers\Api\Auth\LoginController;
use App\Http\Controllers\Api\Auth\RegisterController;
use App\Http\Controllers\Api\Payment\StripeWebhookController;
use App\Http\Controllers\Api\Auth\ResetPasswordController;
use App\Http\Controllers\Api\Booking\BookingController;
use App\Http\Controllers\Api\Location\LocationController;
use App\Http\Controllers\Api\Payment\PaymentController;
use App\Http\Controllers\Api\Therapist\TherapistController;
use App\Http\Controllers\Api\Customer\CustomerController;
use App\Http\Controllers\Api\MemberRule\MemberRuleController;
use App\Http\Controllers\ServiceController;
use App\Http\Middleware\JwtAuthenticate;
use Eds\EdsPackage\Models\Tenant;
use Eds\EdsPackage\Services\BookingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Log;
use App\Http\Controllers\Api\HomeController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::group(['prefix' => 'auth'], function () {
    Route::post('register', [RegisterController::class, 'register'])->name('register');
    Route::post('login', [LoginController::class, 'login'])->name('login');
});

Route::post('/password/pincode', [ResetPasswordController::class, 'sendResetPincode']);
Route::post('/password/reset', [ResetPasswordController::class, 'resetPassword']);

Route::middleware(JwtAuthenticate::class)->group(
    function () {
        Route::get('/dashboard', function () {
            return "Welcome to dashboard";
        });

        Route::get('auth/me', [LoginController::class, 'getMe']);
    }
);

Route::prefix('bookings')->group(function () {
    Route::get('/', [BookingController::class, 'index']);  // Get all service groups
    Route::post('/', [BookingController::class, 'store']);  // Create a new service group
    Route::get('{id}', [BookingController::class, 'show']);  // Show a specific service group
    // Show a specific service group
    // Route::put('{id}', [BookingController::class, 'update']);  // Update a service group
    // Delete a service group


});

Route::post('/importBulkBooking', [BookingController::class, 'importBulkBooking']); 
Route::put('service-booking/{id}', [BookingController::class, 'bookingservice']);  // Update a service group
Route::get('customer/by-phone/{phone}', [BookingController::class, 'getCustomerbyPhone']);

Route::get('categories', function () {
    $bookingService = new BookingService();
    $categories = $bookingService->getServices();
    return response()->json(['categories' => $categories]);
});
Route::get('tenant-by-domain', [LocationController::class, 'getTenantByDomain']);

Route::prefix('stripe')->group(function () {
    Route::post('/payment', [PaymentController::class, 'createPaymentIntent']);
   Route::post('/paymentIntentAffterPay', [PaymentController::class, 'createPaymentIntentAffterPay']);
    Route::post('/resendPaymentLink', [PaymentController::class, 'resendPaymentLink']);
 Route::post('/resendPaymentLinkAfterPay', [PaymentController::class, 'resendPaymentLinkAfterPay']);
    Route::post('/payment-link', [PaymentController::class, 'createPaymentLink']); // New route for payment link
    Route::post('/paymentLink-afterPay', [PaymentController::class, 'createAfterpayLink']); // New route for payment link
    Route::post('/webhook', [PaymentController::class, 'handleWebhook']);
});

// Correct route definition for the BookingController's getBookingTransactions method
Route::get('getBookingTransactions', [PaymentController::class, 'getBookingTransactions']);
Route::get('getBookingSummary', [PaymentController::class, 'getBookingSummary']);


Route::prefix('therapists')->group(function () {
    Route::get('/', [TherapistController::class, 'getTherapist']);
    Route::post('/', [TherapistController::class, 'store']);
    Route::get('{id}', [TherapistController::class, 'show']);
    Route::put('{id}', [TherapistController::class, 'update']);
    Route::delete('{id}', [TherapistController::class, 'destroy']);
});

use App\Http\Controllers\SendEmailController;

Route::post('/test-broadcast', [HomeController::class, 'sendNotification']);

Route::post('/send-invoice', [SendEmailController::class, 'sendInvoice']);
Route::get('/qrcode', [\App\Http\Controllers\QrCodeController::class, 'generate']);
