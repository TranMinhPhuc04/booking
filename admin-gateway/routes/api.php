<?php

use App\Http\Controllers\Api\Tenant\TenantController;
use App\Http\Controllers\Api\Auth\LoginController;
use App\Http\Controllers\Api\Auth\EmployeeAuthController;
use App\Http\Controllers\Api\Auth\OtpController;
use App\Http\Controllers\Api\Auth\PermissionController as AuthPermissionController;
use App\Http\Controllers\Api\Roster\RosterController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Auth\RegisterController;
use App\Http\Controllers\Api\Auth\SaleAuthController;
use App\Http\Controllers\Api\Booking\BookingController;
use App\Http\Controllers\Api\Customer\CustomerController;
use App\Http\Controllers\Api\MemberRule\MemberRuleController;

use App\Http\Controllers\Api\Category\CategoryController;
use App\Http\Controllers\Api\ConsentForm\ConsentFormController;
use App\Http\Controllers\Api\Dog\DogController;
use App\Http\Controllers\Api\Kpis\KpisController;
use App\Http\Controllers\Api\KpisDashboard\KpisDasboardController;
use App\Http\Controllers\Api\UserRoleController;
use App\Http\Controllers\Api\User\UserManagementController;

use App\Http\Controllers\Api\HomeController;
use App\Http\Controllers\Api\Therapist\TherapistController;
use App\Http\Controllers\Api\Location\LocationController;
use App\Http\Controllers\Api\Service\ServiceController;
use App\Http\Controllers\Api\ServiceGroup\ServiceGroupController;
use App\Http\Controllers\Api\AfterCare\AfterCareController;
use App\Http\Controllers\Api\RevenueTarget\RevenueTargetController;
use App\Http\Controllers\Api\UploadController;
use App\Http\Middleware\JwtAuthenticate;
use App\Http\Middleware\AttachTenantForEmployee;
use App\Http\Middleware\ResolveUserPayload;
use Illuminate\Support\Facades\Storage;
use App\Http\Controllers\Api\QuizQuestion\QuizQuestionController;
use App\Http\Controllers\Api\Coupon\CouponController;
use App\Http\Controllers\Api\Role\RoleController;
use App\Http\Controllers\Api\Permission\PermissionController;
use App\Http\Controllers\Api\Permission\UserPermissionController as GatewayUserPermissionController;
use App\Http\Controllers\Api\DistanceController;
use App\Http\Controllers\Api\TimeSheet\TimeSheetController;
use App\Http\Controllers\Api\AdminSetupController;
use App\Http\Controllers\Api\Payment\PaymentController;

// Payment - 9Pay Integration (Public routes - no auth required)
Route::prefix('payment')->group(function () {
    Route::get('/test-connection', [PaymentController::class, 'testConnection']); // GET /api/payment/test-connection - Test connection
    Route::post('/create', [PaymentController::class, 'create']); // POST /api/payment/create
    
    Route::post('/create-intent', [PaymentController::class, 'createIntent']); // POST /api/payment/create-intent - Tạo intent payment link
    Route::get('/test', [PaymentController::class, 'test']); // GET /api/payment/test - Test endpoint
    Route::get('/return', [PaymentController::class, 'return'])->name('payment.return'); // GET /api/payment/return - Callback
    Route::post('/webhook', [PaymentController::class, 'webhook'])->name('payment.webhook'); // POST /api/payment/webhook - Webhook
    Route::post('/query', [PaymentController::class, 'query']); // POST /api/payment/query - Tra cứu trạng thái
});

Route::group(['prefix' => 'auth'], function () {
    Route::post('login', LoginController::class);
    Route::post('register', RegisterController::class);
    Route::post('change-password', [RegisterController::class, 'changePassword'])->middleware(JwtAuthenticate::class);
    
    // OTP APIs
    Route::post('send-otp', [OtpController::class, 'sendOtp']);
    Route::post('verify-otp', [OtpController::class, 'verifyOtp']);
    Route::post('resend-otp', [OtpController::class, 'resendOtp']);
    
    // Permissions API - requires JWT token
    Route::get('permissions', [AuthPermissionController::class, 'getPermissions'])->middleware(JwtAuthenticate::class);
});
// employee LOGIN
Route::post('admin/resetPassword', [RegisterController::class, 'resetPassword']);

