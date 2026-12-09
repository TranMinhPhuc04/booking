<?php


use App\Http\Controllers\Api\LocationController;
use App\Http\Controllers\Api\TherapistController;
use App\Http\Controllers\Api\EmployeeServiceController;
use App\Http\Controllers\Api\ServicesController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\LocationServiceController;
use App\Http\Controllers\Api\LocationTherapistController;
use App\Http\Controllers\Api\RevenueTargetController;
use App\Http\Controllers\Api\ServiceGroupController;
use App\Http\Controllers\Api\AfterCareController;
use App\Http\Controllers\Api\RosterController;
use App\Http\Controllers\Api\ServiceBookingLogController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\PermissionController;
use App\Http\Controllers\Api\UserPermissionController;
use App\Http\Controllers\Api\UserRoleController;
use App\Http\Controllers\Api\UserManagementController;
use App\Http\Middleware\ExtractDataRole;
use Illuminate\Support\Facades\Route;


Route::resource('categories', CategoryController::class);
Route::get('/service-groups', [ServicesController::class, 'listGroups']);
Route::get('/getlistservice', [ServicesController::class, 'getListService']);



Route::prefix('service-groups')->group(function () {
    Route::get('/', [ServiceGroupController::class, 'index']);
    Route::post('/', [ServiceGroupController::class, 'store']);
    Route::get('{id}', [ServiceGroupController::class, 'show']);
    Route::put('{id}', [ServiceGroupController::class, 'update']);
    Route::get('/locations/{name}', [ServiceGroupController::class, 'getLocationsByServiceGroup']);

    Route::delete('{id}', [ServiceGroupController::class, 'destroy']);
});

Route::prefix('after-cares')->group(function () {
    Route::get('/slug/{slug}', [AfterCareController::class, 'showBySlug']); // Public route - no auth required
    Route::get('/', [AfterCareController::class, 'index']);
    Route::post('/', [AfterCareController::class, 'store']);
    Route::get('{id}', [AfterCareController::class, 'show']);
    Route::put('{id}', [AfterCareController::class, 'update']);
    Route::delete('{id}', [AfterCareController::class, 'destroy']);
});

Route::resource('services', ServicesController::class);

Route::resource('assign-locations-services', LocationServiceController::class);

Route::delete('assign-locations-services-by-service/{id}', [LocationServiceController::class, 'destroyByService']);

Route::delete('assign-locations-services-by-location/{id}', [LocationServiceController::class, 'destroyByLocation']);

Route::resource('assign-locations-therapist', LocationTherapistController::class);

Route::delete('assign-locations-therapist-by-therapist/{id}', [LocationTherapistController::class, 'destroyBys']);
Route::get('/therapists/available', [TherapistController::class, 'availableTherapists']);

Route::delete('assign-locations-therapist-by-location/{id}', [LocationTherapistController::class, 'destroyByLocation']);

Route::prefix('locations')
    ->group(function () {
        Route::get('/',       [LocationController::class, 'index']);
        Route::post('/',      [LocationController::class, 'store']);
        Route::get('/{id}',   [LocationController::class, 'show']);
        Route::get('/{id}/business-hours', [LocationController::class, 'getBusinessHours']);
        Route::put('/{id}',   [LocationController::class, 'update']);
        Route::delete('/{id}', [LocationController::class, 'destroy']);
    });
Route::get('/getServiceGroupByLocationId/{id}', [LocationController::class, 'checkServiceGroupsByLocation']);
Route::get('/getServiceGroupsByLocationId/{id}', [ServiceGroupController::class, 'getServiceGroupsByLocation']);

Route::prefix('rosters')->group(function () {
    Route::get('/', [RosterController::class, 'index']);
    Route::get('/index2', [RosterController::class, 'index2']);
    Route::get('/bookingId', [RosterController::class, 'bookingId']);
    Route::get('/week-view', [RosterController::class, 'getWeekView']);
});
Route::get('bookingsByDateAndLocation', [TherapistController::class, 'bookingsByDateAndLocation']);
Route::get('getTherapistBookingsByTimeRange', [TherapistController::class, 'getTherapistBookingsByTimeRange']);
 Route::get('/therapists2', [TherapistController::class, 'index2']);
