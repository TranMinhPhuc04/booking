<?php

namespace Eds\EdsPackage\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class BookingService extends BaseService
{

    public function __construct()
    {
        parent::__construct(config('eds-package.booking_base_uri'));
    }



    public function getProducts()
    {
        return $this->get('products');
    }

    public function getServices(Request $request)
    {

        $params = $request->all();
        $response = $this->get('services', $params);
        return $response;
    }

    public function getCategories()
    {
        return $this->get('categories');
    }


    public function createServices($data): array
    {
        return $this->post('services', $data);
    }
    public function getAllBookings()
    {

        try {
            $response = $this->get('bookings');

            return [
                'message' => 'booking_fetch_success',
                'status_code' => 200,
                'data' => $response,
            ];
        } catch (\Exception $e) {

            return ['message' => 'booking_fetch_failed', 'status_code' => 500];
        }
    }


    // Store a new service group
    public function storeBooking(array $data)
    {

        try {
            $response = $this->post('bookings', $data);

            return [
                'message' => 'booking_create_success',
                'status_code' => 200,
                'data' => $response,
            ];
        } catch (\Exception $e) {

            return response()->json([
                'message' => 'Booking_created_error',
                'status_code' => 500,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    // Show a specific service group
    public function importBulkBooking(array $data)
    {

        $response = $this->post('bookings/importBulk', $data);
        return [

            'data' => $response



        ];
    }


    public function showBooking($id)
    {
        try {
            $response = $this->get("bookings/{$id}");
            return [
                'message' => 'booking_fetch_success',
                'status_code' => 200,
                'data' => $response,
            ];
        } catch (\Exception $e) {

            return [
                'message' => 'booking_fetch_failed',
                'status_code' => 500,

            ];
        }


        return ['message' => 'booking_fetch_failed', 'status_code' => 500];
    }

    public function getCustomerbyPhone($phone)
    {
        try {
            $response = $this->get("customer/by-phone/{$phone}");


            return [
                'key' => 'customer_fetch_success',
                'message' => 'customer fetch successfully',

                'status_code' => 200,
                'data' => $response,
            ];
        } catch (\Exception $e) {

            return [
                'key' => 'booking_fetch_failed',
                'status_code' => 500,
                'error' => $e->getMessage(),

            ];
        }


        return ['key' => 'booking_fetch_failed', 'status_code' => 500];
    }

    public function bookingsComments(array $data, $id)
    {
        // Ensure author_id is provided from JWT user or from data
        $req = request();
        if (!isset($data['author_id']) && $user = $req->attributes->get('jwt_user')) {
            $data['author_id'] = $user->id;
        }
        
        // If author_type is not provided, try to infer from JWT role
        if (!isset($data['author_type']) && $role = $req->attributes->get('jwt_role')) {
            $data['author_type'] = $role;
        }
        
        $response = $this->put('bookingsComments', $data, $id);

        return [


            'data' => $response,
        ];
    }
     public function quickPanelUpdate(array $data, $id)
    {
       
        return $this->put('editBooking', $data, $id);
    }
    public function partialPayment(array $data, $id)
    {
        $response = $this->put('partialPayment', $data, $id);

        return [

            'status_code' => 200,
            'data' => $response,
        ];
    }




    // Update an existing service group
    public function updateBooking(array $data, $id)
    {
        $response = $this->put('bookings', $data, $id);

        return [
            'key' => 'booking_update_success',
            'message' => 'booking update success',
            'status_code' => 200,
            'data' => $response,
        ];
    }

    public function bookingCheckout(array $data, $id)
    {

        return $this->put('bookingCheckout', $data, $id);
    }



    public function bookingservice(array $data, $id)
    {
        $response = $this->put('service-bookings', $data, $id);

        return [
            'key' => 'bookingservice_update_success',
            'message' => 'bookingservice update success',
            'data' => $response,
        ];
    }

    /**
     * Assign therapist to service booking - Rút gọn cho chức năng assign
     * Forward request đến booking-service: PUT /service-bookings/{id}/assign
     */
    public function assignTherapist(array $data, $id)
    {
        try {
            // Custom endpoint: service-bookings/{id}/assign
            // BaseService->put() sẽ gọi /api/service-bookings/{id}/assign/{id} (sai)
            // Nên phải gọi trực tiếp với endpoint đầy đủ
            $headers = [];
            
            // Add X-Tenant-Id header
            $currentTenant = \Eds\EdsPackage\Models\Tenant::current();
            if ($currentTenant) {
                $headers['X-Tenant-Id'] = $currentTenant->id;
            } else {
                $req = request();
                if ($req && $req->hasHeader('X-Tenant-ID')) {
                    $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
                } elseif ($req && $req->hasHeader('X-Tenant-Id')) {
                    $headers['X-Tenant-Id'] = $req->header('X-Tenant-Id');
                }
            }

            // Add JWT info từ Request attributes
            $req = request();
            if ($user = $req->attributes->get('jwt_user')) {
                // Authorization
                if ($token = $req->bearerToken()) {
                    $headers['Authorization'] = "Bearer {$token}";
                }
                // scalar headers
                $headers['X-User-Id']   = $user->id;
                $headers['X-User-Role'] = (string) $req->attributes->get('jwt_role');
            }

            // Gọi endpoint: /api/service-bookings/{id}/assign
            $response = $this->client->put("/api/service-bookings/{$id}/assign", [
                'json' => $data,
                'headers' => $headers,
            ]);

            $responseBody = json_decode($response->getBody()->getContents(), true);

            return [
                'key' => 'therapist_assigned_success',
                'message' => 'Therapist assigned successfully',
                'data' => $responseBody,
            ];
        } catch (\GuzzleHttp\Exception\RequestException $e) {
            $statusCode = $e->hasResponse() ? $e->getResponse()->getStatusCode() : 500;
            $errorBody = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : $e->getMessage();
            
            Log::error('Assign Therapist Error', [
                'service_booking_id' => $id,
                'status_code' => $statusCode,
                'error' => $errorBody,
            ]);
            
            return [
                'key' => 'therapist_assign_failed',
                'message' => 'Failed to assign therapist',
                'error' => $errorBody,
                'status_code' => $statusCode,
            ];
        } catch (\Exception $e) {
            Log::error('Assign Therapist Error', [
                'service_booking_id' => $id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return [
                'key' => 'therapist_assign_failed',
                'message' => 'Failed to assign therapist',
                'error' => $e->getMessage(),
                'status_code' => 500,
            ];
        }
    }
    // // Delete a service group
    // public function deleteBooking($id)
    // {
    //     $response = $this->delete('booking', $id);
    //     return [
    //         'message' => 'booking_deleted_successfully',
    //         'data' => $response,

    //     ];
    // }
    //////

    public function getAllCustomers(Request $request)
    {
        $param = $request->all();

        $response = $this->get('customers', $param);
        return [
            'message' => 'customers_fetch_success',
            'data' => $response,

        ];
    }

    // Store a new customers
    public function storeCustomers(array $data)
    {

        $response = $this->post('customers', $data);
        return [
            'data' => $response,
        ];
    }


    public function downgradeApprovedToWaiting(array $data)
    {

        $response = $this->post('downgradeApprovedToWaiting', $data);
        return [
            'data' => $response,
        ];
    }

    // Show a specific 
    public function showCustomer($id)
    {
        $response = $this->get("customers/{$id}");
        return [
            'data' => $response,

        ];
    }


    // Update an existing customers
    public function updateCustomer(array $data, $id)
    {
        $response = $this->put('customers', $data, $id);
        return [
            'message' => 'service-groups_updated_successfully',
            'data' => $response,

        ];
    }

    // Delete a customers
    public function deleteCustomer($id)
    {
        $response = $this->delete('customers', $id);
        return [
            'message' => 'customers_deleted_successfully',
            'data' => $response,

        ];
    }

    /**
     * Create customer note with image uploads
     */
    public function createCustomerNote(Request $request, $customerId)
    {
        try {
            $headers = [];
            $req = request();
            
            // Add X-Tenant-Id header
            if ($req && $req->hasHeader('X-Tenant-ID')) {
                $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
            }
            
            // Add JWT Authorization
            if ($token = $req->bearerToken()) {
                $headers['Authorization'] = "Bearer {$token}";
            }

            // Prepare multipart form data
            $multipart = [];
            
            // Add message if exists
            if ($request->has('message')) {
                $multipart[] = [
                    'name' => 'message',
                    'contents' => $request->input('message')
                ];
            }
            
            // Add images
            if ($request->hasFile('images')) {
                foreach ($request->file('images') as $file) {
                    $multipart[] = [
                        'name' => 'images[]',
                        'contents' => fopen($file->getRealPath(), 'r'),
                        'filename' => $file->getClientOriginalName(),
                        'headers' => [
                            'Content-Type' => $file->getMimeType()
                        ]
                    ];
                }
            }

            $response = $this->client->post("/api/customers/{$customerId}/notes", [
                'multipart' => $multipart,
                'headers' => $headers
            ]);

            return json_decode($response->getBody()->getContents(), true);
        } catch (\Exception $e) {
            Log::error('Error creating customer note: ' . $e->getMessage());
            return [
                'message' => 'internal_server_error',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Get customer notes
     */
    public function getCustomerNotes(Request $request, $customerId)
    {
        $params = $request->query();
        $response = $this->get("customers/{$customerId}/notes", $params);
        return [
            'message' => 'customer_notes_fetch_success',
            'data' => $response,
        ];
    }

    /**
     * Update customer note with optional image uploads
     */
    public function updateCustomerNote(Request $request, $noteId)
    {
        try {
            $headers = [];
            $req = request();
            
            // Add X-Tenant-Id header
            if ($req && $req->hasHeader('X-Tenant-ID')) {
                $headers['X-Tenant-Id'] = $req->header('X-Tenant-ID');
            }
            
            // Add JWT Authorization
            if ($token = $req->bearerToken()) {
                $headers['Authorization'] = "Bearer {$token}";
            }

            // Prepare multipart form data
            $multipart = [];
            
            // Add message if exists
            if ($request->has('message')) {
                $multipart[] = [
                    'name' => 'message',
                    'contents' => $request->input('message')
                ];
            }
            
            // Add image_urls if exists (to keep existing images)
            if ($request->has('image_urls')) {
                foreach ($request->input('image_urls', []) as $url) {
                    $multipart[] = [
                        'name' => 'image_urls[]',
                        'contents' => $url
                    ];
                }
            }
            
            // Add new images
            if ($request->hasFile('images')) {
                foreach ($request->file('images') as $file) {
                    $multipart[] = [
                        'name' => 'images[]',
                        'contents' => fopen($file->getRealPath(), 'r'),
                        'filename' => $file->getClientOriginalName(),
                        'headers' => [
                            'Content-Type' => $file->getMimeType()
                        ]
                    ];
                }
            }

            $response = $this->client->put("/api/customers/notes/{$noteId}", [
                'multipart' => $multipart,
                'headers' => $headers
            ]);

            return json_decode($response->getBody()->getContents(), true);
        } catch (\Exception $e) {
            Log::error('Error updating customer note: ' . $e->getMessage());
            return [
                'message' => 'internal_server_error',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Delete customer note
     */
    public function deleteCustomerNote($noteId)
    {
        $response = $this->delete("customers/notes/{$noteId}");
        return [
            'message' => 'customer_note_deleted_success',
            'data' => $response,
        ];
    }

    ///////////menber rule 




    public function getAllMemberRules(Request $request)
    {
        $param = $request->all();

        $response = $this->get('member-rules', $param);
        return [
            'data' => $response,

        ];
    }

    // Store a new customers
    public function storeMemberRule(array $data)
    {

        $response = $this->post('member-rules', $data);
        return [
            'data' => $response,
        ];
    }

    // Show a specific 
    public function showMemberRule($id)
    {
        $response = $this->get("member-rules/{$id}");
        return [
            'data' => $response,

        ];
    }


    // Update an existing customers
    public function updateMemberRule(array $data, $id)
    {
        $response = $this->put('member-rules', $data, $id);
        return [
            'message' => 'service-groups_updated_successfully',
            'data' => $response,

        ];
    }

    // Delete a customers
    public function deleteMemberRule($id)
    {
        $response = $this->delete('member-rules', $id);
        return [
            'message' => 'customers_deleted_successfully',
            'data' => $response,

        ];
    }

    //get all vouchers
    public function getAllVouchers(Request $request)
    {
        $param = $request->all();
        $response = $this->get('vouchers', $param);
        return [
            'data' => $response,
        ];
    }

    public function voucherSend(array $data)
    {
        $response = $this->post('vouchers/send', $data);
        return [
            'data' => $response,
        ];
    }
    //get voucher stats
    public function getVoucherStats(Request $request)
    {
        $param = $request->all();
        $response = $this->get('vouchers/stats', $param);
        return [
            'data' => $response,
        ];
    }
    //get voucher by id
    public function getVoucherById($id)
    {
        $response = $this->get("vouchers/{$id}");
        return [
            'data' => $response,
        ];
    }
    //post validate voucher
    public function postValidateVoucher(array $data)
    {
        $response = $this->post('vouchers/validate', $data);
        return [
            'data' => $response,
        ];
    }
    //post apply voucher
    public function postApplyVoucher(Request $request)
    {
        $params = $request->all();
        $response = $this->post('vouchers/apply', $params);
        return [
            'data' => $response,
        ];
    }


    //post get voucher request (new API)
    public function postGetVoucherRequest(Request $request)
    {
        $params = $request->all();
        $response = $this->post('vouchers/get-request', $params);
        return [
            'data' => $response,
        ];
    }

    //post check phone usage
    public function postCheckPhoneUsage(Request $request)
    {
        $params = $request->all();
        $response = $this->post('vouchers/check-phone-usage', $params);
        return [
            'data' => $response,
        ];
    }

    // COUPON METHODS
    // Lấy tất cả coupons
    public function getAllCoupons(Request $request)
    {
        $params = $request->all();
        $response = $this->get('coupons', $params);

        return [
            'data' => $response,
        ];
    }
    // COUPON METHODS


    // Lấy coupons theo số điện thoại (chỉ coupons chưa sử dụng)
    public function getCouponsByPhone($phone)
    {
        $response = $this->get('coupons/by-phone', ['phone' => $phone]);
        return [
            'data' => $response,
        ];
    }

    // Lấy tất cả coupons theo số điện thoại (đã dùng + chưa dùng)
    public function getAllCouponsByPhone($phone)
    {
        $response = $this->get('coupons/all-by-phone', ['phone' => $phone]);
        return [
            'data' => $response,
        ];
    }

    // Áp dụng coupon cho booking
    public function applyCoupon(Request $request)
    {
        $params = $request->all(); // ['coupon_code' => ..., 'amount' => ...]
        $response = $this->post('coupons/apply', $params);
        return [
            'data' => $response,
        ];
    }

    // Lấy chi tiết coupon theo mã
    public function getCouponDetail($couponCode)
    {
        $response = $this->get("coupons/{$couponCode}");
        return [
            'data' => $response,
        ];
    }

    // Tạo coupon khi edit service booking (tự động)
    public function editServiceBooking($serviceBookingId, $data)
    {
        $response = $this->put("service-bookings/{$serviceBookingId}/edit", $data);
        return [
            'data' => $response,
        ];
    }

    public function deleteCoupon($id)
    {
        $response = $this->delete('coupons', $id);
        return ['data' => $response];
    }

    // Remove vouchers from booking
    public function removeVouchersFromBooking(Request $request)
    {
        $params = $request->all();
        $response = $this->post('vouchers/remove-from-booking', $params);
        return [
            'data' => $response,
        ];
    }

    // Get vouchers by booking ID
    public function getVouchersByBookingId($bookingId)
    {
        $response = $this->get("vouchers/get-by-booking-id/{$bookingId}");
        return [
            'data' => $response,
        ];
    }

    // Get vouchers by phone
    public function getVouchersByPhone($phone)
    {
        $response = $this->get("vouchers/get-by-phone/{$phone}");
        return [
            'data' => $response,
        ];
    }

    // Get booking status history by booking ID
    public function getBookingStatusHistory($bookingId, array $filters = [])
    {
        // If bookingId is provided, use path-style endpoint
        if ($bookingId && empty($filters['bookingId'])) {
            $response = $this->get("booking-status-history/{$bookingId}", $filters);
        } else {
            // Use query-style endpoint for general listing or when bookingId is in filters
            if ($bookingId && empty($filters['bookingId'])) {
                $filters['bookingId'] = $bookingId;
            }
            $response = $this->get('booking-status-history', $filters);
        }
        return [
            'data' => $response,
        ];
    }
}