Route::get('/service-bookings/export', [RosterController::class, 'exportBookingIds']);
Route::get('/test-export-bookings', [RosterController::class, 'exportBooking']);
Route::put('admin/profile', [RegisterController::class, 'updateProfile']);

Route::prefix('employee')->group(function () {
    Route::post('register', [EmployeeAuthController::class, 'register']);
    Route::post('reset-password', [EmployeeAuthController::class, 'resetPassword']);
    Route::put('profile', [EmployeeAuthController::class, 'editProfile'])->middleware(JwtAuthenticate::class);
    Route::get('locations', [LocationController::class, 'getLocation']);
    Route::get('rosters/week-view', [RosterController::class, 'getRosterWeekView']);


    // ✅ Route mới:
    Route::get('therapists-unregistered', [EmployeeAuthController::class, 'getUnregisteredTherapists']);
});




Route::prefix('locations')->group(function () {
    Route::get('/', [LocationController::class, 'getLocation']);
    Route::post('/', [LocationController::class, 'store']);
    Route::get('{id}/business-hours', [LocationController::class, 'getBusinessHours']);
    Route::get('{id}', [LocationController::class, 'show']);
    Route::put('{id}', [LocationController::class, 'update']);
    Route::delete('{id}', [LocationController::class, 'destroy']);
});
Route::middleware(JwtAuthenticate::class)->group(function () {
    Route::get('auth/getme', [LoginController::class, 'getMe']);
    Route::get('auth/me', [LoginController::class, 'getMe']);
    Route::resource('categories', CategoryController::class);
});

Route::prefix('rosters')
    ->middleware([
        ResolveUserPayload::class,       // parse JWT + đính user/payload nếu role là therapist|sale
    ])
    ->group(function () {
        // Index có thể truy cập mà không cần token, hoặc có token nhưng role khác cũng ok
        Route::get('/', [RosterController::class, 'index']);
        Route::get('/index2', [RosterController::class, 'index2']);
  Route::get('/getAllRostersSummary', [RosterController::class, 'getAllRostersSummary']);
 Route::get('/getAllRostersDetails', [RosterController::class, 'getAllRostersDetails']);
        Route::get('/bookingId', [RosterController::class, 'bookingId']);
        // week-view: nếu token + role therapist|sale -> có jwt_user, jwt_payload
        Route::get('/week-view', [RosterController::class, 'getRosterWeekView']);
        // v2 roster helpers
        Route::get('/v2/therapists-available', [RosterController::class, 'therapistsAvailableByDate']);
        Route::get('/v2/service-bookings-by-therapists', [RosterController::class, 'serviceBookingsByTherapists']);
        Route::get('/v2/revenue-by-date', [RosterController::class, 'totalRevenueByDate']);
    });

    Route::prefix('bookings')->group(function () {
    Route::get('/', [BookingController::class, 'index']);  // Get all service groups
    Route::post('/voucherSend', [BookingController::class, 'voucherSend']);  // Get all service groups
    Route::post('/', [BookingController::class, 'store']);  // Create a new service group
    Route::get('{id}', [BookingController::class, 'show']);  // Show a specific service group
    Route::put('{id}', [BookingController::class, 'update']);  // Update a service group
    // Delete a service group
});
    Route::put('bookingCheckout/{id}', [BookingController::class, 'bookingCheckout']);  // Update a service group
    Route::put('bookingsComments/{id}', [BookingController::class, 'bookingsComments']);
    Route::put('service-bookings/{id}', [BookingController::class, 'bookingservice']);
    Route::put('service-bookings/{id}/assign', [BookingController::class, 'assignTherapist']);
    Route::put('partialPayment/{id}', [BookingController::class, 'partialPayment']);

    Route::post('serviceBookingsPhotos/{id}', [BookingController::class, 'uploadPhotos']);
    Route::post('bookingsSalePhotos/{id}', [BookingController::class, 'uploadSalePhotos']);
    Route::post('uploadPdf', [BookingController::class, 'uploadPdf']);

    // Forward edit booking/service booking through gateway
    Route::put('editBooking/{booking}', [BookingController::class, 'quickPanelUpdate']);