Route::get('/tenant-by-domain', [TherapistController::class, 'getTenantByDomain']);
Route::prefix('therapists')->group(function () {
    // Add a new therapist

    Route::post('/', [TherapistController::class, 'store']);
    Route::get('/', [TherapistController::class, 'index']);
    Route::get('/getlisttherapists', [TherapistController::class, 'getListTherapistsPaginated']);
   

    // Edit therapist details
    Route::put('/{id}', [TherapistController::class, 'update']);

    // Delete or deactivate a therapist
    Route::delete('/{id}', [TherapistController::class, 'destroy']);

    // View therapist profile
    Route::get('/{id}', [TherapistController::class, 'show']);

    // Set therapist availability
    Route::put('/{id}/availability', [TherapistController::class, 'setAvailability']);
});
Route::prefix('employee-services')->group(function () {
    Route::get('/', [EmployeeServiceController::class, 'index']);
    Route::post('/', [EmployeeServiceController::class, 'store']);
    Route::get('{id}', [EmployeeServiceController::class, 'show']);
    Route::put('{id}', [EmployeeServiceController::class, 'update']);
    Route::delete('{id}', [EmployeeServiceController::class, 'destroy']);
});


Route::get('/api/documentation', function () {
    return view('l5-swagger::index');
});

Route::get('getBytypeTherapist/{type}', [TherapistController::class, 'getByType']);
Route::get('/getAvailabilityTime/{id}', [TherapistController::class, 'getAvailabilityTime']);
Route::put('setAvailabilityTime/{id}', [TherapistController::class, 'setAvailabilityTime']);
Route::get('/available-therapists/{date}', [TherapistController::class, 'getAvailableTherapists']);

Route::post('/therapists/available-by-conditions', [TherapistController::class, 'getAvailableTherapistsByConditions']);
Route::get('therapistsBusyTime-slots/{id}', [TherapistController::class, 'getBusySlots']);
Route::put('/updateTenantByDomain', [TherapistController::class, 'updateTenantByDomain']);


Route::post('/location/inactive-by-time', [TherapistController::class, 'getInactiveLocationsByConditions']);
Route::post('/getTherapistWorkingLocation', [TherapistController::class, 'getTherapistWorkingLocation']);
Route::post('/getAvailableTherapistsByConditions', [TherapistController::class, 'getAvailableTherapistsByConditions']);
Route::put('/setAvailabilityTimeByDate/{id}', [TherapistController::class, 'setAvailabilityTimeByDate']);
Route::get('/getAvailableTherapistsByBooking/{bookingId}', [TherapistController::class, 'getAvailableTherapistsByBookingId']);
Route::get('/getAvailabilityTimeByDate/{id}', [TherapistController::class, 'getAvailabilityTimeByDate']);
Route::put('/postDeleteAvailabilityTimeByDate/{id}', [TherapistController::class, 'postDeleteAvailabilityTimeByDate']);

// Therapist Busy Times Routes
Route::prefix('therapist-busy-times')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\TherapistBusyTimeController::class, 'index']);
    Route::post('/', [\App\Http\Controllers\Api\TherapistBusyTimeController::class, 'store']);
    Route::get('/by-location-service', [\App\Http\Controllers\Api\TherapistBusyTimeController::class, 'getByLocationAndService']); // GET /api/therapist-busy-times/by-location-service?date=2024-01-01&location_id=xxx&service_id=yyy
    Route::get('/therapist/{therapistId}', [\App\Http\Controllers\Api\TherapistBusyTimeController::class, 'getByTherapist']);
    Route::get('{id}', [\App\Http\Controllers\Api\TherapistBusyTimeController::class, 'show']);
    Route::put('{id}', [\App\Http\Controllers\Api\TherapistBusyTimeController::class, 'update']);
    Route::delete('{id}', [\App\Http\Controllers\Api\TherapistBusyTimeController::class, 'destroy']);
});

Route::prefix('targets')->group(function () {
    // POST

    Route::post('/monthly', [RevenueTargetController::class, 'storeMonthlyTarget']);
    Route::post('/updateMonthlyTarget',  [RevenueTargetController::class, 'updateMonthlyTarget']);


    // GET
    Route::get('/yearly',  [RevenueTargetController::class, 'getYearlyTargets']);
    Route::get('/monthly', [RevenueTargetController::class, 'getMonthlyTargets']);
    Route::get('/weekly',  [RevenueTargetController::class, 'getWeeklyTargets']);
});

Route::post('locations/import', [LocationController::class, 'import']);
Route::post('services/import', [ServicesController::class, 'import']);

Route::get('/v2/rosters/summary', [RosterController::class, 'rosterSummary']);
Route::post('/v2/rosters/details', [RosterController::class, 'rosterDetails']);
Route::get('/v2/rosters/therapists-available', [RosterController::class, 'therapistsAvailableByDate']);
Route::get('/v2/rosters/service-bookings-by-therapists', [RosterController::class, 'serviceBookingsByTherapists']);
Route::get('/v2/rosters/revenue-by-date', [RosterController::class, 'totalRevenueByDate']);

