<?php

namespace App\Http\Controllers\Api\Booking;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Events\BookingCreated;
use Eds\EdsPackage\Services\BookingService;

class BookingController extends Controller
{

    protected $BookingService;

    public function __construct(BookingService $BookingService)
    {
        $this->BookingService = $BookingService;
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
            'email' => 'nullable|email|max:255',
            'phone' => 'required|string|max:20',
            'therapist_id' => 'sometimes|array',
            'therapist_id.*' => 'string',
            'location_id' => 'sometimes|array',
            'location_id.*' => 'string',
            'service_id' => 'sometimes|array',
            'service_id.*' => 'string|exists:services,id',
            'appointment_time' => 'required|date',
            'note' => 'nullable|string|max:500',
            'payment_method' => 'required|string|max:50',
            'payment_status' => 'required|in:Paid,Pending,On Arrival',
            'discount_code' => 'nullable|string|max:50',
            'booking_note' => 'nullable|string|max:500',
            'payment_detail' => 'nullable',
            'location_id' => 'required|uuid',
        ]);
    }
   public function importBulkBooking(Request $request)
    {
        try {
            // $booking = $this->BookingService->importBulkBooking($request->all());
            return $this->BookingService->importBulkBooking($request->all());
        } catch (\Exception $e) {

            return [
                'key' => 'booking_create_failed',
                'message' => $e->getMessage(),
                'status_code' => 500
            ];
        }
    }

    // Store a new service group
    public function store(Request $request)
    {
        try {
            $this->validateRequest($request);
            // $booking = $this->BookingService->storeBooking($request->all());

            // 2️⃣ broadcast the model directly
             broadcast(new BookingCreated());
            return $this->BookingService->storeBooking($request->all());
        } catch (\Exception $e) {

            return [
                'key' => 'booking_create_failed',
                'message' => $e->getMessage(),
                'status_code' => 500
            ];
        }
    }

    // Show a specific service group
    public function show($id)
    {


        return $this->BookingService->showBooking($id);
    }

    // Update a specific service group qua admin gateway sài
    public function update(Request $request, $id)
    {
        try {
            $request->validate([
                //    'status' => 'required|string|in:Waiting,Cancel,Done,Refund,Reschedule',
                //   'therapists' => 'sometimes|array',
                //   'therapists.*.therapist_id' => 'required|uuid',
                //   'therapists.*.service_id' => 'required|uuid|exists:services,id',
                //   'therapists.*.price' => 'required|numeric|min:0',
                //   'therapists.*.from_time' => 'required|date',
                //   'therapists.*.to_time' => 'required|date|after:therapists.*.from_time',
                //   'therapists.*.status_request' => 'required|in:Pending,Approved,Rejected,AnyTherapist',
                //  'created_by_admin_id' => 'required|uuid',
                //  'updated_by' => 'nullable|string',
                'photo_payment_receipt_base64' => 'nullable|string',
            ]);

            // ✅ 1. Xử lý ảnh tại đây
            $photoPath = null;
            if ($request->filled('photo_payment_receipt_base64')) {
                $photoPath = app(\App\Services\ImageUploadService::class)->uploadBase64(
                    $request->input('photo_payment_receipt_base64'),
                    'receipts'
                );
            }

            // ✅ 2. Gửi xuống tầng Service: chỉ gửi path
            $data = $request->except('photo_payment_receipt_base64'); // loại bỏ base64 khỏi $data
            if ($photoPath) {
                $data['photo_payment_receipt'] = $photoPath;
            }

            // ✅ 3. Gọi xử lý business logic
            $booking = $this->BookingService->updateBooking($data, $id); // return là Booking model

            // ✅ 4. Trả về path đầy đủ cho FE nếu có ảnh
            return response()->json([
                'message' => 'Booking updated',
                'booking' => $booking,
                'photo_url' => $photoPath ? asset("storage/{$photoPath}") : null,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'key' => 'booking_update_failed',
                'message' => $e->getMessage(),
                'status_code' => 500
            ]);
        }
    }


    public function bookingservice(Request $request, $id)
    {
        try {
            $validatedData = $request->validate([
                'therapist_id' => 'sometimes|uuid',
                'service_id' => 'sometimes|uuid',
                'price' => 'sometimes|numeric|min:0',
                'from_time' => 'sometimes|date',
                'to_time' => 'sometimes|date|after:from_time',
                'status_request' => 'sometimes|in:Pending,Approved,Rejected,AnyTherapist',
                'booking_note' => 'nullable|string',
                'updated_by' => 'nullable|string',
                'created_by_admin_id' => 'nullable|uuid',
                'note' => 'nullable|string', // Note for status history
                'cancel_reason' => 'nullable|string', // Note for status history
            ]);

            return  $this->BookingService->bookingservice($request->all(), $id);
        } catch (\Exception $e) {

            return [
                'key' => 'booking_update_failed',
                'message' => $e->getMessage(),
                'status_code' => 500
            ];
        }
    }

    public function getCustomerbyPhone($id)
    {


        return $this->BookingService->getCustomerbyPhone($id);
    }
    // Delete a service group

}