// LOCATIONs
Route::get('/getlocation', [LocationController::class, 'getLocation']);
Route::get('/getlocation/{id}', [LocationController::class, 'show']); // Lấy thông tin location theo ID

// REVERNUE TARGETS

Route::prefix('/targets/')->group(function () {
    Route::get('monthly', [RevenueTargetController::class, 'getAllRevenueTargetMonthly']);  // Get all monthly RevenueTarget
    Route::get('yearly', [RevenueTargetController::class, 'getAllRevenueTargetYearly']);
    Route::get('weekly', [RevenueTargetController::class, 'getAllRevenueTargetWeekly']);
    Route::post('monthly', [RevenueTargetController::class, 'storeMonthlyTarget']);  // Create a new service group
    Route::post('updateMonthlyTarget', [RevenueTargetController::class, 'updateMonthlyTarget']);
});

// SERVICES

Route::resource('services', ServiceController::class);
Route::get('getlistservice', [ServiceController::class, 'getListService']);
Route::put('updateTenantByDomain', [TenantController::class, 'updateTenantByDomain']);
Route::get('getServiceGroupsByLocationId/{id}', [LocationController::class, 'getServiceGroupsByLocationId']);
Route::get('getServiceGroupsByLocationId', [ServiceGroupController::class, 'index']);

Route::prefix('service-groups')->group(function () {
    Route::get('/', [ServiceGroupController::class, 'index']);  // Get all service groups
    Route::post('/', [ServiceGroupController::class, 'store']);  // Create a new service group
    Route::get('{id}', [ServiceGroupController::class, 'show']);  // Show a specific service group
    Route::get('/locations/{id}', [ServiceGroupController::class, 'showServiceGroupLocation']);  // Show a specific service group
    Route::put('{id}', [ServiceGroupController::class, 'update']);  // Update a service group
    Route::delete('{id}', [ServiceGroupController::class, 'destroy']);  // Delete a service group
});

Route::prefix('after-cares')->group(function () {
    Route::get('/slug/{slug}', [AfterCareController::class, 'showBySlug']);  // Public route - get by slug
    Route::get('/', [AfterCareController::class, 'index']);  // Get all after cares
    Route::post('/', [AfterCareController::class, 'store']);  // Create a new after care
    Route::get('{id}', [AfterCareController::class, 'show']);  // Show a specific after care
    Route::put('{id}', [AfterCareController::class, 'update']);  // Update an after care
    Route::delete('{id}', [AfterCareController::class, 'destroy']);  // Delete an after care
});

//                     Tennant Management                   //
Route::get('tenant-by-domain', [TenantController::class, 'getTenantByDomain']);
Route::get('/tenant/all', [TenantController::class, 'getAllTenants']);

Route::post('/downgradeApprovedToWaiting', [BookingController::class, 'downgradeApprovedToWaiting']);
Route::post('/tenant/update-by-domain', [TenantController::class, 'updateTenantByDomain']);
Route::prefix('tenant-management')->group(function () {

    // Tenant từ domain
    Route::get('/by-domain', [TenantController::class, 'getTenantByDomain']);
    Route::put('/by-domain', [TenantController::class, 'updateTenantByDomain']);


    // Gán/bỏ tenant cho ADMIN
    Route::post('/admins/{admin}/tenants', [TenantController::class, 'attachAdmin']);
    Route::delete('/admins/{admin}/tenants/{tenant}', [TenantController::class, 'detachAdmin']);

    // Gán/bỏ tenant cho SALE
    Route::post('/sales/{sale}/tenants', [TenantController::class, 'attachSale']);
    Route::delete('/sales/{sale}/tenants/{tenant}', [TenantController::class, 'detachSale']);

    // Lấy tenant của người dùng hiện tại
    Route::get('/me/tenants', [TenantController::class, 'index']);

    // Lấy tất cả user sale/admin dùng cho UI
    Route::get('/users', [TenantController::class, 'getAllUsers']);
    Route::get('{id}', [TenantController::class, 'show']);
    Route::put('{id}', [TenantController::class, 'update']);
});

