<?php

use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\BookingStatusHistoryController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\VoucherController;
use App\Http\Controllers\Api\VoucherCampaignController;
use App\Http\Controllers\Api\MemberRuleController;
use App\Http\Controllers\Api\RosterController;
use App\Http\Controllers\Api\CouponController;
use App\Http\Controllers\Api\UserVoucherController;

use Illuminate\Support\Facades\Route;

Route::get('/api/documentation', function () {
    return view('l5-swagger::index');
});


Route::apiResource('rosters', RosterController::class);
Route::apiResource('bookings', BookingController::class);

Route::post('bookings/importBulk', [BookingController::class, 'importBulk']);
Route::put('bookings/{booking}/cancel', [BookingController::class, 'cancel']);
Route::put('/service-bookings/{id}', [BookingController::class, 'updateServiceBooking']);
Route::put('/service-bookings/{id}/assign', [BookingController::class, 'assignTherapist']);
Route::post('/downgradeApprovedToWaiting', [BookingController::class, 'downgradeApprovedToWaiting']);
Route::get('/customer/by-phone/{phone}', [BookingController::class, 'getCustomerByPhone']);

Route::prefix('customers')->group(function () {
    Route::get('/', [CustomerController::class, 'index']);         // Danh sách
    Route::post('/', [CustomerController::class, 'store']);        // Tạo mới
    Route::get('{id}', [CustomerController::class, 'show']);       // Xem chi tiết
    Route::put('{id}', [CustomerController::class, 'update']);     // Cập nhật
    Route::delete('{id}', [CustomerController::class, 'destroy']); // Xoá mềm
    Route::get('/search/first-name', [CustomerController::class, 'searchByFirstName']); // Search by first name
    
    // Customer Notes
    Route::post('{id}/notes', [CustomerController::class, 'createNote']); // Tạo note với upload ảnh
    Route::get('{id}/notes', [CustomerController::class, 'getNotes']);    // Lấy danh sách notes
    Route::put('notes/{noteId}', [CustomerController::class, 'updateNote']); // Cập nhật note
    Route::delete('notes/{noteId}', [CustomerController::class, 'deleteNote']); // Xóa note
});

// Lấy danh sách tất cả rule tạm (dùng để dropdown/filter)
Route::apiResource('member-rules', MemberRuleController::class);
Route::get('/categories', function () {
    dd(123);
});

Route::put('partialPayment/{booking}', [BookingController::class, 'partialPayment']);
Route::put('/bookingCheckout/{id}', [BookingController::class, 'checkout']);
Route::put('bookingsComments/{booking}', [BookingController::class, 'addComment']);
Route::get('bookings/{booking}/finance', [BookingController::class, 'getFinanceInfo']);
Route::get('bookings/{booking}/test-finance', [BookingController::class, 'testFinanceLogic']);

// Service deposit routes
Route::put('bookings/{booking}/service-deposits', [BookingController::class, 'updateServiceDeposits']);
Route::get('bookings/{booking}/service-deposits', [BookingController::class, 'getServiceDeposits']);

// Quick panel bulk update: services and customer contact fields
Route::put('editBooking/{booking}', [BookingController::class, 'quickPanelUpdate']);

// Voucher routes
Route::prefix('vouchers')->group(function () {
    Route::get('/', [VoucherController::class, 'index']);           // Danh sách vouchers (staff)
    Route::get('/stats', [VoucherController::class, 'stats']);      // Thống kê vouchers
    Route::post('/validate', [VoucherController::class, 'validate']); // Kiểm tra voucher
    Route::post('/check-phone-usage', [VoucherController::class, 'checkPhoneUsage']); // Kiểm tra số điện thoại đã sử dụng voucher chưa
    Route::post('/apply', [VoucherController::class, 'apply']);     // Áp dụng voucher (mảng voucher codes + sdt)
    Route::post('/get-request', [VoucherController::class, 'getVoucherRequest']); // Lấy thông tin voucher nhanh (có phone)
    Route::get('/{id}', [VoucherController::class, 'show']);        // Chi tiết voucher
    Route::post('/remove-from-booking', [VoucherController::class, 'deleteVoucherbyBookingId']); // Xóa voucher khỏi booking
    Route::get('/get-by-booking-id/{bookingId}', [VoucherController::class, 'getVoucherByBookingId']); // Lấy voucher theo booking ID
    Route::get('/get-by-phone/{phone}', [VoucherController::class, 'getVoucherByPhone']); // Lấy voucher theo số điện thoại
});

// Voucher Campaign routes
Route::prefix('voucher-campaigns')->group(function () {
    Route::get('/', [VoucherCampaignController::class, 'index']);           // Danh sách campaigns
    Route::post('/', [VoucherCampaignController::class, 'store']);          // Tạo campaign
    Route::get('/stats', [VoucherCampaignController::class, 'stats']);      // Thống kê campaigns
    Route::get('/active', [VoucherCampaignController::class, 'getActiveCampaign']); // Lấy campaign active
    Route::get('/{id}', [VoucherCampaignController::class, 'show']);        // Chi tiết campaign
    Route::put('/{id}', [VoucherCampaignController::class, 'update']);      // Cập nhật campaign
    Route::delete('/{id}', [VoucherCampaignController::class, 'destroy']);  // Xóa campaign
});

// Grand Opening Special routes
Route::prefix('grand-opening')->group(function () {
    Route::get('/info', [VoucherCampaignController::class, 'getGrandOpeningInfo']);           // Thông tin campaign
    Route::get('/customers', [VoucherCampaignController::class, 'getGrandOpeningCustomers']); // Danh sách khách hàng
    Route::post('/create-voucher', [VoucherCampaignController::class, 'createGrandOpeningVoucher']); // Tạo voucher
});

Route::get('bookings/{booking}/debug-payment', [BookingController::class, 'debugPaymentHistory']);
Route::get('bookings/{booking}/payment-history', [BookingController::class, 'getPaymentHistory']);

// Coupon routes
Route::prefix('coupons')->group(function () {
    Route::get('/', [CouponController::class, 'index']);                               // Lấy tất cả coupons
    Route::get('/by-phone', [CouponController::class, 'getCouponsByPhone']);           // Lấy coupons chưa sử dụng theo SĐT
    Route::get('/all-by-phone', [CouponController::class, 'getAllCouponsByPhone']);    // Lấy tất cả coupons theo SĐT
    Route::post('/apply', [CouponController::class, 'applyCoupon']);                   // Áp dụng coupon
    Route::delete('/{id}', [CouponController::class, 'destroy']); // thêm dòng này
    Route::get('/{couponCode}', [CouponController::class, 'getCouponDetails']);        // Chi tiết coupon
});

// UserVoucher routes
Route::prefix('user-vouchers')->group(function () {
    Route::get('/', [UserVoucherController::class, 'index']);           // Lấy voucher của user
    Route::post('/', [UserVoucherController::class, 'store']);          // Tạo voucher cho user
    Route::post('/use', [UserVoucherController::class, 'use']);         // Sử dụng voucher
    Route::post('/check', [UserVoucherController::class, 'check']);     // Kiểm tra voucher có thể sử dụng
    Route::get('/stats', [UserVoucherController::class, 'stats']);      // Thống kê voucher của user
    Route::get('/{id}', [UserVoucherController::class, 'show']);        // Chi tiết UserVoucher
});

// Booking Status History routes
Route::get('/booking-status-history', [BookingStatusHistoryController::class, 'index']);
Route::get('/booking-status-history/{bookingId}', [BookingStatusHistoryController::class, 'show']);