<?php

namespace App\Http\Controllers\Api\Booking;

use App\Events\BookingCreated;
use App\Http\Controllers\Controller;
use App\Services\ImageUploadService;
use Illuminate\Http\Request;
use App\Models\ServiceBooking;
use App\Models\Booking;
use Eds\EdsPackage\Services\BookingService;
use Illuminate\Support\Facades\Log;
use App\Services\HtmlToPdfUploadService;
use Illuminate\Validation\ValidationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class BookingController extends Controller
{

    protected $BookingService;

    public function __construct(BookingService $BookingService)
    {
        $this->BookingService = $BookingService;
    }
    
    public function uploadPdfs(Request $request, HtmlToPdfUploadService $service)
    {
        // 1. Validate đầu vào
        $data = $request->validate([
            'consentformlink'   => ['required','array'],
            'consentformlink.*' => ['required','string'],
        ]);

        $uploadedUrls = [];

        // 2. Loop qua từng HTML, convert và upload
        foreach ($data['consentformlink'] as $index => $html) {
            try {
                $uploadedUrls[] = $service->convertHtmlAndUpload(
                    $html,
                    'consent-forms'
                );
            } catch (\Exception $e) {
                // 3. Log chi tiết khi có lỗi
                Log::error('Lỗi khi upload consent form PDF', [
                    'index'          => $index,
                    'error_message'  => $e->getMessage(),
                    'exception_type' => get_class($e),
                    'file'           => $e->getFile(),
                    'line'           => $e->getLine(),
                    'trace'          => $e->getTraceAsString(),
                    'folder'         => 'consent-forms',
                    // Nếu HTML quá dài thì chỉ log 500 ký tự đầu
                    'html_snippet'   => strlen($html) > 500
                                            ? substr($html, 0, 500) . '…'
                                            : $html,
                    'tenant_id'      => $request->user()?->tenant_id
                                            ?? $request->input('tenantId'),
                    'timestamp'      => now()->toDateTimeString(),
                ]);

                // 4. Ghi null để giữ index đồng bộ với input
                $uploadedUrls[] = null;
            }
        }

        // 5. Trả mảng URL (hoặc null) về client
        return response()->json([
            'consentform_links' => $uploadedUrls,
        ], Response::HTTP_OK);
    }
    // Get all service groups
    public function index()
    {


        return $this->BookingService->getAllBookings();
    }
    private function validateRequest(Request $request)
    {
        return $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'required|string|max:20',
            'therapist_id' => 'sometimes|array',
            'therapist_id.*' => 'string',
            'location_id' => 'sometimes|array',
            'payment_detail' => 'nullable',
            'location_id.*' => 'string',
            'service_id' => 'sometimes|array',
            // 'service_id.*' => 'string|exists:services,id',
            'appointment_time' => 'required|date',
            'note' => 'nullable|string|max:500',
            'payment_method' => 'required|string|max:50',
            'payment_status' => 'required|in:Paid,Pending,On Arrival',
            'discount_code' => 'nullable|string|max:50',
            'booking_note' => 'nullable|string|max:500',
            'location_id' => 'required|uuid',
        ]);
    }
    // Store a new service group
    public function store(Request $request)
    {
        try {
            $this->validateRequest($request);
         //   $booking =    $this->BookingService->storeBooking($request->all());
          
            return $this->BookingService->storeBooking($request->all());
        } catch (\Exception $e) {

            return [
                'key' => 'booking_create_failed',
                'message' => $e->getMessage(),
                'status_code' => 500
            ];
        }
    }
    public function downgradeApprovedToWaiting(Request $request)
    {

        //     $this->validateRequest($request);
        //   $booking =    $this->BookingService->downgradeApprovedToWaiting($request->all());
        //  broadcast(new BookingCreated($booking));
        return $this->BookingService->downgradeApprovedToWaiting($request->all());
    }
    // Show a specific service group
    public function show($id)
    {


        return $this->BookingService->showBooking($id);
    }
    public function update(Request $request, $id)
    {
        try {
            $user = $request->attributes->get('jwt_user');



            $request->validate([
                'status' => 'nullable|string|in:Waiting,Cancel,Done,Refund,Reschedule',
                'therapists' => 'sometimes|array',
                'therapists.*.therapist_id' => 'nullable|uuid',
                'therapists.*.service_id' => 'nullable|uuid',
                'therapists.*.price' => 'nullable|numeric|min:0',
                'therapists.*.from_time' => 'nullable|date',
                'therapists.*.to_time' => 'nullable|date|after:therapists.*.from_time',
                'therapists.*.status_request' => 'nullable|in:Pending,Approved,Rejected,Done,AnyTherapist,InService,Completed,WaitingPayment,Undentified,Expired,PartialPaid',
                'created_by_admin_id' => 'nullable|uuid',
                'updated_by' => 'nullable|string',
                'photo_payment_receipts'       => 'sometimes|array',
                'photo_payment_receipts.*'     => 'file|image|max:5120',
                'consentformlink' => 'sometimes|array',
                'consentformlink.*' => 'string', // mỗi phần tử là HTML
            ]);

            // ✅ Gửi dữ liệu xuống service không qua xử lý file nữa
            $data = $request->all();
            $data['jwt_user']    = $user;



            // ✅ Upload file nếu có
             $data = $request->except('photo_payment_receipt');

        // 3. Kiểm tra nếu có file ảnh mới, xử lý upload ảnh và lưu vào mảng
        if ($request->hasFile('photo_payment_receipt')) {
            $imageService = new ImageUploadService();
            $newUrls = [];

            // Lặp qua các file và upload từng ảnh
            foreach ($request->file('photo_payment_receipt') as $file) {
                if ($file->isValid()) {
                    $newUrls[] = $imageService->uploadFile($file, 'payment-receipts');  // Upload từng file
                }
            }

            // Lưu mảng URL vào $data
            $data['photo_payment_receipt'] = $newUrls;
        }


            if ($request->filled('consentformlink')) {
                $imgService = app(HtmlToPdfUploadService::class);
                $urls       = [];
                foreach ($request->input('consentformlink') as $b64) {
                    $urls[] = $imgService->convertBase64ToPngAndUpload($b64, 'consent-images');
                }
                $data['consentform_links'] = $urls;
            }



            $booking = $this->BookingService->updateBooking($data, $id);
            return response()->make(
                json_encode($booking, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                200,
                ['Content-Type' => 'application/json']
            );
            return $booking;
        } catch (\Exception $e) {
            return response()->json([
                'key' => 'booking_update_failed',
                'message' => $e->getMessage(),
                'status_code' => 500
            ]);
        }
    }
    public function uploadPhotos(Request $request, $id)
    {
        try {
            // 1. Validate chỉ khi có field
            $validated = $request->validate([
                'before_photos'        => 'sometimes|array',
                'before_photos.*'      => 'file|image|max:15120',
                'after_photos'         => 'sometimes|array',
                'after_photos.*'       => 'file|image|max:15120',
                'feature_photos'       => 'sometimes|array',
                'feature_photos.*'     => 'file|image|max:15120',
            ]);

            // 2. Lấy ServiceBooking
            $sb = ServiceBooking::findOrFail($id);

            $imageService = new ImageUploadService();
            $uploaded = [
                'before'  => [],
                'after'   => [],
                'feature' => [],
            ];

            // 3. Upload từng nhóm ảnh
            if ($request->hasFile('before_photos')) {
                foreach ($request->file('before_photos') as $file) {
                    if ($file->isValid()) {
                        $uploaded['before'][] = $imageService
                            ->uploadFile($file, 'service-booking/before');
                    }
                }
            }

            if ($request->hasFile('after_photos')) {
                foreach ($request->file('after_photos') as $file) {
                    if ($file->isValid()) {
                        $uploaded['after'][] = $imageService
                            ->uploadFile($file, 'service-booking/after');
                    }
                }
            }

            if ($request->hasFile('feature_photos')) {
                foreach ($request->file('feature_photos') as $file) {
                    if ($file->isValid()) {
                        $uploaded['feature'][] = $imageService
                            ->uploadFile($file, 'service-booking/feature');
                    }
                }
            }

            // 4. Lưu URL vào database (giả sử 3 cột JSON: photos_before, photos_after, photos_feature)
            $sb->photos_before  = array_merge(
                $sb->photos_before  ?? [],
                $uploaded['before']
            );
            $sb->photos_after   = array_merge(
                $sb->photos_after   ?? [],
                $uploaded['after']
            );
            $sb->photos_feature = array_merge(
                $sb->photos_feature ?? [],
                $uploaded['feature']
            );
            $sb->save();
            return response()->json([
                'message' => 'Upload successful',
                'service_booking_id' => $sb->id,
                'photos' => [
                    'before' => $sb->photos_before,
                    'after' => $sb->photos_after,
                    'feature' => $sb->photos_feature,
                ]
            ], 200, [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        } catch (ValidationException $e) {
            return response()->json([
                'message'     => 'Validation error',
                'errors'      => $e->errors(),
                'status_code' => 422,
            ], 422);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message'     => 'Service booking not found',
                'status_code' => 404,
            ], 404);
        } catch (\Exception $e) {
            Log::error('Upload ServiceBooking photos error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'message'     => 'Failed to upload photos',
                'status_code' => 500,
                'error'       => $e->getMessage(),
            ], 500);
        }
    }
    public function uploadSalePhotos(Request $request, $id)
    {
        try {
            // 1. Validate chỉ khi có field
            $validated = $request->validate([
                'sale_photos'          => 'required|array',
                'sale_photos.*'        => 'file|image|max:15120',
            ]);

            // 2. Lấy Booking
            $booking = Booking::findOrFail($id);

            $imageService = new ImageUploadService();
            $uploaded = [];

            // 3. Upload từng ảnh sale
            if ($request->hasFile('sale_photos')) {
                foreach ($request->file('sale_photos') as $file) {
                    if ($file->isValid()) {
                        $uploaded[] = $imageService
                            ->uploadFile($file, 'booking/sale');
                    }
                }
            }

            // 4. Lưu URL vào database (cột photos_sale)
            $booking->photos_sale = array_merge(
                $booking->photos_sale ?? [],
                $uploaded
            );
            $booking->save();

            return response()->json([
                'message' => 'Upload sale photos successful',
                'booking_id' => $booking->id,
                'photos_sale' => $booking->photos_sale
            ], 200, [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        } catch (ValidationException $e) {
            return response()->json([
                'message'     => 'Validation error',
                'errors'      => $e->errors(),
                'status_code' => 422,
            ], 422);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message'     => 'Booking not found',
                'status_code' => 404,
            ], 404);
        } catch (\Exception $e) {
            Log::error('Upload Booking sale photos error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'message'     => 'Failed to upload sale photos',
                'status_code' => 500,
                'error'       => $e->getMessage(),
            ], 500);
        }
    }

    // Update a specific service group

    public function bookingservice(Request $request, $id)
    {
        try {
        
            // Build validation rules
            $rules = [
                'therapist_id' => 'sometimes|uuid',
                'service_id' => 'sometimes|uuid',
                'price' => 'sometimes|numeric|min:0',
                'from_time' => 'nullable|date',
                'status_request' => 'sometimes|in:Pending,Approved,Done,Rejected,InService,Completed,AnyTherapist,WaitingPayment,Undentified,Expired,PartialPaid',
                'booking_note' => 'nullable|string',
                'updated_by' => 'nullable|string',
                'created_by_admin_id' => 'nullable|uuid',
                'end_time' => 'nullable|string',
                'instructions' => 'nullable|string',
                'end_time' => 'nullable|string',
                'instructions' => 'nullable|string',
                'note' => 'nullable|string', // Note for status history
            ];
            
            // Bỏ validation after:from_time khi status là InService hoặc Completed
            if (in_array($request->input('status_request'), ['InService', 'Completed'])) {
                $rules['to_time'] = 'nullable|date';
            } else {
                $rules['to_time'] = 'nullable|date|after:from_time';
            }
            
            $request->validate($rules);


            // dd($this->BookingService->updateBooking($request->all(), $id));
            return  $this->BookingService->bookingservice($request->all(), $id);
        } catch (\Exception $e) {

            return [
                'key' => 'booking_update_failed',
                'message' => $e->getMessage(),
                'status_code' => 500
            ];
        }
    }

    public function bookingCheckout(Request $request, $id)
        {
                return  $this->BookingService->bookingCheckout($request->all(), $id);    
        }
          public function quickPanelUpdate(Request $request, $id)
        {
                return  $this->BookingService->quickPanelUpdate($request->all(), $id);    
        }
    public function bookingsComments(Request $request, $id)
        {
                return  $this->BookingService->bookingsComments($request->all(), $id);    
        }

    public function partialPayment(Request $request, $id)
        {
    
            

    
                return  $this->BookingService->partialPayment($request->all(), $id);
        
        }
    public function voucherSend(Request $request, $id)
        {
                return  $this->BookingService->voucherSend($request->all());
        
        }

    //vouchers
    public function getAllVouchers(Request $request)
    {
        return  $this->BookingService->getAllVouchers($request);
    }
    public function getVoucherStats(Request $request)
    {
        return  $this->BookingService->getVoucherStats($request);
    }
    public function getVoucherById(Request $request, $id)
    {
        return  $this->BookingService->getVoucherById($id);
    }
    public function postValidateVoucher(Request $request)
    {
        return  $this->BookingService->postValidateVoucher($request->all());
    }
    public function postApplyVoucher(Request $request)
    {
        return  $this->BookingService->postApplyVoucher($request);
    }
    
    //post get voucher request (new API)
    public function postGetVoucherRequest(Request $request)
    {
        return  $this->BookingService->postGetVoucherRequest($request);
    }
    
    //post check phone usage
    public function postCheckPhoneUsage(Request $request)
    {
        return  $this->BookingService->postCheckPhoneUsage($request);
    }

    // Remove vouchers from booking
    public function removeVouchersFromBooking(Request $request)
    {
        return $this->BookingService->removeVouchersFromBooking($request);
    }

    // Get vouchers by booking ID
    public function getVouchersByBookingId($bookingId)
    {
        return $this->BookingService->getVouchersByBookingId($bookingId);
    }

    // Get vouchers by phone
    public function getVouchersByPhone($phone)
    {
        return $this->BookingService->getVouchersByPhone($phone);
    }

    // Get booking status history by booking ID
    public function getBookingStatusHistory(Request $request, $bookingId = null)
    {
        // Forward optional filters as query params including pagination
        $filters = $request->only(['bookingId', 'service_booking_id', 'created_by_admin_id', 'from_time', 'to_time', 'keyword', 'page', 'per_page']);
        // If bookingId provided as query, prefer that
        $effectiveBookingId = $bookingId ?? ($filters['bookingId'] ?? null);
        return $this->BookingService->getBookingStatusHistory($effectiveBookingId, $filters);
    }

    // Delete a service group

    /**
     * Assign therapist to service booking và tự động tính to_time từ duration
     * 
     * @param Request $request
     * @param string $id ServiceBooking ID
     * @return \Illuminate\Http\JsonResponse
     */
    public function assignTherapist(Request $request, $id)
    {
        try {
            $request->validate([
                'therapist_id' => 'required|uuid',
                'from_time'   => 'required|date',
                'updated_by'  => 'nullable|string',
            ]);

            // Forward request đến booking-service thông qua BookingService
            $result = $this->BookingService->assignTherapist($request->all(), $id);
            
            return response()->json($result, 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation error',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Assign therapist error in gateway', [
                'id' => $id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi assign therapist',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