// Tools - Cloudflare utilities
Route::prefix('tools/cloudflare')->group(function () {
    // Tạo subdomain tự động
    Route::post('/subdomain', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'createSubdomain']);
    
    // Tạo CNAME record
    Route::post('/cname', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'addCname']);
    
    // Tạo A record
    Route::post('/a-record', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'addARecord']);
    
    // Tạo subdomain + NPM proxy host với SSL
    Route::post('/subdomain-with-proxy', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'createSubdomainWithProxy']);
  
    // V2 ver2: hardcode AU config
    Route::post('/subdomain-with-proxyv2/ver2', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'createSubdomainWithProxyV2Ver2']);
    
    // Tạo subdomain + NPM proxy host với SSL - Staging (dùng IP)
    Route::post('/subdomain-with-proxy/staging', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'createSubdomainWithProxyStaging']);
    
    // Tạo subdomain + NPM proxy host với SSL - Production (dùng hostname)
    Route::post('/subdomain-with-proxy/prod', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'createSubdomainWithProxyProd']);
    
    // Tạo subdomain cho tenant
    Route::post('/tenant-subdomain', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'createTenantSubdomain']);
    
    // Lấy thông tin DNS record
    Route::get('/record/{name}', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'getRecord']);
    
    // Xóa DNS record
    Route::delete('/record/{name}', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'deleteRecord']);
    
    // Lấy danh sách DNS records
    Route::get('/records', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'listRecords']);
    
    // Lấy thông tin zone
    Route::get('/zone', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'getZoneInfo']);
    
        // Kiểm tra cấu hình Cloudflare
        Route::get('/config', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'checkConfig']);

        // Enable SSL cho domain hiện có
        Route::put('/enable-ssl/{domain}', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'enableSslForDomain']);

        // Tạo subdomain + NPM proxy tự động (như WordPress)
        Route::post('/auto-subdomain', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'createAutoSubdomain']);

        // Setup Wildcard DNS (*.mykomo.co) như WordPress Multisite
        Route::post('/setup-wildcard', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'setupWildcardDns']);

        // Force SSL generation cho domain
        Route::post('/force-ssl/{domain}', [\App\Http\Controllers\Api\Tools\CloudflareController::class, 'forceSslGeneration']);
});






// PLANNER
Route::get('/get-therapists', [TherapistController::class, 'getTherapist']);
Route::get('/get-therapists2', [TherapistController::class, 'getTherapist2']);
Route::get('/therapistsBookings', [TherapistController::class, 'therapistsBookings']);

Route::get('/getAvailabilityTime/{id}', [TherapistController::class, 'getAvailabilityTime']);
Route::get('/getbytypetherapist/{type}', [TherapistController::class, 'getbytypetherapist']);
Route::post('/getAvailableTherapistsByConditions', [TherapistController::class, 'getAvailableTherapistsByConditions']);
Route::put('/setAvailabilityTime/{id}', [TherapistController::class, 'setAvailabilityTime']);
Route::put('/setAvailabilityTimeByDate/{id}', [TherapistController::class, 'setAvailabilityTimeByDate']);
Route::put('/postDeleteAvailabilityTimeByDate/{id}', [TherapistController::class, 'postDeleteAvailabilityTimeByDate']);
Route::get('/getAvailabilityTimeByDate/{id}', [TherapistController::class, 'getAvailabilityTimeByDate']);
Route::get('/getAvailableTherapistsByBookingId/{id}', [TherapistController::class, 'getAvailableTherapistsByBookingId']);

Route::get('therapistsBusyTime-slots/{id}', [TherapistController::class, 'getBusySlots']);