Route::get('/service-booking-logs', [ServiceBookingLogController::class, 'index']);

// Role Management APIs (using EDS Package)
Route::prefix('roles')->group(function () {
    Route::get('/', [RoleController::class, 'index']);                    // GET /api/roles
    Route::post('/', [RoleController::class, 'store']);                   // POST /api/roles
    Route::get('/{id}', [RoleController::class, 'show']);                 // GET /api/roles/{id}
    Route::put('/{id}', [RoleController::class, 'update']);               // PUT /api/roles/{id}
    Route::delete('/{id}', [RoleController::class, 'destroy']);           // DELETE /api/roles/{id}
    Route::post('/{id}/restore', [RoleController::class, 'restore']);     // POST /api/roles/{id}/restore
    Route::get('/tenant/{tenantId}', [RoleController::class, 'getByTenant']); // GET /api/roles/tenant/{tenantId}
    Route::get('/system/all', [RoleController::class, 'getSystemRoles']); // GET /api/roles/system/all
    
    // Additional EDS Package endpoints
    Route::get('/active/select', [RoleController::class, 'getActiveRolesForSelect']); // GET /api/roles/active/select
    Route::get('/statistics', [RoleController::class, 'getStatistics']); // GET /api/roles/statistics
    Route::post('/bulk/create', [RoleController::class, 'bulkCreate']); // POST /api/roles/bulk/create
    Route::put('/bulk/update', [RoleController::class, 'bulkUpdate']); // PUT /api/roles/bulk/update
    Route::delete('/bulk/delete', [RoleController::class, 'bulkDelete']); // DELETE /api/roles/bulk/delete
    // Role-Permission management
    Route::get('/{id}/permissions', [RoleController::class, 'getPermissions']);
    Route::put('/{id}/permissions', [RoleController::class, 'syncPermissions']);
    
    // Get super admin status for logged-in user
    Route::get('/user/super-admin-status', [RoleController::class, 'getUserSuperAdminStatus']);
});

// Permission Management APIs
Route::prefix('permissions')->group(function () {
    Route::get('/', [PermissionController::class, 'index']); // GET /api/permissions
    Route::post('/', [PermissionController::class, 'store']); // POST /api/permissions
    
    // Bulk update permissions (phải đặt trước {id} routes)
    Route::put('/bulk', [PermissionController::class, 'updateBulk']); // PUT /api/permissions/bulk
    Route::put('/update-from-tree', [PermissionController::class, 'updateFromTree']); // PUT /api/permissions/update-from-tree
    Route::put('/sync-from-tree', [PermissionController::class, 'syncFromTree']); // PUT /api/permissions/sync-from-tree
    
    // Individual permission routes (phải đặt sau specific routes)
    Route::get('/{id}', [PermissionController::class, 'show']); // GET /api/permissions/{id}
    Route::put('/{id}', [PermissionController::class, 'update']); // PUT /api/permissions/{id}
    Route::delete('/{id}', [PermissionController::class, 'destroy']); // DELETE /api/permissions/{id}
});

// User Permission Management APIs
Route::prefix('users/{userId}/permissions')->group(function () {
    Route::get('/', [UserPermissionController::class, 'index']); // GET /api/users/{userId}/permissions
    Route::post('/', [UserPermissionController::class, 'grant']); // POST /api/users/{userId}/permissions
    Route::delete('/{permissionId}', [UserPermissionController::class, 'revoke']); // DELETE /api/users/{userId}/permissions/{permissionId}
    Route::put('/sync', [UserPermissionController::class, 'sync']); // PUT /api/users/{userId}/permissions/sync
});

// User and Role Management APIs
Route::prefix('user-roles')->group(function () {
    Route::get('/', [UserRoleController::class, 'getAllUsersAndRoles']); // GET /api/user-roles
    Route::get('/stats', [UserRoleController::class, 'getUsersAndRolesStats']); // GET /api/user-roles/stats
    Route::put('/{userId}', [UserRoleController::class, 'updateUserRole']); // PUT /api/user-roles/{userId}
});

// User Management APIs
Route::prefix('users')->group(function () {
    Route::get('/', [UserManagementController::class, 'index']); // GET /api/users
    Route::post('/', [UserManagementController::class, 'store']); // POST /api/users
    Route::get('/{userId}', [UserManagementController::class, 'show']); // GET /api/users/{userId}
    Route::put('/{userId}', [UserManagementController::class, 'update']); // PUT /api/users/{userId}
    Route::delete('/{userId}', [UserManagementController::class, 'destroy']); // DELETE /api/users/{userId}
    Route::post('/apply-locations', [UserManagementController::class, 'applyLocations']); // POST /api/users/apply-locations
});