// Therapist Busy Times Routes
Route::prefix('therapist-busy-times')->group(function () {
    Route::get('/', [TherapistController::class, 'getBusyTimes']);
    Route::post('/', [TherapistController::class, 'storeBusyTime']);
    Route::get('/by-location-service', [TherapistController::class, 'getBusyTimesByLocationAndService']); // GET /api/therapist-busy-times/by-location-service?date=2024-01-01&location_id=xxx&service_id=yyy
    Route::get('/therapist/{therapistId}', [TherapistController::class, 'getBusyTimesByTherapist']);
    Route::get('{id}', [TherapistController::class, 'getBusyTime']);
    Route::put('{id}', [TherapistController::class, 'updateBusyTime']);
    Route::delete('{id}', [TherapistController::class, 'deleteBusyTime']);
});

Route::prefix('therapists')->group(function () {
    Route::get('/getlisttherapists', [TherapistController::class, 'getListTherapistsPaginated']);
    Route::get('/', [TherapistController::class, 'getTherapist']);
    Route::post('/', [TherapistController::class, 'store']);
    Route::get('{id}', [TherapistController::class, 'show']);
    Route::put('{id}', [TherapistController::class, 'update']);
    Route::delete('{id}', [TherapistController::class, 'destroy']);
});


Route::prefix('member-rules')->group(function () {
    Route::get('/', [MemberRuleController::class, 'index']);         // Danh sách
    Route::post('/', [MemberRuleController::class, 'store']);        // Tạo mới
    Route::get('{id}', [MemberRuleController::class, 'show']);       // Xem chi tiết
    Route::put('{id}', [MemberRuleController::class, 'update']);     // Cập nhật
    Route::delete('{id}', [MemberRuleController::class, 'destroy']); // Xoá mềm
});
Route::prefix('customers')->group(function () {
    Route::get('/', [CustomerController::class, 'index']);         // Danh sách
    Route::get('/export', [CustomerController::class, 'export']);  // Export Excel
    Route::post('/', [CustomerController::class, 'store']);        // Tạo mới
    Route::get('{id}', [CustomerController::class, 'show']);       // Xem chi tiết
    Route::put('{id}', [CustomerController::class, 'update']);     // Cập nhật
    Route::delete('{id}', [CustomerController::class, 'destroy']); // Xoá mềm
    
    // Customer Notes
    Route::post('{id}/notes', [CustomerController::class, 'createNote']); // Tạo note với upload ảnh
    Route::get('{id}/notes', [CustomerController::class, 'getNotes']);    // Lấy danh sách notes
    Route::put('notes/{noteId}', [CustomerController::class, 'updateNote']); // Cập nhật note
    Route::delete('notes/{noteId}', [CustomerController::class, 'deleteNote']); // Xóa note
});

// Upload Image
Route::post('/upload-image', [UploadController::class, 'upload'])->name('api.upload.image');
// routes/api.php
Route::post('/test-broadcast', [HomeController::class, 'sendNotification']);
Route::apiResource('quiz-questions', QuizQuestionController::class);
Route::post('quiz-questions/import', [QuizQuestionController::class, 'import']);
Route::apiResource('consent-forms', ConsentFormController::class);
Route::post('consent-forms/{id}/save-answers', [ConsentFormController::class, 'saveAnswers']);
Route::post('consent-forms/{id}/submit', [ConsentFormController::class, 'submitForm']);

// Route chung - không cần middleware
Route::get('consent-forms/{id}/answers/{bookingId}', [ConsentFormController::class, 'getAnswers']);
Route::get('consent-forms/{id}/status/{bookingId}', [ConsentFormController::class, 'getStatus']);
Route::get('consent-forms/status/bulk/{bookingId}', [ConsentFormController::class, 'getBulkStatus']);
Route::get('consent-forms/service-booking/{serviceBookingId}', [ConsentFormController::class, 'getByServiceBooking']);

Route::apiResource('dogs', DogController::class);

// Role Management APIs
Route::prefix('roles')->group(function () {
    Route::get('/', [RoleController::class, 'index']);                    // GET /api/roles
    Route::post('/', [RoleController::class, 'store']);                   // POST /api/roles
    Route::get('/{id}', [RoleController::class, 'show']);                 // GET /api/roles/{id}
    Route::put('/{id}', [RoleController::class, 'update']);               // PUT /api/roles/{id}
    Route::delete('/{id}', [RoleController::class, 'destroy']);           // DELETE /api/roles/{id}
    Route::post('/{id}/restore', [RoleController::class, 'restore']);     // POST /api/roles/{id}/restore
    Route::get('/tenant/{tenantId}', [RoleController::class, 'getByTenant']); // GET /api/roles/tenant/{tenantId}
    Route::get('/system/all', [RoleController::class, 'getSystemRoles']); // GET /api/roles/system/all
    Route::get('/user/super-admin-status', [RoleController::class, 'getUserSuperAdminStatus']); // GET /api/roles/user/super-admin-status

    // Role-Permission forwarding
    Route::get('/{id}/permissions', [RoleController::class, 'getPermissions']);
    Route::put('/{id}/permissions', [RoleController::class, 'syncPermissions']);
});

// Permission Management APIs (forward to admin-service)
Route::prefix('permissions')->group(function () {
    Route::get('/', [PermissionController::class, 'index']);
    Route::post('/', [PermissionController::class, 'store']);
    Route::put('/sync-from-tree', [PermissionController::class, 'syncFromTree']); // PUT /api/permissions/sync-from-tree
    Route::get('/{id}', [PermissionController::class, 'show']);
    Route::put('/{id}', [PermissionController::class, 'update']);
    Route::delete('/{id}', [PermissionController::class, 'destroy']);
});

// User Permission Management APIs (forward to admin-service)
Route::prefix('users/{userId}/permissions')->group(function () {
    Route::get('/', [GatewayUserPermissionController::class, 'index']);
    Route::post('/', [GatewayUserPermissionController::class, 'grant']);
    Route::delete('/{permissionId}', [GatewayUserPermissionController::class, 'revoke']);
    Route::put('/sync', [GatewayUserPermissionController::class, 'sync']);
});

// KPIs
Route::get('kpis/time-remaining', [KpisController::class, 'getKpisTimeRemaining']);
Route::post('kpis/import', [KpisController::class, 'import']);
Route::post('kpis/reset-popup', [KpisController::class, 'resetPopupTracking']);
Route::delete('kpis/bulk', [KpisController::class, 'destroyBulk']);
Route::patch('kpis/status/by-sale', [KpisController::class, 'changeKpiStatusBySale']);
Route::apiResource('kpis', KpisController::class);

Route::post('locations/import', [LocationController::class, 'import']);
Route::post('services/import', [ServiceController::class, 'import']);
// routes/api.php
Route::post('sendCustomLink', [EmployeeAuthController::class, 'sendCustomLink'])
    ->middleware('throttle:5,1'); // 5 lần/phút

Route::post('verify-otp', [EmployeeAuthController::class, 'verifyOtp'])
    ->middleware('throttle:10,1'); // 10 lần/phút

Route::prefix('dashboard/overview')->group(function () {
    Route::get('booking-value', [KpisDasboardController::class, 'getBookingValue']);
    Route::get('booking-count', [KpisDasboardController::class, 'getBookingCount']);
    Route::get('cancel-booking-value', [KpisDasboardController::class, 'getCancelBookingValue']);
    Route::get('cancel-count', [KpisDasboardController::class, 'getCancelCount']);
    Route::get('booking-refund-value', [KpisDasboardController::class, 'getBookingRefundValue']);
    Route::get('booking-refund-count', [KpisDasboardController::class, 'getBookingRefundCount']);
    Route::get('booking-deposit-value', [KpisDasboardController::class, 'getBookingDepositValue']);
    Route::get('booking-remaining-value', [KpisDasboardController::class, 'getBookingRemainingValue']);
    Route::get('booking-revenue-value', [KpisDasboardController::class, 'getBookingRevenueValue']);
    Route::get('booked-revenue-value', [KpisDasboardController::class, 'getBookedRevenueValue']);
    Route::get('completed-kpi', [KpisDasboardController::class, 'getCompletedKpi']);
    Route::get('booking-stats', [KpisDasboardController::class, 'getBookingStats']);

    // Route::get('unscheduled-value', [KpisDasboardController::class, 'getUnscheduledValue']);
    // Route::get('unscheduled-count', [KpisDasboardController::class, 'getUnscheduledCount']);
    Route::get('unscheduled-summary', [KpisDasboardController::class, 'getUnscheduledSummary']);
});

//details
Route::get('dashboard/details',[KpisDasboardController::class, 'getDashboardDetails']);
Route::get('dashboard/export-top-trending-services',[KpisDasboardController::class, 'exportTopTrendingServices']);
Route::get('dashboard/details/export/excel',[KpisDasboardController::class, 'exportDashboardDetailsToExcel'])->middleware(\App\Http\Middleware\DisableTimeout::class);

// Dashboard Details - Individual Card Endpoints with Pagination
Route::get('dashboard/details/revenue-by-staff', [KpisDasboardController::class, 'getRevenueByStaff']);
Route::get('dashboard/details/staff-performance', [KpisDasboardController::class, 'getStaffPerformance']);
Route::get('dashboard/details/location-performance', [KpisDasboardController::class, 'getLocationPerformance']);
Route::get('dashboard/details/top-trending-services', [KpisDasboardController::class, 'getTopTrendingServices']);
Route::get('dashboard/details/compare', [KpisDasboardController::class, 'getDetailsComparison']);
Route::get('getTherapistBookingsByTimeRange', [TherapistController::class, 'getTherapistBookingsByTimeRange']);
Route::get('sales/{status}', [KpisController::class, 'getAllSalesByStatus']);
Route::patch('sales/{saleId}/status', [KpisController::class, 'changeSaleStatus']);


//vouchers
Route::prefix('vouchers')->group(function () {
Route::get('/', [BookingController::class, 'getAllVouchers']);
Route::get('/stats', [BookingController::class, 'getVoucherStats']);
Route::get('/{id}', [BookingController::class, 'getVoucherById']);
Route::post('/validate', [BookingController::class, 'postValidateVoucher']);
Route::post('/apply', [BookingController::class, 'postApplyVoucher']);
Route::post('/get-request', [BookingController::class, 'postGetVoucherRequest']); // New API
Route::post('/check-phone-usage', [BookingController::class, 'postCheckPhoneUsage']); // New API
Route::post('/remove-from-booking', [BookingController::class, 'removeVouchersFromBooking']); // Remove vouchers from booking
Route::get('/get-by-booking-id/{bookingId}', [BookingController::class, 'getVouchersByBookingId']); // Get vouchers by booking ID
Route::get('/get-by-phone/{phone}', [BookingController::class, 'getVouchersByPhone']); // Get vouchers by phone
});

//coupons
Route::prefix('coupons')->group(function () {
    Route::get('/', [CouponController::class, 'index']); // Lấy tất cả coupons
    Route::get('/by-phone', [CouponController::class, 'getByPhone']);
    Route::get('/all-by-phone', [CouponController::class, 'getAllByPhone']);
    Route::post('/apply', [CouponController::class, 'apply']);
    Route::get('/{couponCode}', [CouponController::class, 'show']);
    Route::delete('/{id}', [CouponController::class, 'destroy']);
});

//service-bookings edit (tự động tạo coupon)
Route::put('/service-bookings/{id}/edit', [CouponController::class, 'createFromServiceEdit'])->middleware(JwtAuthenticate::class);

// Booking Status History
Route::get('/booking-status-history', [BookingController::class, 'getBookingStatusHistory']);
Route::get('/booking-status-history/{bookingId}', [BookingController::class, 'getBookingStatusHistory']);

Route::get('kpis/timeRemaining2', [KpisController::class, 'getKpisTimeRemaining2']);

// User and Role Management APIs
Route::prefix('user-roles')->group(function () {
    Route::get('/', [UserRoleController::class, 'getAllUsersAndRoles']); // GET /api/user-roles
    Route::get('/stats', [UserRoleController::class, 'getUsersAndRolesStats']); // GET /api/user-roles/stats
    Route::put('/{userId}', [UserRoleController::class, 'updateUserRole']); // PUT /api/user-roles/{userId}
});

// User Management APIs (forward to admin-service)
Route::prefix('users')->group(function () {
    Route::post('/apply-locations', [UserManagementController::class, 'applyLocations']); // POST /api/users/apply-locations
});

// Distance Calculation APIs
Route::prefix('distance')->group(function () {
    Route::post('/calculate', [DistanceController::class, 'calculateDistance']); // POST /api/distance/calculate
    Route::post('/calculate-simple', [DistanceController::class, 'calculateSimple']); // POST /api/distance/calculate-simple
});

// Timesheet - Protected with JWT authentication
Route::prefix('timesheet')
    ->middleware(JwtAuthenticate::class)
    ->group(function () {
        Route::get('/', [TimeSheetController::class, 'index']); // GET /api/timesheet
        Route::get('/monthly', [TimeSheetController::class, 'monthly']); // GET /api/timesheet/monthly
        Route::post('/checkin', [TimeSheetController::class, 'postTimesheetCheckin']); // POST /api/timesheet/checkin
        Route::post('/checkout', [TimeSheetController::class, 'postTimesheetCheckout']); // POST /api/timesheet/checkout
        Route::delete('/{id}', [TimeSheetController::class, 'destroy']); // DELETE /api/timesheet/{id}
        Route::put('/{id}', [TimeSheetController::class, 'update']);   // PUT /api/timesheet/{id}
        Route::post('/export/excel', [TimeSheetController::class, 'exportExcel']); // GET /api/timesheet/export-excel
    });

    // Admin Setup APIs - Tự động tạo admin và setup subdomain
    Route::group(['prefix' => 'admin-setup'], function () {
        Route::post('/create-tenant-complete', [AdminSetupController::class, 'createTenantComplete']); // POST /api/admin-setup/create-tenant-complete (NEW - Full fields)
        Route::post('/create-tenant-complete-prod', [AdminSetupController::class, 'createTenantCompleteProd']); // POST /api/admin-setup/create-tenant-complete-prod (PROD)
        Route::post('/create-brand', [AdminSetupController::class, 'createBrandWithEverything']); // POST /api/admin-setup/create-brand
        Route::post('/create', [AdminSetupController::class, 'createAdminWithSubdomain']); // POST /api/admin-setup/create (legacy)
        Route::get('/admins', [AdminSetupController::class, 'getAdmins']); // GET /api/admin-setup/admins
        Route::get('/check-admin-by-email', [AdminSetupController::class, 'checkAdminByEmail']); // GET /api/admin-setup/check-admin-by-email?email=
        Route::get('/check-subdomain/{domain}', [AdminSetupController::class, 'checkSubdomainStatus']); // GET /api/admin-setup/check-subdomain/{domain}
        Route::get('/check-subdomain-available/{subdomain}', [AdminSetupController::class, 'checkSubdomainAvailable']); // GET /api/admin-setup/check-subdomain-available/{subdomain}
        
        // Business Type APIs
        Route::get('/business-types', [AdminSetupController::class, 'getBusinessTypes']); // GET /api/admin-setup/business-types
        
        // DNS Setup APIs
        Route::post('/setup-dns/{tenantId}', [AdminSetupController::class, 'setupDnsForTenant']); // POST /api/admin-setup/setup-dns/{tenantId}
        Route::post('/fix-proxy-port/{domain}', [AdminSetupController::class, 'fixProxyHostPort']); // POST /api/admin-setup/fix-proxy-port/{domain}
        
        // Master Data Management APIs
        Route::post('/import-master-data/{tenantId}', [AdminSetupController::class, 'importMasterData']); // POST /api/admin-setup/import-master-data/{tenantId}
        Route::get('/check-master-data/{tenantId}', [AdminSetupController::class, 'checkMasterData']); // GET /api/admin-setup/check-master-data/{tenantId}
        Route::delete('/delete-master-data/{tenantId}', [AdminSetupController::class, 'deleteMasterData']); // DELETE /api/admin-setup/delete-master-data/{tenantId}
        
        Route::get('/test-master-data', [AdminSetupController::class, 'testMasterData']); // GET /api/admin-setup/test-master-data
    });