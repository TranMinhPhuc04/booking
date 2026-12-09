<?php

namespace App\Http\Controllers\Api;

use Eds\EdsPackage\Models\Tenant;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\EmployeeProfile;
use App\Models\Therapist;
use App\Models\Service;
use App\Models\Admin;
use App\Models\Location;
use App\Models\Role;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use App\Models\ServiceBooking;
use App\Models\BookingStatusHistory;
use App\Models\CustomerProfile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use App\Mail\AppointmentConfirmation;
use App\Mail\AppointmentCanceled;
use App\Mail\DepositConfirmation;
use App\Mail\AppointmentRescheduled;
use App\Models\BookingComment;
use App\Models\EmployeeKpi;
use App\Models\PaymentHistoryServiceBooking;
use App\Models\Voucher;
use App\Models\BookingVoucher;
use Illuminate\Support\Facades\Log;
use App\Services\BookingPaymentService;
use App\Models\Coupon;
use App\Services\Voucher\VoucherCreationService;
use App\Services\Voucher\VoucherCompatibilityService;

class BookingController extends Controller
{
    public function __construct(
    protected BookingPaymentService $paymentService,
    protected \App\Services\BookingFinanceService $financeService,
        protected \App\Services\EVoucherService $eVoucherService,
        protected \App\Services\Voucher\VoucherCalculationService $voucherService
    ) {}
    
    private function validateRequest(Request $request)
    {
        return $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'required|string|max:20',
            'appointment_time' => 'nullable|date',
            'payment_method' => 'required|string|max:50',
            'payment_detail' => 'nullable|array', // or `json` if you receive string
            'discount'                  => 'nullable|numeric|min:0',
            'payment_intent_id' => 'nullable',
            'payment_status' => 'required|in:Paid,Pending,On Arrival',
            'therapists' => 'required|array',
            'therapists.*.therapist_id' => 'required|uuid',
            'therapists.*.service_id' => 'required|uuid|exists:services,id',
            'therapists.*.price' => 'required|numeric|min:0',
            'therapists.*.deposit_amount' => 'nullable|numeric|min:0',
            'therapists.*.discount_amount' => 'nullable|numeric|min:0',
            // if from_time exists, it must be a date, and to_time is required
            'therapists.*.from_time'     => 'nullable|date|required_with:therapists.*.to_time',
            // if to_time exists, it must be a date, must be after from_time, and from_time is required
            'therapists.*.to_time'       => 'nullable|date|after:therapists.*.from_time|required_with:therapists.*.from_time',
            'therapists.*.status_request' => 'required|in:Pending,Approved,InService,Completed,Rejected,AnyTherapist,WaitingPayment,Undentified',
            'location_id' => 'required|uuid',
            'deposit_amount' => 'nullable|numeric|min:0',
            'custom_deposit' => 'nullable|numeric|min:0',
            'pay_full' => 'nullable|boolean', // Thêm option pay full
            'send_email' => 'nullable|boolean',
            'booking_code' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('bookings', 'booking_code')->whereNull('deleted_at'),
            ],
        ]);
    }

    public function index()
    {
        try {
            $bookings = Booking::with(['serviceBookings', 'location:id,name,address'])
                ->get()
                ->each(function ($booking) {
                    $booking->makeHidden(['brand_id', 'created_at', 'updated_at', 'deleted_at']);
                    $booking->serviceBookings->each(function ($serviceBooking) {
                        $serviceBooking->makeHidden(['created_at', 'updated_at', 'deleted_at', 'tenant_id', 'brand_id']);
                    });
                })
                ->map(function ($booking) {
                    return array_merge($booking->toArray(), [
                        'location' => $booking->location,
                    ]);
                });

            return response()->json(['bookings' => $bookings], 200);
        } catch (\Exception $e) {
            Log::error('Booking_list_error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'message' => 'Booking_list_error',
                'status_code' => 500,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function show($id)
    {
        try {
            $booking = Booking::with(['serviceBookings'])->find($id);
            Log::info('Booking_show', ['booking' => $booking]);
            
            // Nếu không tìm thấy booking, trả về response với các field null
            if (!$booking) {
                return response()->json([
                    'booking' => null,
                    'location' => null,
                    'created_by' => null,
                    'service_details' => [],
                    'consent_form_ids' => [],
                    'payment_history' => [],
                    'applied_vouchers' => [],
                    'coupons' => [],
                ], 200);
            }
            
            $booking->makeHidden(['deleted_at', 'brand_id']);
            $comments = BookingComment::where('booking_id', $booking->id)
            ->orderBy('created_at', 'asc')
            ->get()
            ->map(fn($c) => [
                'author_id'      => $c->author_id,
                'author_type'    => $c->author_type,
                'commenter_name' => $c->commenter_name,
                'comment'        => $c->comment,
                'created_at'     => $c->created_at->toDateTimeString(),
            ]);
            $booking->serviceBookings->each(function ($serviceBooking) {
                $serviceBooking->makeHidden(['deleted_at', 'brand_id']);
            });

            $location = Location::find($booking->location_id);
            $consentFormIds = $booking->serviceBookings
            ->map(fn($sb) => optional($sb->service->serviceGroup)->consent_form_id)
            ->filter()      // loại bỏ null
            ->unique()      // duy nhất
            ->values()      // reset key
            ->all();
            // === GOM created_by và role chung một object ===
            $createdBy = null;

            if ($booking->created_by_employee_id) {
                $employee = EmployeeProfile::with('role')->find($booking->created_by_employee_id);
                if ($employee) {
                    // Ưu tiên tên role từ bảng roles, fallback theo mapping cũ
                    $roleName = optional($employee->role)->name
                        ?? match ((int) $employee->role_id) {
                            1 => 'therapist',
                            2 => 'sale',
                            default => 'employee'
                        };

                    $createdBy = $employee->makeHidden(['created_at', 'updated_at', 'password', 'hash'])->toArray();
                    $createdBy['role'] = $roleName;
                }
            }

            if (!$createdBy) {
                $admin = Admin::find($booking->created_by_employee_id);
                if ($admin) {
                    $createdBy = $admin->makeHidden(['created_at', 'updated_at', 'password', 'hash'])->toArray();
                    $createdBy['role'] = 'admin';
                }
            }

            $serviceDetails = $booking->serviceBookings->map(function ($serviceBooking) use ($booking) {
                $therapist = EmployeeProfile::find($serviceBooking->therapist_id);
                $service = Service::find($serviceBooking->service_id);
                return [
                    'id' => $serviceBooking->id,
                    'therapist' => $therapist ? $therapist->makeHidden(['created_at', 'updated_at', 'password', 'hash']) : null,
                    'service' => $service,
                    'price' => $serviceBooking->price,
                    'from_time' => $serviceBooking->from_time,
                    'to_time' => $serviceBooking->to_time,
                    'status' => $serviceBooking->status,
                    'status_request' => $serviceBooking->status_request,
                    'service_id' => $service ? $service->id : null,
                    'service_name' => $service ? $service->name : null,
                               'service_deleted_at' => $service->deleted_at ?? null,           
                    'therapist_id' => $serviceBooking->therapist_id,
                    'payment_status' => $booking->payment_status ?? "",
                    'payment_method' => $booking->payment_method ?? "",
                    'discount_code' => $booking->discount_code ?? "",
                    'cancel_reason' => $serviceBooking->cancel_reason ?? "",
                    'deposit_amount' => $booking->deposit_amount ?? "",
                    'photos_before'    => $serviceBooking->photos_before ?? [],
                    'end_time'         => $serviceBooking->end_time ?? null,
                    'instructions'     => $serviceBooking->instructions ?? null,
                    'photos_after'     => $serviceBooking->photos_after ?? [],
                    'photos_feature'   => $serviceBooking->photos_feature ?? [],
                ];
            });
            $booking['comments'] = $comments;
                     $paymentHistory = PaymentHistoryServiceBooking::where('booking_id', $booking->id)
                ->orderBy('created_at', 'asc')
                ->get([
                    'id',
                    'transaction_id',
                    'method',
                    'amount',
                    'images',
                    'created_at',
                ]);
            // Lấy applied vouchers và voucher_price
            $appliedVouchers = $this->voucherService->getAppliedVouchers($booking);
            // Lấy coupons liên quan tới booking (được tạo từ booking này hoặc đã áp vào booking này)
            $coupons = Coupon::where(function ($q) use ($booking) {
                $q->where('booking_id', $booking->id)
                    ->orWhere('applied_booking_id', $booking->id);
            })
                ->orderBy('created_at', 'asc')
                ->get()
                ->map(function ($c) {
                    return [
                        'id'              => $c->id,
                        'coupon_code'     => $c->coupon_code,
                        'amount'          => (float) $c->amount,
                        'customer_name'   => $c->customer_name,
                        'customer_phone'  => $c->customer_phone,
                        'customer_email'  => $c->customer_email,
                        'reason'          => $c->reason,
                        'status'          => $c->status,
                        'created_at'      => optional($c->created_at)->format('Y-m-d H:i:s'),
                        'expired_at'      => optional($c->expired_at)->format('Y-m-d H:i:s'),
                        'used_at'         => optional($c->used_at)->format('Y-m-d H:i:s'),
                        'is_available'    => $c->isAvailable(),
                        'is_used'         => $c->isUsed(),
                    ];
                });
            return response()->json([
                'booking' => $booking,
                'location' => $location,
                'created_by' => $createdBy,
                'service_details' => $serviceDetails,
                'consent_form_ids'  => $consentFormIds,   // <-- đây
                'payment_history'  => $paymentHistory,
                'applied_vouchers' => $appliedVouchers,
                'coupons' => $coupons,
            ], 200);
        } catch (\Exception $e) {
            Log::error("Lỗi khi lấy booking", [
                'id' => $id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }


    /**
     * Generate a bright random hex color without the # symbol using HSB.
     * Hue: 0-360 (optionally spaced by index), Saturation: 20-40, Brightness: 90-100
     *
     * @param int|null $index Optional index to space hues evenly across therapists
     * @param int $total Optional total number of distinct colors to distribute
     * @return string
     */
    private function generateRandomBrightColor(int $index = null, int $total = 12): string
    {
        // Determine hue: evenly spread if index provided, else fully random
        $hue = $index !== null ? intval(($index % $total) * (360 / $total)) : rand(0, 360);
        $saturation = rand(20, 40) / 100;
        $brightness = rand(90, 100) / 100;

        $c = $brightness * $saturation;
        $x = $c * (1 - abs(fmod($hue / 60.0, 2) - 1));
        $m = $brightness - $c;

        // Determine RGB from HSB
        if ($hue < 60) {
            [$r, $g, $b] = [$c, $x, 0];
        } elseif ($hue < 120) {
            [$r, $g, $b] = [$x, $c, 0];
        } elseif ($hue < 180) {
            [$r, $g, $b] = [0, $c, $x];
        } elseif ($hue < 240) {
            [$r, $g, $b] = [0, $x, $c];
        } elseif ($hue < 300) {
            [$r, $g, $b] = [$x, 0, $c];
        } else {
            [$r, $g, $b] = [$c, 0, $x];
        }

        // Convert to 0-255 RGB
        $r = intval(($r + $m) * 255);
        $g = intval(($g + $m) * 255);
        $b = intval(($b + $m) * 255);

        return '#' . sprintf('%02X%02X%02X', $r, $g, $b); // HEX with #

    }

    private function generateServiceBookingCode(string $creatorName): string
    {
        // 1) Prefix: mỗi từ trong tên lấy 1 ký tự đầu, uppercase
        $words  = preg_split('/\s+/', trim($creatorName));
        $prefix = collect($words)
            ->map(fn($w) => strtoupper(Str::substr($w, 0, 1)))
            ->implode('');
        $prefix = Str::upper(Str::substr($prefix, 0, 3)); // giữ tối đa 3 ký tự

        // 2) Sinh unique code
        do {
            $random = strtoupper(Str::random(6));         // 6 ký tự A–Z0–9
            $code   = "{$prefix}-{$random}";
        } while (ServiceBooking::where('service_booking_code', $code)->exists());

        return $code;
    }
    
    /**
     * Tự động tạo text mô tả action dựa trên thay đổi
     */
    protected function generateActionText(string $userName, array $oldData, array $newData): string
    {
        $actions = [];
        
        // Debug log để xem data
        \Log::info('generateActionText called', [
            'userName' => $userName,
            'oldData' => $oldData,
            'newData' => $newData
        ]);
        
        // Check thay đổi service
        if (isset($newData['service_id']) && $newData['service_id'] !== ($oldData['service_id'] ?? null)) {
            $oldServiceName = $this->getServiceName($oldData['service_id'] ?? null);
            $newServiceName = $this->getServiceName($newData['service_id']);
            $actions[] = "changed service from {$oldServiceName} to {$newServiceName}";
            \Log::info('Service change detected', [
                'oldServiceId' => $oldData['service_id'] ?? null,
                'newServiceId' => $newData['service_id'],
                'oldServiceName' => $oldServiceName,
                'newServiceName' => $newServiceName
            ]);
        }
        
        // Check thay đổi therapist
        if (isset($newData['therapist_id']) && $newData['therapist_id'] !== ($oldData['therapist_id'] ?? null)) {
            $oldTherapistName = $this->getTherapistName($oldData['therapist_id'] ?? null);
            $newTherapistName = $this->getTherapistName($newData['therapist_id']);
            $actions[] = "changed therapist from {$oldTherapistName} to {$newTherapistName}";
        }
        
        // Check thay đổi price
        if (isset($newData['price']) && $newData['price'] != ($oldData['price'] ?? null)) {
            $oldPrice = (float)($oldData['price'] ?? 0);
            $newPrice = (float)$newData['price'];
            $oldPriceFormatted = number_format($oldPrice, 0, ',', '.');
            $newPriceFormatted = number_format($newPrice, 0, ',', '.');
            
            if ($newPrice > $oldPrice) {
                $actions[] = "increased price from {$oldPriceFormatted} to {$newPriceFormatted}";
            } else {
                $actions[] = "decreased price from {$oldPriceFormatted} to {$newPriceFormatted}";
            }
        }
        
        // Check thay đổi status
        if (isset($newData['status_request']) && $newData['status_request'] !== ($oldData['status_request'] ?? null)) {
            $oldStatus = $oldData['status_request'] ?? 'Pending';
            $newStatus = $newData['status_request'];
            
            if ($newStatus === 'Approved') {
                $actions[] = "confirmed service";
            } elseif ($newStatus === 'Pending' && $oldStatus === 'Approved') {
                $actions[] = "changed status from Approved to Pending";
            } elseif ($newStatus === 'Rejected') {
                $actions[] = "rejected service";
            } elseif ($newStatus === 'Done') {
                $actions[] = "completed service";
            } else {
                $actions[] = "changed status from {$oldStatus} to {$newStatus}";
            }
        }
        
        if (empty($actions)) {
            return "{$userName} updated booking";
        }
        
        return "{$userName} " . implode(", ", $actions);
    }
    
    /**
     * Lấy tên service từ ID
     */
    protected function getServiceName(?string $serviceId): string
    {
        if (!$serviceId) return "None";
        $service = \App\Models\Service::whereNull('deleted_at')->find($serviceId);
        return $service ? $service->name : "Unknown";
    }
    
    /**
     * Lấy tên therapist từ ID
     */
    protected function getTherapistName(?string $therapistId): string
    {
        if (!$therapistId) return "None";
        $therapist = \App\Models\EmployeeProfile::whereNull('deleted_at')->find($therapistId);
        return $therapist ? trim(($therapist->first_name ?? '') . ' ' . ($therapist->last_name ?? '')) : "Unknown";
    }

    /**
     * Resolve tên người thao tác từ X-User-Id header
     */
    protected function resolveUserNameFromToken(Request $request): string
    {
        $userId = $request->header('X-User-Id');
        if (!$userId) {
            return 'system';
        }

        // Check trong EmployeeProfile trước (therapist/employee)
        $employee = EmployeeProfile::whereNull('deleted_at')->find($userId);
        if ($employee) {
            $name = trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? ''));
            return !empty($name) ? $name : "Employee ID: {$userId}";
        }

        // Check trong Admin
        $admin = Admin::find($userId);
        if ($admin) {
            // Admin model chỉ có field 'name', không có first_name/last_name
            $name = trim($admin->name ?? '');
            return !empty($name) ? $name : "Admin ID: {$userId}";
        }

        return "User ID: {$userId}";
    }

    protected function saveComment($booking, Request $request)
    {
        if (! $request->filled('comment')) {
            return;
        }

        // Xác định author
        $author = [
            'author_id'      => null,
            'author_type'    => 'customer',
            'commenter_name' => "{$booking->first_name} {$booking->last_name}",
        ];
        if ($booking->created_by_employee_id) {
            if ($emp = EmployeeProfile::find($booking->created_by_employee_id)) {
                $author = [
                    'author_id'      => $emp->id,
                    'author_type'    => match ((int)$emp->role_id) {
                        1 => 'therapist',
                        2 => 'sale',
                        default => 'employee',
                    },
                    'commenter_name' => "{$emp->first_name} {$emp->last_name}",
                ];
            } elseif ($adm = Admin::find($booking->created_by_employee_id)) {
                $author = [
                    'author_id'      => $adm->id,
                    'author_type'    => 'admin',
                    'commenter_name' => $adm->name,
                ];
            }
        }

        // updateOrCreate với key bao gồm booking_id + author_id + author_type
        BookingComment::updateOrCreate(
            [
                'booking_id'   => $booking->id,
                'author_id'    => $author['author_id'],
                'author_type'  => $author['author_type'],
            ],
            [
                'commenter_name' => $author['commenter_name'],
                'comment'        => $request->comment,
            ]
        );
    }
    public function store(Request $request)
    {
        try {
            $validatedData = $this->validateRequest($request);
	
            $request['tenant_id'] = \Eds\EdsPackage\Models\Tenant::current()->id ?? null;

            $bookingCode = $validatedData['booking_code'] ?? null;
            $bookingCode = $bookingCode ? trim($bookingCode) : null;
            if (empty($bookingCode)) {
                $bookingCode = $this->generateBookingCode();
            }

            // 1. Tính tổng tiền services sau khi trừ discount_amount trên từng service
            $totalServiceAmount = collect($request->therapists)
                ->sum(function ($item) {
                    $price    = (float) $item['price'];
                    $discount = isset($item['discount_amount']) ? (float) $item['discount_amount'] : 0;
                    return max(0, $price - $discount);
                });

            // 2. Xác định deposit gốc và balance - xử lý pay_full
            $deposit = 0;
            
            if (isset($request->pay_full) && $request->pay_full === true) {
                // Pay full - deposit = total service amount
                $deposit = $totalServiceAmount;
            } elseif (isset($request->therapists) && is_array($request->therapists)) {
                // Tính tổng deposit từ từng service
                $deposit = collect($request->therapists)->sum(function ($item) {
                    return isset($item['deposit_amount']) ? (float) $item['deposit_amount'] : 0;
                });
            } else {
                // Fallback cho trường hợp cũ
                $deposit = isset($request->custom_deposit)
                    ? (float) $request->custom_deposit
                    : (float) ($request->deposit_amount ?? 0);
            }
            
            $deposit = min($deposit, $totalServiceAmount);
            $balance = $totalServiceAmount - $deposit;

            // 3. Tính phí Stripe trên deposit gốc và deposit cuối cùng
            $feePercent = \Eds\EdsPackage\Models\Tenant::current()->stripe_card_fee ?? 0;
            if ($request->payment_method === 'stripe') {
                // If fee_amount is provided in request, use it, otherwise calculate based on percentage
                $feeAmount = $request->has('fee_amount') ? $request->fee_amount : round($deposit * ($feePercent / 100), 2);
                Log::info('Stripe payment fee calculation', [
                    'deposit' => $deposit,
                    'fee_percent' => $feePercent,
                    'provided_fee' => $request->fee_amount,
                    'calculated_fee' => $feeAmount
                ]);
            } else {
                $feeAmount = round($deposit * ($feePercent / 100), 2);
            }
    

            // 4. Tính appointment_time: earliest from_time
            $appointmentTime = collect($request->therapists)
                ->pluck('from_time')
                ->filter()
                ->min();

            // 5. Tạo Booking
            $booking = Booking::create([
                'id'                     => Str::uuid(),
                'first_name'             => $request->first_name,
                'last_name'              => $request->last_name ?? '',
                'email'                  => $request->email,
                'phone'                  => $request->phone,
                'appointment_time'       => $appointmentTime,
                'status'                 => 'Waiting',
                'payment_status'         => $request->payment_status,
                'payment_method'         => $request->payment_method,
                'payment_intent_id'      => $request->payment_intent_id,
                'booking_note'           => $request->booking_note,
                'location_id'            => $request->location_id,
                'discount'               => collect($request->therapists)->sum('discount_amount'),
                'deposit_amount'         => $deposit,
                'fee_amount'             => $feeAmount,
                'balance'                => $balance,
                'total_bill'             => $totalServiceAmount,
                'payment_detail'         => $request->payment_detail ?? null,
                'tenant_id'              => $request['tenant_id'],
                'booking_code'           => $bookingCode,
                'created_by_employee_id' => $request->created_by_employee_id ?? 'Customer',
                'booking_source'         => $request->booking_source ?? 'Website',
            ]);

            // 6. Save comment if exists
            $this->saveComment($booking, $request);

            // 7. Create KPI if created by employee
            if ($request->filled('created_by_employee_id')) {
                $empId = $booking->created_by_employee_id;
                $emp   = EmployeeProfile::with('role')->find($empId);
                if ($emp) {
                    $employeeName = "{$emp->first_name} {$emp->last_name}";
                    $roleName     = $emp->role->name ?? 'employee';
                } elseif ($adm = Admin::find($empId)) {
                    $employeeName = $adm->name;
                    $roleName     = 'admin';
                } else {
                    $employeeName = 'system';
                    $roleName     = 'system';
                }
                EmployeeKpi::create([
                    'id'            => Str::uuid(),
                    'booking_id'    => $booking->id,
                    'employee_id'   => $empId,
                    'employee_name' => $employeeName,
                    'role'          => $roleName,
                    'tenant_id'     => $request['tenant_id'],
                    'amount'        => $booking->total_bill,
                ]);
            }

            // Create payment history for stripe payments
            // if ($request->payment_method === 'stripe' && $request->payment_intent_id && $deposit > 0) {
            //     try {
            //         $paymentHistory = PaymentHistoryServiceBooking::create([
            //             'id' => Str::uuid(),
            //             'booking_id' => $booking->id,
            //             'amount' => $deposit,
            //             'method' => 'stripe',
            //             'transaction_id' => $request->payment_intent_id,
            //             'images' => [],
            //         ]);
                    
            //         Log::info('Stripe payment history created', [
            //             'booking_id' => $booking->id,
            //             'payment_id' => $paymentHistory->id,
            //             'amount' => $deposit,
            //             'transaction_id' => $request->payment_intent_id
            //         ]);
            //     } catch (\Exception $e) {
            //         Log::error('Failed to create payment history', [
            //             'booking_id' => $booking->id,
            //             'error' => $e->getMessage()
            //         ]);
            //     }
            // }

            // 9. Tạo từng ServiceBooking, xử lý pay_full
            $serviceNames = [];
            $therapists   = $request->therapists;

            foreach ($therapists as $index => $item) {
                $price             = (float) $item['price'];
                $serviceDiscount   = isset($item['discount_amount'])
                    ? (float) $item['discount_amount'] : 0;
                $subtotalAfterDisc = max(0, $price - $serviceDiscount);

                // Xử lý deposit cho từng service
                if (isset($request->pay_full) && $request->pay_full === true) {
                    // Pay full - deposit = subtotal sau discount
                    $serviceDeposit = $subtotalAfterDisc;
                } else {
                    // Sử dụng deposit_amount từ request hoặc null
                    $serviceDeposit = isset($item['deposit_amount']) 
                        ? (float) $item['deposit_amount'] 
                        : null; // Lưu null nếu không có
                }
                
                $depositRatio = $totalServiceAmount > 0 
                    ? $serviceDeposit / $totalServiceAmount 
                    : 0;

                $creatorName = 'Customer';
                if ($booking->created_by_employee_id) {
                    if ($e = EmployeeProfile::find($booking->created_by_employee_id)) {
                        $creatorName = "{$e->first_name} {$e->last_name}";
                    } elseif ($a = Admin::find($booking->created_by_employee_id)) {
                        $creatorName = $a->name;
                    }
                }

                ServiceBooking::create([
                    'id'                      => Str::uuid(),
                    'booking_id'              => $booking->id,
                    'therapist_id'            => $item['therapist_id'],
                    'service_id'              => $item['service_id'],
                    'price'                   => $price,
                    'color'                   => $this->generateRandomBrightColor($index, count($therapists)),
                    'from_time'               => $item['from_time'],
                    'to_time'                 => $item['to_time'],
                    'status'                  => 'Waiting',
                    'status_request'          => $item['status_request'],
                    'service_booking_code'    => $this->generateServiceBookingCode($creatorName),
                    'discount_amount'         => $serviceDiscount,
                    'subtotal_after_discount' => $subtotalAfterDisc,
                    'deposit_ratio'           => $depositRatio,
                    'deposit_amount'          => $serviceDeposit,
                ]);

                if ($srv = Service::find($item['service_id'])) {
                    $serviceNames[] = $srv->name;
                }
            }

            // 10. Lấy thông tin salon
            $location     = Location::find($request->location_id);
            $tenantDomain = \Eds\EdsPackage\Models\Tenant::current()->name ?? 'Soma';
            $salonName    = "{$tenantDomain} – " . ($location->name ?? 'Unknown Salon');
            $salonAddress = 'Unknown Address';
            if ($location && $location->address) {
                $parts = array_filter(json_decode($location->address, true));
                $salonAddress = implode(', ', $parts);
            }

            // 11. Cập nhật hoặc tạo CustomerProfile
            CustomerProfile::updateOrCreate(
                ['email' => $booking->email, 'tenant_id' => $request['tenant_id']],
                [
                    'first_name'   => $booking->first_name,
                    'last_name'    => $booking->last_name,
                    'phone_number' => $booking->phone,
                    'location_id'  => $booking->location_id,
                    'total_spent'  => DB::raw("COALESCE(total_spent,0) + {$totalServiceAmount}")
                ]
            );

            // 12. Chuẩn bị data gửi email Confirmation
            $serviceDetails = array_map(function ($t) {
                return [
                    'name'      => Service::find($t['service_id'])->name ?? 'Unknown',
                    'from_time' => Carbon::parse($t['from_time'])->format('d M Y H:i'),
                    'to_time'   => Carbon::parse($t['to_time'])->format('d M Y H:i'),
                ];
            }, $therapists);

            $tenantEndpoint = \Eds\EdsPackage\Models\Tenant::current()->endpoind_user ?? '.komobook.com';
            $tenantSub      = \Eds\EdsPackage\Models\Tenant::current()->domain ?? 'dev';

            $dataCommon = [
                'customerName'    => "{$booking->first_name} {$booking->last_name}",
                'customerPhone'   => $booking->phone,
                'customerEmail'   => $booking->email,
                'bookingCode'     => $bookingCode,
                'services'        => $serviceDetails,
                'bookingDateTime' => Carbon::parse($booking->appointment_time)->format('d M Y \a\t H:i'),
                'salonName'       => $salonName,
                'salonAddress'    => $salonAddress,
                'salonEmail'      => $location->email ?? 'noreply@your-domain.com',
                'deposit'         => $deposit,
                'remaining'       => $balance,
                'hotline'         => \Eds\EdsPackage\Models\Tenant::current()->phone_number ?? 'N/A',
                'website'         => "https://{$tenantSub}{$tenantEndpoint}",
                'consentFormLink' => "https://{$tenantSub}{$tenantEndpoint}/consent-form",
                'termsLink'       => "https://{$tenantSub}{$tenantEndpoint}/terms-of-service",
                'privacyLink'     => "https://{$tenantSub}{$tenantEndpoint}/privacy-policy",
                'keyword'         => null,
            ];

            //  if ($request->boolean('send_email', true) && $booking->email) {
            //    Mail::to($booking->email)->send(new DepositConfirmation($dataCommon));
            //}

            return response()->json([
                'booking' => $booking->makeHidden(['updated_at', 'deleted_at', 'tenant_id', 'brand_id']),
                'payment_info' => [
                    'pay_full' => $request->pay_full ?? false,
                    'total_amount' => $totalServiceAmount,
                    'deposit_amount' => $deposit,
                    'balance' => $balance,
                ]
            ], 201);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    private function generateBookingCode(): string
    {
        do {
            // sinh 4 byte ngẫu nhiên → 8 ký tự hex
            $code = 'BOOK-' . strtoupper(bin2hex(random_bytes(4)));
            // or if you want alphanumeric: Str::upper(Str::random(8))
        } while (Booking::where('booking_code', $code)->exists());

        return $code;
    }

    /**
     * Tạo voucher tự động cho booking
     */
    private function createAutoVoucherForBooking(Booking $booking): ?array
    {
        try {
            // Lấy treatment date từ service booking đầu tiên
            $firstServiceBooking = $booking->serviceBookings()->orderBy('from_time')->first();
            
            if (!$firstServiceBooking) {
                Log::warning('No service booking found for voucher creation', [
                    'booking_id' => $booking->id,
                ]);
                return null;
            }

            $treatmentDate = \Carbon\Carbon::parse($firstServiceBooking->from_time);
            
            $vouchers = [];
            
            // Tạo voucher $30 (Touch-up) - 3 tháng
            $touchupVoucher = $this->createTouchupVoucher($booking, $treatmentDate);
            if ($touchupVoucher) {
                $vouchers[] = [
                    'code' => $touchupVoucher->voucher_code,
                    'value' => $touchupVoucher->value,
                    'type' => 'Touch-up',
                    'expired_at' => $touchupVoucher->end_date->format('Y-m-d H:i:s'),
                ];
            }
            
            // Tạo voucher $50 (Treatment) - 2 tháng
            $treatmentVoucher = $this->createTreatmentVoucher($booking, $treatmentDate);
            if ($treatmentVoucher) {
                $vouchers[] = [
                    'code' => $treatmentVoucher->voucher_code,
                    'value' => $treatmentVoucher->value,
                    'type' => 'Treatment',
                    'expired_at' => $treatmentVoucher->end_date->format('Y-m-d H:i:s'),
                ];
            }

            if (!empty($vouchers)) {
                Log::info('Auto vouchers created for booking', [
                    'booking_id' => $booking->id,
                    'vouchers_count' => count($vouchers),
                    'treatment_date' => $treatmentDate,
                ]);

                return $vouchers;
            }

            return null;
        } catch (\Exception $e) {
            Log::error('Failed to create auto vouchers for booking', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
            return null;
        }
    }

    /**
     * Tạo Touch-up voucher ($30) - 3 tháng
     */
    private function createTouchupVoucher(Booking $booking, $treatmentDate): ?Voucher
    {
        try {
            $voucher = Voucher::create([
                'id' => Str::uuid(),
                'voucher_code' => $this->generateTouchupVoucherCode($booking),
                'voucher_apply_rule' => 'T', // Touch-up services
                'value' => 30.00,
                'start_date' => $treatmentDate,
                'end_date' => $treatmentDate->copy()->addMonths(3),
                'duration' => 90, // 3 tháng
                'is_used' => false,
                'is_sent' => false,
            ]);

            // Tạo booking voucher
            BookingVoucher::create([
                'id' => Str::uuid(),
                'booking_id' => $booking->id,
                'voucher_id' => $voucher->id,
                'customer_id' => $booking->id,
            ]);

            // Gửi email
            // $this->sendTouchupVoucherEmail($booking, $voucher);
            $voucher->update(['is_sent' => true]);

            Log::info('Touch-up voucher created', [
                'booking_id' => $booking->id,
                'voucher_code' => $voucher->voucher_code,
                'treatment_date' => $treatmentDate,
                'expiry_date' => $voucher->end_date,
            ]);

            return $voucher;
        } catch (\Exception $e) {
            Log::error('Failed to create touch-up voucher', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
            return null;
        }
    }

    /**
     * Tạo mã voucher cho Touch-up
     */
    private function generateTouchupVoucherCode(Booking $booking): string
    {
        $bookingCode = $booking->booking_code ?? substr($booking->id, 0, 8);
        $monthYear = '082025';
        return "TU{$bookingCode}30"; // TU = Touch-up, 30 = $30
    }

    /**
     * Gửi email Touch-up voucher
     */
    private function sendTouchupVoucherEmail(Booking $booking, Voucher $voucher): void
    {
        try {
            $emailData = [
                'customer_name' => $booking->first_name . ' ' . $booking->last_name,
                'voucher_code' => $voucher->voucher_code,
                'voucher_type' => 'Touch-up Voucher ($30)',
                'value' => $voucher->value,
                'end_date' => $voucher->end_date->format('d/m/Y'),
                'location_name' => $booking->location->name ?? 'SOMA',
                'campaign_name' => 'Touch-up E-Voucher',
            ];

            // \Illuminate\Support\Facades\Mail::send('emails.touchup_voucher', $emailData, function ($message) use ($booking) {
            //     $message->to($booking->email)
            //             ->subject('Touch-up Voucher - SOMA');
            // });

            Log::info('Touch-up voucher email sent', [
                'booking_id' => $booking->id,
                'email' => $booking->email,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to send touch-up voucher email', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Tạo Treatment voucher ($50) - 2 tháng
     */
    private function createTreatmentVoucher(Booking $booking, $treatmentDate): ?Voucher
    {
        try {
            $voucher = Voucher::create([
                'id' => Str::uuid(),
                'voucher_code' => $this->generateTreatmentVoucherCode($booking),
                'voucher_apply_rule' => 'A', // All services
                'value' => 50.00,
                'start_date' => $treatmentDate,
                'end_date' => $treatmentDate->copy()->addMonths(2),
                'duration' => 60, // 2 tháng
                'is_used' => false,
                'is_sent' => false,
            ]);

            // Tạo booking voucher
            BookingVoucher::create([
                'id' => Str::uuid(),
                'booking_id' => $booking->id,
                'voucher_id' => $voucher->id,
                'customer_id' => $booking->id,
            ]);

            // Gửi email
            // $this->sendTreatmentVoucherEmail($booking, $voucher);
            $voucher->update(['is_sent' => true]);

            Log::info('Treatment voucher created', [
                'booking_id' => $booking->id,
                'voucher_code' => $voucher->voucher_code,
                'treatment_date' => $treatmentDate,
                'expiry_date' => $voucher->end_date,
            ]);

            return $voucher;
        } catch (\Exception $e) {
            Log::error('Failed to create treatment voucher', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
            return null;
        }
    }

    /**
     * Tạo mã voucher cho Treatment
     */
    private function generateTreatmentVoucherCode(Booking $booking): string
    {
        $bookingCode = $booking->booking_code ?? substr($booking->id, 0, 8);
        $monthYear = '082025';
        return "TR{$bookingCode}50"; // TR = Treatment, 50 = $50
    }

    /**
     * Gửi email Treatment voucher
     */
    private function sendTreatmentVoucherEmail(Booking $booking, Voucher $voucher): void
    {
        try {
            $emailData = [
                'customer_name' => $booking->first_name . ' ' . $booking->last_name,
                'voucher_code' => $voucher->voucher_code,
                'voucher_type' => 'Treatment Voucher ($50)',
                'value' => $voucher->value,
                'end_date' => $voucher->end_date->format('d/m/Y'),
                'location_name' => $booking->location->name ?? 'SOMA',
                'campaign_name' => 'Treatment E-Voucher',
            ];

            // \Illuminate\Support\Facades\Mail::send('emails.treatment_voucher', $emailData, function ($message) use ($booking) {
            //     $message->to($booking->email)
            //             ->subject('Treatment Voucher - SOMA');
            // });

            Log::info('Treatment voucher email sent', [
                'booking_id' => $booking->id,
                'email' => $booking->email,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to send treatment voucher email', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    private function shouldSendMail($old, $new): bool
    {
        return $new['status_request'] === 'Approved' &&
            (
                $old->from_time !== $new['from_time'] ||
                $old->to_time !== $new['to_time'] ||
                $old->price != $new['price'] ||
                $old->status_request !== $new['status_request']
            );
    }

    private function calculateBookingTotals(
        Collection $serviceBookings,
        bool $isPaid,
        ?float $existingDeposit = null
    ): array {
        // 1) Lọc ra các serviceBooking chưa bị "Rejected"
        $remainingSB = $serviceBookings
            ->filter(fn($s) => $s->status_request !== 'Rejected');

        // 2) Tính tổng tiền của remainingSB
        $totalRemainingAmount = $remainingSB->sum(fn($s) => (float) $s->price);

        // 3) Tính depositAmount
        $depositAmount = 0.0;

        if ($isPaid) {
            // 3a) If no $existingDeposit or = 0, consider as full payment initially
            if (empty($existingDeposit)) {
                // Full payment initially, but now cancel, must reduce deposit based on remaining services
                // Determine initial service count (including both "Rejected" and non-Rejected before cancel)
                $originalCount = $serviceBookings->count();
                if ($originalCount > 0) {
                    // Calculate deposit for each initial service (total initial = existingDeposit before cancel)
                    $depositPerService = $serviceBookings->sum(fn($s) => (float) $s->price) / $originalCount;
                    // Remaining services count = count(remainingSB)
                    $depositAmount = $depositPerService * $remainingSB->count();
                } else {
                    $depositAmount = 0.0;
                }
                // If depositAmount exceeds remaining total, cap it to remaining total
                if ($depositAmount > $totalRemainingAmount) {
                    $depositAmount = $totalRemainingAmount;
                }
            }
            // 3b) If $existingDeposit > 0 and < initial total, customer only paid small deposit
            else {
                // Keep old deposit if still <= remaining total,
                // if old deposit > remaining total (e.g., cancel many services) then cap to remaining total
                $depositAmount = min($existingDeposit, $totalRemainingAmount);
            }
        }
        // 3c) If not full payment, deposit = 100 × remaining services count (small deposit model)
        else {
            $depositAmount = 100 * $remainingSB->count();
            if ($depositAmount > $totalRemainingAmount) {
                $depositAmount = $totalRemainingAmount;
            }
        }

        // 4) Tính balance = tổng tiền còn lại − deposit
        $balance = $totalRemainingAmount - $depositAmount;

        return [
            'remainingSB'          => $remainingSB,
            'totalRemainingAmount' => $totalRemainingAmount,
            'depositAmount'        => $depositAmount,
            'balance'              => $balance,
            'paid'                 => $isPaid,
        ];
    }

    protected function buildConfirmationData(Booking $booking, ServiceBooking $sb, Location $location): array
    {
        $service       = optional($sb->service)->name ?? 'Unknown Service';
        $therapistName = optional($sb->therapist)->full_name
            ?? optional($sb->therapist)->first_name . ' ' . optional($sb->therapist)->last_name
            ?? 'Unknown Therapist';

        // Salon address parts
        $addr = json_decode($location->address ?? '[]', true);
        $salonAddress = implode(', ', array_filter([
            $addr['street']    ?? null,
            $addr['city']      ?? null,
            $addr['state']     ?? null,
            $addr['postal_code'] ?? null,
            $addr['country']   ?? null,
        ]));

        $tenant    = \Eds\EdsPackage\Models\Tenant::current();
        $domain    = $tenant->endpoind_user ?? '.komobook.com';
        $subdomain = $tenant->domain       ?? 'dev';
        $baseUrl   = "https://{$subdomain}.{$domain}";
        $tenantDomain =  \Eds\EdsPackage\Models\Tenant::current()->name ?? 'Soma';
        $salonName    = $tenantDomain . ' – ' . ($location->name ?? 'Unknown Salon');
        return [
            'customerName'     => "{$booking->first_name} {$booking->last_name}",
            'customerPhone'    => $booking->phone,
            'customerEmail'    => $booking->email,
            'bookingCode'      => $booking->booking_code,
            // for a single-service mail you can pass a flat service or, like below, still use therapists[]
            'therapists'       => [[
                'service'         => $service,
                'name'            => $therapistName,
                'from_time'       => $sb->from_time,
                'to_time'         => $sb->to_time,
                'consentFormLink' => $sb->service->consent_form_link
                    ?: optional($sb->service->serviceGroup)->consent_form_link,
            ]],
            'bookingDateTime'  => Carbon::parse($booking->appointment_time)->format('d M Y \a\t H:i'),
            'salonName'        => $salonName,
            'service'          => $service,
            'salonAddress'     => $salonAddress,
            'salonEmail'       => $location->email ?? 'noreply@your-domain.com',
            'deposit'          => $booking->deposit_amount,
            'remaining'        => $booking->balance,
            'total'        => $booking->total_bill,
            'hotline'          => $tenant->phone_number ?? 'N/A',
            'website'          => $baseUrl,
            'consentFormLink'  => "{$baseUrl}/consent-form",
            'termsLink'        => "{$baseUrl}/terms-of-service",
            'privacyLink'      => "{$baseUrl}/privacy-policy",
            'keyword'          => null,
        ];
    }
    
    public function update(Request $request, $id)
    {
        DB::beginTransaction();

        try {


            // 1. Validate đầu vào
            $request->validate([
                'status'                          => 'nullable|string|in:Waiting,Cancel,Done,Refund,Reschedule',
                'cancel_reason'                   => 'required_if:status,Cancel|string|max:255',
                'therapists'                      => 'sometimes|array',
                'therapists.*.service_booking_id' => 'nullable|uuid|exists:service_bookings,id',
                'therapists.*.therapist_id'       => 'nullable|uuid',
                'therapists.*.service_id'         => 'nullable|uuid|exists:services,id',
                'therapists.*.price'              => 'nullable|numeric|min:0',
                'therapists.*.from_time'          => 'nullable|date',
                'therapists.*.to_time'            => 'nullable|date|after:therapists.*.from_time',
                'therapists.*.status_request'     => 'required|in:Pending,Approved,Rejected,AnyTherapist,InService,Completed,WaitingPayment,Done,Undentified,Expired,PartialPaid',
                'deposit_amount'                  => 'nullable|numeric|min:0',
                'discount'                  => 'nullable|numeric|min:0',
                'payment_status'                  => 'nullable|in:Paid,Pending,On Arrival,WaitingPayment',
                'updated_by'                      => 'nullable|string',
                'booking_note'                    => 'nullable|string',
                'payment_detail'                  => 'nullable|array',
                'created_by_employee_id'          => 'nullable|uuid',
                'photo_payment_receipts'   => 'sometimes|array',
                'photo_payment_receipts.*' => 'string|url',
                'send_email' => 'nullable|boolean',
                // Add validation for images if you want to receive receipt images partially
                'images'         => 'nullable|array',
                'images.*'       => 'string',
            ]);

            // 2. Lấy booking và lưu lại trạng thái cũ, deposit cũ
            $booking         = Booking::findOrFail($id);
            $oldDeposit      = $booking->deposit_amount;
            $oldBookingStatus = $booking->status;

            $updateData = $request->only([
                'status',
                'updated_by',
                'booking_note',
                'deposit_amount',
                'payment_detail',
                'payment_status',
                'cancel_reason',
                'first_name',
                'last_name',
                'email',
                'created_by_employee_id'
            ]);
            \Log::info('Update data:', $updateData); // Log để debug
            // Capture old creator BEFORE update for accurate history
            $oldCreatorBeforeUpdate = $booking->created_by_employee_id;
            if (!empty($updateData)) {
                $booking->update($updateData);
            }

            // Ghi lịch sử đổi người tạo (created_by_employee_id) nếu có thay đổi
            if ($request->has('created_by_employee_id')) {
                $oldCreator = $oldCreatorBeforeUpdate;
                $newCreator = $booking->created_by_employee_id;
                \Log::info('Creator change check', [
                    'booking_id' => $booking->id,
                    'old_creator' => $oldCreator,
                    'new_creator' => $newCreator,
                ]);
                if ($oldCreator !== $newCreator) {
                    try {
                        $userName = $this->resolveUserNameFromToken($request);
                        $feText = $request->updated_by ?? '';
                        $actionText = $feText !== '' ? $feText : $userName;
                        \Log::info('Writing creator change history', [
                            'booking_id' => $booking->id,
                            'actionText' => $actionText,
                        ]);
                        BookingStatusHistory::createWithNote([
                            'booking_id'          => $booking->id,
                            'booking_code'        => $booking->booking_code,
                            'service_booking_id'  => null,
                            'previous_status'     => $oldBookingStatus,
                            'new_status'          => $booking->status,
                            'created_by_admin_id' => $request->header('X-User-Id'),
                        ], ['created_by_employee_id' => $oldCreator], ['created_by_employee_id' => $newCreator], $actionText);
                    } catch (\Throwable $e) {
                        \Log::warning('Failed to write creator change history', [
                            'booking_id' => $booking->id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                }
            }


            $this->saveComment($booking, $request);
            //////////COmment 
            $onlyComment = $request->filled('booking_note') || $request->filled('comment');
            // Kiểm tra không có các trường update khác
            $hasOtherUpdates = $request->hasAny([
                'status',
                'deposit_amount',
                'payment_status',
                'therapists',
                'photo_payment_receipts',
                'cancel_reason'
            ]);
            if ($onlyComment && ! $hasOtherUpdates) {
                DB::commit();
                return response()->json([
                    'status_code' => 200,
                    'message' => 'Comment saved',
                    'booking' => $booking->fresh()
                ], 200);
            }

            /////////////////////
            $location = Location::findOrFail($booking->location_id);
            $oldBookingStatus = $booking->status;
            $oldDeposit       = $booking->deposit_amount;
            $booking->load('serviceBookings');
            $oldTimes        = $booking->serviceBookings
                ->pluck('from_time')
                ->sort()
                ->values();
            $oldTherapists   = $booking->serviceBookings
                ->pluck('therapist_id')
                ->sort()
                ->values();
            if ($request->filled('consentform_links')) {
                $new = $request->input('consentform_links');
                $new = is_array($new) ? $new : [$new];

                $old = $booking->consentform_links;

                if (is_string($old)) {
                    $old = json_decode($old, true);
                }

                $old = is_array($old) ? $old : [];

                // Thêm các link mới vào mà chưa có trong $old
                $merged = array_values(array_unique(array_merge($old, $new)));

                // So sánh trước & sau khi merge để biết có thay đổi không
                $oldNormalized = $old;
                $mergedNormalized = $merged;
                sort($oldNormalized);
                sort($mergedNormalized);

                if ($oldNormalized !== $mergedNormalized) {
                    $booking->update(['consentform_links' => $merged]);

                    DB::commit();

                    return response()->json([
                        'key'         => 'booking_update_success',
                        'message'     => 'Đã thêm liên kết consent form mới',
                        'status_code' => 200,
                        'data'        => [
                            'consentform_links' => $merged,
                            'booking_id'        => $booking->id,
                        ],
                    ], 200, [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
                }

                // Không có gì mới để thêm
                return response()->json([
                    'key'         => 'booking_no_change',
                    'message'     => 'Không có thay đổi liên kết consent form',
                    'status_code' => 200,
                    'data'        => [
                        'consentform_links' => $old,
                        'booking_id'        => $booking->id,
                    ],
                    
                ], 200, [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            }




            if ($request->filled('photo_payment_receipt')) {
                // 1) Lấy mảng URL mới từ request
                $new = $request->input('photo_payment_receipt');
                $new = is_array($new) ? $new : [$new]; // Ensure it's an array

                // 2) Đọc mảng URL cũ từ model (có thể là JSON string hoặc array đã cast)
                $old = $booking->photo_payment_receipt;

                // Ensure $old is always an array
                if (is_string($old)) {
                    $old = json_decode($old, true);
                }

                $old = is_array($old) ? $old : []; // If it's not an array, set it to an empty array

                // 3) Merge + loại trùng
                $all = array_values(array_unique(array_merge($old, $new)));

                // 4) Lưu về CSDL (Booking model phải cast cột này thành array/json)
                $booking->update(['photo_payment_receipt' => $all]);

                DB::commit();

                return response()->json([
                    'key'     => 'booking_update_success',
                    'message' => 'Ảnh phiếu thanh toán đã được cập nhật',
                    'data'    => ['images' => $all, 'booking' => $booking],
                ], 200, [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            }


            // 2) Fill các field còn lại



            // 4. Cập nhật thông tin cơ bản của booking
            $booking->update([
                'status'         => $request->status         ?? $booking->status,
                'updated_by'     => $request->updated_by     ?? $booking->updated_by,
                'booking_note'   => $request->booking_note   ?? $booking->booking_note,
                // ✅ Không cập nhật deposit_amount - giữ nguyên giá trị gốc
                'cancel_reason'  => $request->status === 'Cancel'
                    ? $request->cancel_reason
                    : $booking->cancel_reason,
                'payment_status' => $request->payment_status  ?? $booking->payment_status,
            ]);

            // 5. Xác định flags để gửi mail
            $sendCancelMail = ($oldBookingStatus !== 'Cancel' && $booking->status === 'Cancel');
            $sendMail       = ($oldBookingStatus !== $booking->status && $booking->status !== 'Cancel');



            // 7. Xóa ServiceBooking không còn trong request
            if ($request->has('therapists')) {
                $keep = collect($request->therapists)
                    ->pluck('service_booking_id')
                    ->filter()
                    ->all();
                ServiceBooking::where('booking_id', $booking->id)
                    ->whereNotIn('id', $keep)
                    ->delete();
            }
            $oldRejectedAmount = $booking->serviceBookings
                ->where('status_request', 'Rejected')
                ->sum(fn($s) => (float) $s->price);
            if ($request->has('therapists') && is_array($request->therapists)) {
                // 8. Cập nhật/Thêm ServiceBooking và lưu lịch sử
                foreach ($request->therapists as $item) {
                    if (!empty($item['service_booking_id'])) {
                        // 8.1. Cập nhật ServiceBooking đã có
                        $sb     = ServiceBooking::findOrFail($item['service_booking_id']);
                        $oldSb  = clone $sb;
                        $prev   = $oldSb->status_request;
                        // Keep old snapshot to log old/new service and finance deltas
                        $oldDataForHistory = $oldSb->only([
                            'service_id',
                            'price',
                            'discount_amount',
                            'deposit_amount',
                            'from_time',
                            'to_time',
                            'status_request',
                            'therapist_id'
                        ]);

                        $updateArr = [
                            'therapist_id'   => $item['therapist_id'],
                            'service_id'     => $item['service_id'],
                            'price'          => $item['price'],
                            'from_time'      => $item['from_time'],
                            'to_time'        => $item['to_time'],
                            'status_request' => $item['status_request'],
                        ];
                        if (isset($item['discount_amount'])) {
                            $updateArr['discount_amount'] = $item['discount_amount'];
                            $updateArr['subtotal_after_discount'] = $item['price'] - $item['discount_amount'];
                        }
                        if (isset($item['deposit_amount'])) {
                            $updateArr['deposit_amount'] = $item['deposit_amount'];
                            $updateArr['deposit_ratio'] = $booking->total_bill > 0 ? $item['deposit_amount'] / $booking->total_bill : 0;
                        }
                        $sb->update($updateArr);
                        $shouldSend = $request->boolean('send_email', true);
                        if ($shouldSend) {
                            // 8.2. Gửi email ngay khi serviceBooking chuyển sang Approved
                            if ($prev !== 'Approved' && $item['status_request'] === 'Approved') {
                                // Tách data riêng cho email confirm
                                $confirmData = $this->buildConfirmationData($booking, $sb, $location);
                                if ($booking->email) {   
                            //        Mail::to($booking->email)
                              //          ->send(new AppointmentConfirmation($confirmData));
                                }
                            }

                            if ($prev !== 'Rejected' && $item['status_request'] === 'Rejected') {
                                $sendCancelMail = true;
                            }
                        }
                        BookingStatusHistory::createWithNote([
                            'booking_id'          => $booking->id,
                            'booking_code'        => $booking->booking_code,
                            'service_booking_id'  => $sb->id,
                            'previous_status'     => $prev,
                            'new_status'          => $item['status_request'],
                            'booking_note'        => $item['booking_note'] ?? null,
                            'created_by_admin_id' => $request->header('X-User-Id'),
                        ], $oldDataForHistory, $item, $request->updated_by ?: $this->resolveUserNameFromToken($request));
                    } else {
                        // 8.3. Create new ServiceBooking if no ID exists
                        $sb = ServiceBooking::create([
                            'id'               => Str::uuid(),
                            'booking_id'       => $booking->id,
                            'therapist_id'     => $item['therapist_id'],
                            'service_id'       => $item['service_id'],
                            'price'            => $item['price'],
                            'from_time'        => $item['from_time'],
                            'to_time'          => $item['to_time'],
                            'status'           => 'Waiting',
                            'status_request'   => $item['status_request'],
                            'deposit_amount'   => isset($item['deposit_amount']) ? $item['deposit_amount'] : 0,
                            'deposit_ratio'    => $booking->total_bill > 0 ? ((isset($item['deposit_amount']) ? $item['deposit_amount'] : 0) / $booking->total_bill) : 0,
                            'discount_amount'  => isset($item['discount_amount']) ? $item['discount_amount'] : 0,
                            'subtotal_after_discount' => isset($item['discount_amount']) ? ($item['price'] - $item['discount_amount']) : $item['price'],
                        ]);

                        $sendMail = true;
                        $prev     = 'New';

                        BookingStatusHistory::createWithNote([
                            'booking_id'          => $booking->id,
                            'booking_code'        => $booking->booking_code,
                            'service_booking_id'  => $sb->id,
                            'previous_status'     => $prev,
                            'new_status'          => $item['status_request'],
                            'booking_note'        => $item['booking_note'] ?? null,
                            'created_by_admin_id' => $request->header('X-User-Id'),
                        ], [], $item, $request->updated_by ?: $this->resolveUserNameFromToken($request));
                    }
                }
            }

            $booking->refresh();
            $booking->load('serviceBookings');
            
            // Lấy tất cả service bookings theo thứ tự thời gian
            $allServiceBookings = $booking->serviceBookings()
                ->orderBy('from_time', 'asc')
                ->get();
            
            // Tách thành active và rejected services
            $activeSB = $allServiceBookings->where('status_request', '!=', 'Rejected');
            $rejectedSB = $allServiceBookings->where('status_request', 'Rejected');
            
            // Tính tổng bill của active services
            $total_bill = $activeSB->sum(function ($sb) {
                $price = (float) $sb->price;
                $discount = isset($sb->discount_amount) ? (float) $sb->discount_amount : 0;
                return $price - $discount;
            });
            
            // Phân bổ lại deposit theo thứ tự thời gian
            $this->redistributeDeposits($allServiceBookings, $activeSB, $rejectedSB);
            
            // Tính lại tổng deposit sau khi phân bổ
            $totalDeposit = $activeSB->sum('deposit_amount');
            // Trừ voucher_price khỏi tổng để total_bill là số tiền sau voucher
            $voucherReduction = (float) ($booking->voucher_price ?? 0);
            $netTotal = max(0, $total_bill - $voucherReduction);
            // BỎ CLAMP: cho phép deposit vượt quá netTotal
            $balance = max(0, $netTotal - $totalDeposit);
            
            // Cập nhật deposit và balance của booking
            $booking->update([
                'total_bill' => $netTotal,
                'deposit_amount' => $totalDeposit,
                'balance' => $balance,
            ]);
            
            // ✅ Sử dụng BookingFinanceService để tính toán tài chính
            $this->financeService->updateBookingFinance($booking);
            // === END PATCH ===

            // ✅ Không tự động tạo payment history trong update() nữa
            // Vì đã có API partialPayment() riêng để xử lý thanh toán từng phần
            // Payment history chỉ được tạo qua API partialPayment() hoặc checkout()

            $activeSB = $booking->serviceBookings
                ->where('status_request', '!=', 'Rejected');
            if ($activeSB->isEmpty()) {
                $booking->update([
                    'status'            => 'Cancel',      // if you want to mark entire booking as Cancel
                    'total_bill'        => 0,
                    'stripe_aferpay_fee' => 0,
                    'stripe_card_fee'   => 0,
                    'deposit_amount'    => 0,
                    'balance'           => 0,
                ]);
            }
            if ($activeSB->isNotEmpty()) {
                // Lấy thời gian bắt đầu sớm nhất trong số đó
                $earliest = $activeSB->min('from_time');
                $booking->update(['appointment_time' => $earliest]);
            }

            $location    = Location::find($booking->location_id);
            $contactData = json_decode($location->contact, true) ?: [];
            $tenantDomain = \Eds\EdsPackage\Models\Tenant::current()->endpoind_user ?? '.komobook.com';
            $tenantSubdomain = \Eds\EdsPackage\Models\Tenant::current()->domain ?? 'dev';
            $websiteLink   = "https://{$tenantSubdomain}.{$tenantDomain}";
            // Tạo mảng dữ liệu chung TRƯỚC khi gửi mail:
            $commonDataUpdate = [
                'customerName'       => "{$booking->first_name} {$booking->last_name}",
                'bookingCode'        => $booking->booking_code,
                'bookingDateTime'    => Carbon::parse($booking->appointment_time)->format('d M Y \a\t H:i'),
                'salonName'          => Location::find($booking->location_id)->name ?? 'Unknown Salon',
                'salonLocation'      => Location::find($booking->location_id)->name ?? '',
                'salonAddress'       => implode(', ', array_filter(json_decode(Location::find($booking->location_id)->address ?? '[]', true))),
                'services'           => $activeSB->map(fn($s) => optional($s->service)->name)->toArray(),
                'totalServiceAmount' => $booking->total_bill ?? 0,
                'deposit'            => $booking->deposit_amount,
                'balance'            => $booking->balance,
                'salonEmail'   => $contactData['email'],
                'hotline'   => $contactData['phone_number'],
                'website'      => $websiteLink,
                // Thêm therapists vào đây
                'therapists'         => $activeSB->map(function ($s) {
                    return [
                        'name'      => optional($s->therapist)->full_name
                            ?? (optional($s->therapist)->first_name . ' ' . optional($s->therapist)->last_name)
                            ?? 'Unknown',
                        'service'   => optional($s->service)->name ?? 'Unknown',
                        'from_time' => $s->from_time,
                        'to_time'   => $s->to_time,
                    ];
                })->values()->toArray(),
            ];

            // Log cụ thể giá trị truyền vào mail
            \Log::error('DEBUG therapists in update', [

                'therapists' => $commonDataUpdate['therapists'],

            ]);


            // So sánh cũ – mới:

            $newTimes      = $activeSB->pluck('from_time')->sort()->values();
            $newTherapists  = $activeSB->pluck('therapist_id')->sort()->values();

            $isRescheduled      = $oldTimes->first() !== $newTimes->first();
            $isTherapistChanged = $oldTherapists->diff($newTherapists)->isNotEmpty();

            // Log chi tiết service name và status_request của từng service booking
            \Log::info('ServiceBooking status detail', [
                'booking_id' => $booking->id,
                'serviceBookings' => $booking->serviceBookings->map(function ($sb) {
                    return [
                        'id'            => $sb->id,
                        'service_name'  => optional($sb->service)->name,
                        'status_request' => $sb->status_request,
                        'from_time'     => $sb->from_time,
                        'to_time'       => $sb->to_time,
                    ];
                }),
                'total_bill' => $booking->total_bill,
                'bookingDateTime'    => Carbon::parse($booking->appointment_time)->format('d M Y \a\t H:i'),
                'totalServiceAmount' => $commonDataUpdate['totalServiceAmount'],
                'commonDataUpdate' => $commonDataUpdate,
            ]);


            // Lấy active ServiceBooking sau khi update
            // --- BẮT ĐẦU PATCH ---
            // Lấy lại tập active ServiceBooking
            $activeSB = $booking->serviceBookings
                ->where('status_request', '!=', 'Rejected');

            // Đếm xem còn bao nhiêu dịch vụ chưa bị reject
            $activeCount = $activeSB->count();

            // Xác định newTimes, newTherapists dựa trên activeSB
            $newTimes      = $activeSB->pluck('from_time')->sort()->values();
            $newTherapists = $activeSB->pluck('therapist_id')->sort()->values();

            // Chỉ đánh giá reschedule/therapist change khi vẫn còn active services
            $hasActive            = $activeCount > 0;
            $isRescheduled        = $hasActive && $oldTimes->first() !== $newTimes->first();
            $isTherapistChanged   = $hasActive && $oldTherapists->diff($newTherapists)->isNotEmpty();

            // GỬI mail Rescheduled chỉ khi còn ít nhất 1 service active
         //  if (($isRescheduled) && $hasActive) {
           //     Mail::to($booking->email)
             //       ->send(new AppointmentRescheduled($commonDataUpdate));
           // }
            // --- KẾT THÚC PATCH ---

            // 9. Cập nhật lại appointment_time và totals
            $paymentStatus = $request->input('payment_status', $booking->payment_status);
            $isPaid        = $paymentStatus === 'Paid';
            $booking->payment_status = $paymentStatus;

            // Lấy lại active ServiceBooking
            $activeSB = $booking->serviceBookings
                ->where('status_request', '!=', 'Rejected');

            if ($activeSB->isNotEmpty()) {
                $earliest = $activeSB->min('from_time');
                $booking->update(['appointment_time' => $earliest]);
            }


            // Bước 1: lấy phí theo phương thức
            $paymentMethod = $booking->payment_method;

            if ($paymentMethod === 'stripeAfterpayLink') {
                $feePercent = \Eds\EdsPackage\Models\Tenant::current()->stripe_aferpay_fee ?? 0;
                $feeColumn  = 'stripe_aferpay_fee';
            } elseif ($paymentMethod === 'stripePaymentLink') {
                $feePercent = \Eds\EdsPackage\Models\Tenant::current()->stripe_card_fee ?? 0;
                $feeColumn  = 'stripe_card_fee';
            } else {
                $feePercent = 0;
                $feeColumn  = null;
            }

            // If booking has canceled all services, no more fees
            if ($booking->status === 'Cancel' && $activeSB->count() === 0) {
                $booking->update([
                    'total_bill'     => 0,
                    $feeColumn       => 0,
                    'deposit_amount' => 0,
                    'balance'        => 0,
                ]);
            } else {
                // Bước 2: tính toán lại tổng
                $totalBill = $booking->total_bill;

                // 2) Giữ nguyên deposit_amount đã lưu (đã bao gồm fee)
                $deposit_amount = $booking->deposit_amount;
                
                // 3) Tính tổng payment history
                $paidAmount = $this->financeService->calculatePaidAmount($booking->id);
                
                // 4) Tính balance = total_bill - deposit_amount - payment_history
                $balance = max(round($totalBill - $deposit_amount - $paidAmount, 2), 0);
                
                // Clamp deposit không vượt quá totalBill
                $deposit_amount = min($deposit_amount, $totalBill);
                $balance = max(round($totalBill - $deposit_amount - $paidAmount, 2), 0);
                $booking->update([
                    'total_bill'     => $totalBill,
                    'deposit_amount' => $deposit_amount,
                    'balance'        => $balance,
                ]);
            }



            // 10. Chuẩn bị data chung cho mail
            $serviceNamesActive = $booking->serviceBookings
                ->where('status_request', '!=', 'Rejected')
                ->map(fn($s) => optional($s->service)->name ?? 'Unknown')
                ->toArray();

            $location    = Location::find($booking->location_id);
            $tenantDomain = Tenant::current()->name ?? 'dev';
            $salonName    = $tenantDomain . ' – ' . ($location->name ?? 'Unknown Salon');
            $salonAddress = 'Unknown Address';
            if ($location && $location->address) {
                $addr = json_decode($location->address, true);
                $parts = [];
                if (!empty($addr['street']))      $parts[] = $addr['street'];
                if (!empty($addr['city']))        $parts[] = $addr['city'];
                if (!empty($addr['state']))       $parts[] = $addr['state'];
                if (!empty($addr['postal_code'])) $parts[] = $addr['postal_code'];
                if (!empty($addr['country']))     $parts[] = $addr['country'];
                $salonAddress = implode(', ', $parts);
            }

            $tenantDomain = \Eds\EdsPackage\Models\Tenant::current()->endpoind_user ?? '.komobook.com';
            $tenantSubdomain = \Eds\EdsPackage\Models\Tenant::current()->domain ?? 'dev';
            $termsLink   = "https://{$tenantSubdomain}.{$tenantDomain}/terms-of-service";
            $privacyLink = "https://{$tenantSubdomain}.{$tenantDomain}/privacy-policy";
            $therapistsData = $booking->serviceBookings
                ->where('status_request', '!=', 'Rejected')
                ->map(function ($sb) {
                    // prioritize link from service itself, if null then get from its group
                    $link = $sb->service->consent_form_link
                        ?: optional($sb->service->serviceGroup)->consent_form_link;

                    return [
                        'service'         => optional($sb->service)->name ?? 'Unknown Service',
                        'name'   => optional($sb->therapist)->full_name
                            ?? "{$sb->therapist->first_name} {$sb->therapist->last_name}",
                        'from_time'       => $sb->from_time,
                        'to_time'         => $sb->to_time,
                        'consentFormLink' => $link,
                    ];
                })
                ->values()
                ->toArray();
            // $booking->refresh();
            $commonData = [
                'customerName'     => "{$booking->first_name} {$booking->last_name}",
                'customerPhone'    => $booking->phone,
                'customerEmail'    => $booking->email,
                'bookingCode'      => $booking->booking_code,
                'service'          => implode(', ', $serviceNamesActive),
                'bookingDateTime'  => Carbon::parse($booking->appointment_time)->format('d M Y \a\t H:i'),
                'salonName'        => $salonName,
                'salonLocation'      => $location->name ?? '',
                'salonAddress'     => $salonAddress,
                'salonEmail'       => $location->email ?? 'noreply@your-domain.com',
                'deposit'          => $booking->deposit_amount,
                'remaining'        => $booking->balance,
                'hotline'          => \Eds\EdsPackage\Models\Tenant::current()->phone_number ?? 'N/A',
                'website'          => "https://{$tenantDomain}",
                'consentFormLink'  => "https://{$tenantDomain}/consent-form",
                'termsLink'        =>     $termsLink,
                'privacyLink'      =>  $privacyLink,
                'therapists'      => $therapistsData,
                'keyword'          => null,
            ];

            // 11a. Gửi mail khi booking bị hủy
            if ($sendCancelMail) {
                $canceledServices  = $booking->serviceBookings
                    ->where('status_request', 'Rejected')
                    ->map(fn($s) => optional($s->service)->name ?? 'Unknown')
                    ->toArray();
                $remainingServices = $booking->serviceBookings
                    ->where('status_request', '!=', 'Rejected')
                    ->map(fn($s) => optional($s->service)->name ?? 'Unknown')
                    ->toArray();
                $dataCancel = [
                    'customerName'      => $commonData['customerName'],
                    'bookingCode'       => $booking->booking_code,
                    'bookingDateTime'   => $commonData['bookingDateTime'],
                    'services'          => $canceledServices,
                    'remainingServices' => $remainingServices,
                    'totalServiceAmount' => $booking->total_bill,
                    'totalRemaining'     => $booking->balance,
                    'salonName'         => $commonDataUpdate["salonName"],
                    'salonLocation'     => $commonDataUpdate["salonLocation"],   // ← thêm dòng này
                    'salonAddress'      => $commonDataUpdate["salonAddress"],
                    'rebookLink'        => 'https://your‐salon.com/book'
                ];
                if ($booking->email) {
                    //Mail::to($booking->email)->send(new AppointmentCanceled($dataCancel));
                }
            }

            // 11b. Gửi mail khi khách vừa deposit (old=0 && new>0 && new<total)
       //    $newDeposit = $booking->deposit_amount;
         //   $totalBill  = $booking->total_bill;
           // if ($oldDeposit == 0 && $newDeposit > 0 && $newDeposit < $totalBill) {
             //   Mail::to($booking->email)->send(new DepositConfirmation($commonData));
           // }

            // 11c. Gửi mail khi khách vừa pay full (old<total && new>=total)
         //   if ($oldDeposit < $totalBill && $newDeposit >= $totalBill) {
            //     Mail::to($booking->email)->send(new DepositConfirmation($commonData));
            // }

            // 11d. Gửi mail Appointment Confirmation khi chỉ cập nhật và không cancel/deposit mới
            //     if ($sendMail && !$sendCancelMail && !($oldDeposit == 0 && $newDeposit > 0)) {
            //       Mail::to($booking->email)->send(new AppointmentConfirmation($commonData));
            //            }

            // Đồng bộ lại tổng và tài chính theo một codepath duy nhất
            $this->recalculateBookingTotals($booking);

            DB::commit();
            return response()->json(['booking' => $booking], 200);
        } catch (Exception $e) {
            \Log::error('DEBUG  update', [
                'error'       => $e->getMessage(),
            ]);
            DB::rollBack();
            return response()->json([
                'message'     => 'Booking update error',
                'status_code' => 500,
                'error'       => $e->getMessage(),
            ], 500);
        }
    }

public function updateServiceBooking(Request $request, $id)
{
    try {
        // Debug log để xác nhận method được gọi
        \Log::info('=== updateServiceBooking CALLED ===', [
            'id' => $id,
            'updated_by' => $request->updated_by ?? 'NULL'
        ]);
        
        DB::beginTransaction();

        // 1) Validate request
        // Build validation rules
        $rules = [
            'therapist_id'    => 'sometimes|uuid',
            'service_id'      => 'sometimes|uuid|exists:services,id',
            'price'           => 'sometimes|numeric|min:0',
            'from_time'       => 'sometimes|nullable|date',
            'status_request'  => 'sometimes|in:Pending,Approved,Rejected,Cancelled,AnyTherapist,InService,Completed,WaitingPayment,Undentified,Expired,PartialPaid,Done',
            'booking_note'    => 'nullable|string',
            'updated_by'      => 'nullable|string',
            'instructions'    => 'nullable|string',
            'cancel_reason'   => 'nullable|string',
            'discount_amount' => 'sometimes|numeric|min:0',
            'deposit_amount'  => 'sometimes|numeric|min:0',
        ];
        
        // Bỏ validation after:from_time khi status là InService hoặc Completed
        if (in_array($request->input('status_request'), ['InService', 'Completed'])) {
            $rules['to_time'] = 'sometimes|nullable|date';
        } else {
            $rules['to_time'] = 'sometimes|nullable|date|after:from_time';
        }
        
        $validated = $request->validate($rules);

        // 2) Lấy ServiceBooking cũ
            $serviceBooking = ServiceBooking::with(['booking', 'service'])->findOrFail($id);
        $prevStatus     = $serviceBooking->status_request;
        $oldPrice       = $serviceBooking->price;
        $oldDiscount    = $serviceBooking->discount_amount ?? 0;
        $booking        = $serviceBooking->booking;
            $oldBookingDeposit = (float) ($booking->deposit_amount ?? 0);
            $oldBookingBalance = (float) ($booking->balance ?? 0);

        // Lưu tổng cũ để tính delta
        $oldBookingTotal = (float) ($booking->total_bill ?? 0);

        // 3) Lưu trạng thái cũ để so sánh
        $oldData = $serviceBooking->toArray();

        // 4) Cập nhật ServiceBooking
        $serviceBooking->fill($validated);

        // 4.1) Nếu đổi service_id mà client không gửi price -> tự set theo service mới
        if (isset($validated['service_id']) && $validated['service_id'] !== ($oldData['service_id'] ?? null)) {
            $newService = \App\Models\Service::findOrFail($validated['service_id']);

            // Nếu client KHÔNG gửi price thì dùng giá mặc định của service mới
            if (!array_key_exists('price', $validated)) {
                $serviceBooking->price = $newService->price ?? $serviceBooking->price;
            }

            // Gợi ý: cập nhật color nếu muốn đồng bộ theo service
            if (isset($newService->color)) {
                $serviceBooking->color = $newService->color;
            }

            // Nếu có from_time và service có duration -> cập nhật to_time
            if (!empty($serviceBooking->from_time) && !empty($newService->duration)) {
                $serviceBooking->to_time = \Carbon\Carbon::parse($serviceBooking->from_time)
                    ->addMinutes((int) $newService->duration);
            }
        }

        // 5) Tính lại subtotal_after_discount nếu có thay đổi price/discount/service
        if (isset($validated['price']) || isset($validated['discount_amount']) || isset($validated['service_id'])) {
            $newPrice    = $serviceBooking->price; // sau khi set ở 4.1
            $newDiscount = $validated['discount_amount'] ?? ($serviceBooking->discount_amount ?? 0);
            $serviceBooking->subtotal_after_discount = max(0, $newPrice - $newDiscount);
        }

        // 6) Nếu client gửi deposit_amount thì nhận vào (tính deposit_ratio SAU khi recalc tổng)
        if (isset($validated['deposit_amount'])) {
            $serviceBooking->deposit_amount = $validated['deposit_amount'];
            // deposit_ratio sẽ set lại sau recalc
        }

        $serviceBooking->save();

            // Lưu giá trị voucher_price trước khi recalculate
            $originalVoucherPrice = $this->voucherService->calculateTotalVoucherPrice($booking);

            // Tính tổng trước khi trừ voucher để hiển thị trong response
            $activeServices = $booking->serviceBookings()
                ->whereNotIn('status_request', ['Rejected', 'Cancelled'])
                ->get();

            $subtotalBeforeVoucher = $activeServices->sum(function ($sb) {
                $price = (float) $sb->price;
                $discount = (float) ($sb->discount_amount ?? 0);
                return max(0, $price - $discount);
            });

            // Kiểm tra nếu có voucher đã apply
            $hasAppliedVoucher = $this->voucherService->hasAppliedVouchers($booking);

        // ⬇️⬇️⬇️  CHỈNH Ở ĐÂY: Recalc tổng booking theo tất cả service (loại Rejected/Cancelled)
        $this->recalculateBookingTotals($booking); // hàm này đã gọi financeService->updateBookingFinance()

            // Nếu có voucher đã apply và voucher_price bị reset về 0, khôi phục lại giá trị
            // NHƯNG chỉ khi subtotal > 0
            if ($hasAppliedVoucher && $originalVoucherPrice > 0) {
                $currentVoucherPrice = $this->voucherService->calculateTotalVoucherPrice($booking);
                if ($currentVoucherPrice == 0) {
                    // Kiểm tra subtotal trước khi khôi phục voucher
                    $activeServices = $booking->serviceBookings()
                        ->whereNotIn('status_request', ['Rejected', 'Cancelled'])
                        ->get();
                    $subtotal = $activeServices->sum(function ($sb) {
                        $price = (float) $sb->price;
                        $discount = (float) ($sb->discount_amount ?? 0);
                        return max(0, $price - $discount);
                    });

                    // Chỉ khôi phục voucher nếu subtotal > 0 và voucher không vượt quá subtotal
                    if ($subtotal > 0 && $originalVoucherPrice <= $subtotal) {
                        $this->voucherService->updateVoucherPrice($booking, $originalVoucherPrice);
                        // Cập nhật lại tài chính sau khi khôi phục voucher
                        $this->financeService->updateBookingFinance($booking);
                    }
                }
            }

            // Sau recalc: cập nhật deposit booking theo service active và case đặc biệt 1 service 0đ
            $booking->refresh();
            $allServiceBookings = $booking->serviceBookings()->orderBy('from_time', 'asc')->get();
            $activeSB = $allServiceBookings->whereNotIn('status_request', ['Rejected', 'Cancelled']);
            $totalAfterDiscount = $activeSB->sum(function ($sb) {
                return max(0, (float)$sb->price - (float)($sb->discount_amount ?? 0));
            });
            $netTotal = max(0, $totalAfterDiscount - (float)($booking->voucher_price ?? 0));

            $totalServiceDeposit = (float) $activeSB->sum('deposit_amount');
            $depositForBooking = $totalServiceDeposit; // BỎ CLAMP: cho phép deposit vượt quá netTotal

            // Trường hợp đặc biệt: chỉ có 1 service active và subtotal = 0 => giữ nguyên deposit cũ
            if ($activeSB->count() === 1) {
                $only = $activeSB->first();
                $onlySubtotal = max(0, (float)$only->price - (float)($only->discount_amount ?? 0));
                if ($onlySubtotal == 0 && $oldBookingDeposit > 0) {
                    $depositForBooking = min($oldBookingDeposit, $netTotal);
                }
            }

            $booking->deposit_amount = $depositForBooking;
            $booking->balance        = 0; // Balance = 0, phần deposit thừa sẽ tạo coupon
            $booking->total_bill     = $netTotal;
            $booking->save();
            $this->financeService->updateBookingFinance($booking);
            
            // Tạo coupon cho phần deposit thừa
            // FIXED: Calculate overpayment correctly for cancelled bookings
            $overpayment = 0;
            if ($netTotal <= 0) {
                // All services cancelled - coupon = total paid - original total bill
                // Total paid = deposit_amount + partial payments
                $partialPayments = $this->financeService->calculatePaidAmount($booking->id);
                $totalPaid = (float) $booking->deposit_amount + $partialPayments;
                
                // Calculate original total bill from all services (including cancelled ones)
                $allServices = $booking->serviceBookings;
                $originalTotalBill = $allServices->sum(function($sb) {
                    $price = (float) $sb->price;
                    $discount = (float) ($sb->discount_amount ?? 0);
                    return max(0, $price - $discount);
                });
                $overpayment = max(0, $totalPaid - $originalTotalBill);
            } else {
                // Some services active - overpayment = deposits exceeding net total
                $overpayment = max(0, $depositForBooking - $netTotal);
            }
            
            if ($overpayment > 0) {
                $this->upsertOverpaymentCoupon($booking, $overpayment);
            }

        // Lấy tổng mới để tính delta & cập nhật các field phụ thuộc tổng
        $booking->refresh();
        $newBookingTotal = (float) ($booking->total_bill ?? 0);
        $deltaTotal      = $newBookingTotal - $oldBookingTotal;

        // Cập nhật lại deposit_ratio theo tổng mới nếu có gửi deposit_amount
        if (isset($validated['deposit_amount'])) {
            $serviceBooking->deposit_ratio = $newBookingTotal > 0
                ? ($serviceBooking->deposit_amount ?? 0) / $newBookingTotal
                : 0;
            $serviceBooking->save();
        }

        // 7) (ĐÃ BỎ LOGIC CŨ) — KHÔNG ghi đè total_bill theo 1 item nữa
        // DISABLED: Logic tạo coupon negative balance để tránh duplicate với overpayment logic
        // $createdCoupon = null;
        // if ($deltaTotal < 0) {
        //     $createdCoupon = $this->createCouponForNegativeBalance($booking, abs($deltaTotal), $serviceBooking);
        // }

            // 8) Tạo voucher nếu status mới là Done
            $createdVoucher = null;
            if ($serviceBooking->status_request === 'Done' && $prevStatus !== 'Done') {
                $createdVoucher = app(VoucherCreationService::class)->createForDoneService($serviceBooking);
                // Đánh dấu voucher đang sử dụng là đã xài với ưu tiên dựa trên service đã hoàn thành
                $this->markVouchersAsUsed($booking, $serviceBooking);
            }

        // 9) Lưu lịch sử trạng thái
            // Luôn tạo text mô tả action chi tiết, chỉ dùng FE text nếu có format đầy đủ
            $userName = $this->resolveUserNameFromToken($request);
            
            // Nếu FE chỉ gửi tên user (như "demo") thì tự tạo text mô tả chi tiết
            // Nếu FE gửi text chi tiết (như "demo confirmed service...") thì dùng text từ FE
            $feText = $request->updated_by ?? '';
            $hasDetailedText = str_contains($feText, 'service') || str_contains($feText, 'therapist') || str_contains($feText, 'confirmed') || str_contains($feText, 'pending');
            
            // Debug để kiểm tra
            \Log::info('=== ACTION TEXT DEBUG ===', [
                'feText' => $feText,
                'hasDetailedText' => $hasDetailedText,
                'userName' => $userName,
                'willCallGenerateActionText' => !$hasDetailedText
            ]);
            
            $actionText = $hasDetailedText ? $feText : self::generateActionText($userName, $oldData, $validated);
            
            // Debug để kiểm tra
            \Log::info('Action text final result', [
                'feText' => $feText,
                'hasDetailedText' => $hasDetailedText,
                'userName' => $userName,
                'actionText' => $actionText
            ]);
            
            BookingStatusHistory::createWithNote([
            'booking_id'          => $serviceBooking->booking_id,
                'booking_code'        => $booking->booking_code,
            'service_booking_id'  => $serviceBooking->id,
            'previous_status'     => $prevStatus,
            'new_status'          => $serviceBooking->status_request,
            'booking_note'        => $request->booking_note ?? null,
                'created_by_admin_id' => $request->header('X-User-Id'),
            ], $oldData, $validated, $actionText);

            // 10) Cập nhật appointment_time nếu có thay đổi thời gian
        if (isset($validated['from_time'])) {
            $this->updateBookingAppointmentTime($booking);
        }

        DB::commit();
            if (isset($validated['service_id']) && $validated['service_id'] !== ($oldData['service_id'] ?? null)) {
                $booking->refresh();
                $removedVouchers = app(VoucherCompatibilityService::class)->handle($booking, $serviceBooking);
                $hasRemovedVouchers = !empty($removedVouchers);
            }

            // Không tạo log Finance để tránh log dư thừa

            // 11) Trả về kết quả (thêm total_bill để tiện debug)
        $booking->refresh();
            $currentVoucherPrice = $this->voucherService->calculateTotalVoucherPrice($booking);

        $response = [
            'message' => 'Service booking updated successfully',
            'service_booking' => $serviceBooking->makeHidden([
                    'created_at',
                    'updated_at',
                    'deleted_at',
                    'tenant_id',
                    'brand_id'
                ]),
                'booking_total_bill'   => $booking->total_bill,        // ✅ tổng mới đúng (sau khi trừ voucher)
            'booking_balance'      => $booking->balance,
            'booking_change_value' => $booking->booking_change_value,
            'total_delta'          => $deltaTotal,
            'changes' => $this->getChangesSummary($oldData, $validated),
            'financial_summary' => [
                'old_price'        => $oldPrice,
                'new_price'        => $validated['price'] ?? $oldPrice,
                'price_difference' => ($validated['price'] ?? $oldPrice) - $oldPrice,
                'balance'          => $booking->balance,
                'change_value'     => $booking->booking_change_value,
                    'voucher_price'    => $currentVoucherPrice,
                    'subtotal_before_voucher' => $subtotalBeforeVoucher,
                    'applied_vouchers' => $this->voucherService->getAppliedVouchers($booking),
            ],
        ];

        // DISABLED: Response cho createdCoupon để tránh lỗi khi đã comment logic tạo coupon
        // if ($createdCoupon) {
        //     $response['coupon'] = [
        //         'coupon_code'    => $createdCoupon->coupon_code,
        //         'amount'         => $createdCoupon->amount,
        //         'customer_phone' => $createdCoupon->customer_phone,
        //         'customer_email' => $createdCoupon->customer_email,
        //         'customer_name'  => $createdCoupon->customer_name,
        //         'expired_at'     => $createdCoupon->expired_at->format('Y-m-d H:i:s'),
        //         'reason'         => $createdCoupon->reason,
        //     ];
        // }

            if ($createdVoucher) {
                $response['voucher'] = [
                    'voucher_code'  => $createdVoucher->voucher_code,
                    'value'         => $createdVoucher->value,
                    'type'          => $createdVoucher->voucher_apply_rule === 'T' ? 'Touch-up' : 'Treatment',
                    'start_date'    => $createdVoucher->start_date->format('Y-m-d H:i:s'),
                    'end_date'      => $createdVoucher->end_date->format('Y-m-d H:i:s'),
                ];
            }

            // Thêm thông tin về vouchers bị xóa do không tương thích với service mới
            if (isset($hasRemovedVouchers) && $hasRemovedVouchers) {
                $response['removed_vouchers'] = $removedVouchers;
                $response['warning'] = 'Một số voucher đã bị hủy do không tương thích với dịch vụ mới';
            }

            return response()->json($response, 200);
    } catch (\Illuminate\Validation\ValidationException $e) {
        DB::rollBack();
        return response()->json([
            'message' => 'Validation error',
            'errors'  => $e->errors(),
            'status_code' => 422
        ], 422);
    } catch (\Exception $e) {
        DB::rollBack();
        Log::error('Service booking update error', [
            'service_booking_id' => $id,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString(),
            'request_data' => $request->all()
        ]);
        return response()->json([
            'message'     => 'Failed to update service booking',
            'error'       => config('app.debug') ? $e->getMessage() : 'Internal server error',
            'status_code' => 500
        ], 500);
    }
}

    /**
     * Tạo coupon khi khách thiếu tiền
     */
    private function createCouponForNegativeBalance(Booking $booking, float $amount, ServiceBooking $serviceBooking): Coupon
    {
        // Validate coupon creation
        $validationService = app(\App\Services\Voucher\VoucherValidationService::class);
        $validationService->validateCouponCreation($booking, $amount);

        $couponCode = $this->generateCouponCode($booking);
        $expiredAt = now()->addMonths(6);
        
        // Tính toán giá mới trước khi đưa vào string
        $newPrice = $serviceBooking->price + $amount;
        
        $coupon = Coupon::create([
            'id' => Str::uuid(),
            'coupon_code' => $couponCode,
            'booking_id' => $booking->id,
            'customer_phone' => $booking->phone,
            'customer_email' => $booking->email ?? null, // Allow null email
            'customer_name' => "{$booking->first_name} {$booking->last_name}",
            'amount' => $amount,
            'reason' => "Service price increased from {$serviceBooking->price} to {$newPrice}. Customer owes {$amount}.",
            'status' => 'active',

            
            'tenant_id' => $booking->tenant_id,
        ]);

        Log::info('Coupon created for negative balance', [
            'booking_id' => $booking->id,
            'coupon_code' => $couponCode,
            'amount' => $amount,
            'customer_phone' => $booking->phone,
            'customer_email' => $booking->email ?? 'N/A',
        ]);

        return $coupon;
    }

    /**
     * Tạo mã coupon duy nhất
     */
    private function generateCouponCode(Booking $booking): string
    {
        do {
            // Format: COUPON-{BOOKING_CODE}-{RANDOM}
            $bookingCode = substr($booking->booking_code ?? $booking->id, -6);
            $random = strtoupper(Str::random(4));
            $couponCode = "COUPON-{$bookingCode}-{$random}";
        } while (Coupon::where('coupon_code', $couponCode)->exists());

        return $couponCode;
    }

    /**
     * Đánh dấu voucher đang sử dụng là đã xài khi service booking Done
     * Ưu tiên đánh dấu voucher phù hợp với service đã hoàn thành
     */
    private function markVouchersAsUsed(Booking $booking, ServiceBooking $completedService = null): void
    {
        try {
            // Lấy thông tin service đã hoàn thành
            $completedServiceType = null;
            $completedServiceGroupId = null;

            if ($completedService && $completedService->service) {
                $completedServiceType = $completedService->service->service_type;
                $completedServiceGroupId = $completedService->service->service_group_id;
            }

            // Đánh dấu BookingVoucher đã sử dụng với ưu tiên
            $this->markBookingVouchersWithPriority($booking, $completedServiceType, $completedServiceGroupId);

            // Đánh dấu UserVoucher đã sử dụng với ưu tiên
            $this->markUserVouchersWithPriority($booking, $completedServiceType, $completedServiceGroupId);
        } catch (\Exception $e) {
            Log::error('Failed to mark vouchers as used', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Đánh dấu BookingVoucher với ưu tiên dựa trên service đã hoàn thành
     */
    private function markBookingVouchersWithPriority(Booking $booking, ?string $serviceType, ?string $serviceGroupId): void
    {
        // Tìm BookingVoucher được apply cho booking này
        $appliedBookingVouchers = \App\Models\BookingVoucher::where('apply_to_booking_id', $booking->id)
            ->whereNotNull('applied_at')
            ->whereNull('used_at')
            ->with('voucher')
            ->get();

        // Tìm BookingVoucher được tạo từ booking này
        $createdBookingVouchers = \App\Models\BookingVoucher::where('booking_id', $booking->id)
            ->whereNotNull('applied_at')
            ->whereNull('used_at')
            ->with('voucher')
            ->get();

        // Merge cả 2 loại
        $allBookingVouchers = $appliedBookingVouchers->merge($createdBookingVouchers);

        // Phân loại và sắp xếp voucher theo độ ưu tiên
        $priorityVouchers = [];
        $normalVouchers = [];

        foreach ($allBookingVouchers as $bookingVoucher) {
            $voucher = $bookingVoucher->voucher;
            if (!$voucher) continue;

            $isPriority = $this->isVoucherPriorityForService($voucher, $serviceType, $serviceGroupId);

            if ($isPriority) {
                $priorityVouchers[] = $bookingVoucher;
            } else {
                $normalVouchers[] = $bookingVoucher;
            }
        }

        // Sắp xếp voucher ưu tiên theo giá trị (cao nhất trước)
        usort($priorityVouchers, function ($a, $b) {
            return $b->voucher->value <=> $a->voucher->value;
        });

        // Sắp xếp voucher thường theo giá trị (cao nhất trước)
        usort($normalVouchers, function ($a, $b) {
            return $b->voucher->value <=> $a->voucher->value;
        });

        // Đánh dấu voucher ưu tiên trước (theo thứ tự giá trị)
        foreach ($priorityVouchers as $bookingVoucher) {
            $bookingVoucher->markAsUsed();
        }

        // Đánh dấu voucher thường sau (theo thứ tự giá trị)
        foreach ($normalVouchers as $bookingVoucher) {
            $bookingVoucher->markAsUsed();
        }

        Log::info('BookingVouchers marked with priority', [
            'booking_id' => $booking->id,
            'service_type' => $serviceType,
            'service_group_id' => $serviceGroupId,
            'priority_vouchers_count' => count($priorityVouchers),
            'normal_vouchers_count' => count($normalVouchers),
            'total_vouchers_count' => $allBookingVouchers->count(),
        ]);
    }

    /**
     * Đánh dấu UserVoucher với ưu tiên dựa trên service đã hoàn thành
     */
    private function markUserVouchersWithPriority(Booking $booking, ?string $serviceType, ?string $serviceGroupId): void
    {
        $userVouchers = \App\Models\UserVoucher::where('booking_id', $booking->id)
            ->where('status', 'applied')
            ->with('voucher')
            ->get();

        // Phân loại và sắp xếp voucher theo độ ưu tiên
        $priorityVouchers = [];
        $normalVouchers = [];

        foreach ($userVouchers as $userVoucher) {
            $voucher = $userVoucher->voucher;
            if (!$voucher) continue;

            $isPriority = $this->isVoucherPriorityForService($voucher, $serviceType, $serviceGroupId);

            if ($isPriority) {
                $priorityVouchers[] = $userVoucher;
            } else {
                $normalVouchers[] = $userVoucher;
            }
        }

        // Sắp xếp voucher ưu tiên theo giá trị (cao nhất trước)
        usort($priorityVouchers, function ($a, $b) {
            return $b->voucher->value <=> $a->voucher->value;
        });

        // Sắp xếp voucher thường theo giá trị (cao nhất trước)
        usort($normalVouchers, function ($a, $b) {
            return $b->voucher->value <=> $a->voucher->value;
        });

        // Đánh dấu voucher ưu tiên trước (theo thứ tự giá trị)
        foreach ($priorityVouchers as $userVoucher) {
            $userVoucher->markAsUsed($booking->id);
        }

        // Đánh dấu voucher thường sau (theo thứ tự giá trị)
        foreach ($normalVouchers as $userVoucher) {
            $userVoucher->markAsUsed($booking->id);
        }

        Log::info('UserVouchers marked with priority', [
            'booking_id' => $booking->id,
            'service_type' => $serviceType,
            'service_group_id' => $serviceGroupId,
            'priority_vouchers_count' => count($priorityVouchers),
            'normal_vouchers_count' => count($normalVouchers),
            'total_vouchers_count' => $userVouchers->count(),
        ]);
    }

    /**
     * Kiểm tra voucher có ưu tiên cho service đã hoàn thành không
     */
    private function isVoucherPriorityForService(\App\Models\Voucher $voucher, ?string $serviceType, ?string $serviceGroupId): bool
    {
        // Ưu tiên 1: Voucher có voucher_apply_rule phù hợp với service_type
        if ($serviceType) {
            $requiredType = $voucher->voucher_apply_rule === 'T' ? 'touch-up' : 'treatment';
            if ($serviceType === $requiredType) {
                return true;
            }
        }

        // Ưu tiên 2: Voucher có conditions phù hợp với service_group
        if ($serviceGroupId && $voucher->conditions) {
            $conditions = $voucher->conditions;

            // Kiểm tra allow conditions
            if (!empty($conditions['allow']['service_group_ids'])) {
                $allowedGroups = $conditions['allow']['service_group_ids'];
                if (in_array($serviceGroupId, $allowedGroups)) {
                    return true;
                }
            }
        }

        // Ưu tiên 3: Voucher có giá trị cao hơn (ưu tiên voucher có giá trị lớn)
        // Điều này sẽ được xử lý trong logic sắp xếp

        return false;
    }

    /**
     * Lấy lịch sử trạng thái booking với booking_code
     */
    public function getBookingStatusHistory($bookingId)
    {
        try {
            $booking = Booking::findOrFail($bookingId);

            $history = BookingStatusHistory::where('booking_id', $bookingId)
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'booking_id' => $bookingId,
                'booking_code' => $booking->booking_code,
                'status_history' => $history,
                'total_records' => $history->count(),
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to get booking status history',
                'error' => $e->getMessage(),
            ], 500);
        }
    }


    /**
     * Lấy tóm tắt các thay đổi
     */
    private function getChangesSummary(array $oldData, array $newData): array
    {
        $changes = [];
        
        foreach ($newData as $field => $newValue) {
            if (isset($oldData[$field]) && $oldData[$field] != $newValue) {
                $changes[$field] = [
                    'old' => $oldData[$field],
                    'new' => $newValue
                ];
            }
        }
        
        return $changes;
    }

    /**
     * Cập nhật appointment_time của booking dựa trên from_time sớm nhất
     */
    private function updateBookingAppointmentTime(Booking $booking): void
    {
        $earliestTime = $booking->serviceBookings()
            ->whereNotIn('status_request', ['Rejected', 'Cancelled'])
            ->whereNotNull('from_time')
            ->min('from_time');
        
        if ($earliestTime) {
            $booking->update(['appointment_time' => $earliestTime]);
        }
    }

    /**
     * Tính lại tổng tiền booking dựa trên các ServiceBooking
     * chưa bị hủy (Rejected/Cancelled).
     */
    protected function recalculateBookingTotals(Booking $booking): void
    {
        // Tải lại toàn bộ serviceBookings
        $booking->load('serviceBookings');

        // Lấy tất cả service bookings theo thứ tự thời gian
        $allServiceBookings = $booking->serviceBookings()
            ->orderBy('from_time', 'asc')
            ->get();
        
        // Tách thành active và rejected services
        $active = $allServiceBookings->whereNotIn('status_request', ['Rejected', 'Cancelled']);
        $rejected = $allServiceBookings->whereIn('status_request', ['Rejected', 'Cancelled']);

        // 1) Tính total_bill mới = sum(price - discount_amount) của active SB
        $total = $active->sum(function ($sb) {
            $price    = (float) $sb->price;
            $discount = (float) ($sb->discount_amount ?? 0);
            return max(0, $price - $discount);
        });
        Log::info('Discount', ['discount_amount' => $active->sum(function ($sb) {
            $discount = (float) ($sb->discount_amount ?? 0);
            return $discount;
        })]);
        Log::info('Price', ['price' => $active->sum(function ($sb) {
            $price = (float) $sb->price;
            return $price;
        })]);
        Log::info('Price - Discount', ['price_discount' => $active->sum(function ($sb) {
            $price = (float) $sb->price;
            $discount = (float) ($sb->discount_amount ?? 0);
            return $price - $discount;
        })]);
        Log::info('Total bill', ['total' => $total]);

        // 2) Phân bổ lại deposit theo thứ tự thời gian
        $this->redistributeDeposits($allServiceBookings, $active, $rejected);

        // 3) Sử dụng BookingFinanceService để tính toán tài chính (bao gồm voucher)
        $this->financeService->updateBookingFinance($booking);
    }

    /**
     * Phân bổ lại deposit khi có service bị cancel
     * Logic: Deposit của service bị cancel sẽ được chuyển sang service tiếp theo theo thứ tự thời gian
     */
    protected function redistributeDeposits($allServiceBookings, $activeServices, $rejectedServices): void
    {
        // Nếu booking chỉ có 1 service booking → giữ nguyên, không chuyển, không set 0
        if ($allServiceBookings->count() <= 1) {
            \Log::info('Skip redistribution: only 1 service booking in this booking, keep deposits as-is');
            return;
        }

        // Tính tổng deposit của rejected/cancelled
        $totalRejectedDeposit = $rejectedServices->sum('deposit_amount');
        if ($totalRejectedDeposit <= 0 || $activeServices->count() === 0) {
            // Không còn gì để chuyển nhưng vẫn cần set rejected=0 nếu có >1 service (theo yêu cầu)
            foreach ($rejectedServices as $rejectedService) {
                $rejectedService->update([
                    'deposit_amount' => 0,
                    'deposit_ratio'  => 0,
                ]);
            }
            return;
        }

        // Phân bổ cho active theo thứ tự thời gian
        $activeServicesOrdered = $activeServices->sortBy('from_time')->values();
        $remainingDeposit = $totalRejectedDeposit;

        foreach ($activeServicesOrdered as $activeService) {
            if ($remainingDeposit <= 0) break;

            $currentDeposit  = (float) $activeService->deposit_amount;
            $servicePrice    = (float) $activeService->price;
            $serviceDiscount = (float) ($activeService->discount_amount ?? 0);
            $serviceSubtotal = max(0, $servicePrice - $serviceDiscount);

            // BỎ GIỚI HẠN: cho phép vượt subtotal, chuyển toàn bộ remainingDeposit vào service kế tiếp
            $requiredDeposit = $remainingDeposit;

            $newDeposit = $currentDeposit + $requiredDeposit;
            $activeService->update([
                'deposit_amount' => $newDeposit,
                'deposit_ratio'  => $serviceSubtotal > 0 ? $newDeposit / $serviceSubtotal : 0,
            ]);

            $remainingDeposit = 0;
        }

        // Cuối cùng: set deposit của rejected/cancelled = 0 (vì booking có >1 service)
        foreach ($rejectedServices as $rejectedService) {
            $rejectedService->update([
                'deposit_amount' => 0,
                'deposit_ratio'  => 0,
            ]);
        }
    }

    public function cancel($id)
    {
        try {
            $booking = Booking::findOrFail($id);
            $booking->update(['status' => 'Canceled']);

            return response()->json(['message' => 'Booking_canceled_success', 'status_code' => 200, 'data' => $booking]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Booking_canceled_error',
                'status_code' => 500,
                'error' => $e->getMessage()
            ], 500);
        }
    }
    public function getCustomerByPhone(Request $request, $phone)
    {
        $tenantId = $request->header('X-Tenant-ID');

        if (!$tenantId) {
            return response()->json(['message' => 'Missing X-Tenant-ID'], 400);
        }

        // $phone parameter thực chất là keyword để tìm kiếm
        $keyword = $phone;

        $customers = CustomerProfile::where('tenant_id', $tenantId)
            ->where(function($query) use ($keyword) {
                $query->where('phone_number', 'LIKE', '%' . $keyword . '%')
                      ->orWhere('first_name', 'LIKE', '%' . $keyword . '%')
                      ->orWhere('last_name', 'LIKE', '%' . $keyword . '%')
                      ->orWhere('email', 'LIKE', '%' . $keyword . '%')
                      ->orWhereRaw("CONCAT(last_name, ' ', first_name) LIKE ?", ['%' . $keyword . '%']);
            })
            ->get();

        if ($customers->isEmpty()) {
            return response()->json([
                'message' => 'No customers found',
                'customers' => []
            ], 200);
        }

        $customerList = $customers->map(function ($customer) {
            return [
                'id' => $customer->id,
                'first_name' => $customer->first_name,
                'last_name' => $customer->last_name,
                'email' => $customer->email,
                'phone_number' => $customer->phone_number,
            ];
        });

        return response()->json([
            'message' => 'Customers found',
            'customers' => $customerList
        ], 200);
    }

    public function downgradeApprovedToWaiting(Request $request)
    {
        try {
            // 1) Validate input
            $data = $request->validate([
                'service_booking_ids'   => 'required|array',
                'service_booking_ids.*' => ['required', 'uuid'],
            ]);

            // 2) Lấy các ServiceBooking đang ở trạng thái Approved
            $toUpdate = ServiceBooking::whereIn('id', $data['service_booking_ids'])
                ->where('status_request', 'Approved')
                ->get();

            // 3) Cập nhật về Waiting
            $updatedIds = [];
            foreach ($toUpdate as $sb) {
                $sb->update(['status_request' => 'Pending']);
                $updatedIds[] = $sb->id;
            }

            // 4) Trả về danh sách đã cập nhật
            return response()->json([
                'message'     => 'Chuyển Approved → Waiting thành công',
                'updated_ids' => $updatedIds,
            ], 200);
        } catch (ValidationException $e) {
            // Lỗi validate
            return response()->json([
                'message' => 'Validation error',
                'errors'  => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            // Lỗi server, log để debug
            Log::error('downgradeApprovedToWaiting failed', [
                'error' => $e->getMessage(),
            ]);
            return response()->json([
                'message' => 'Đã có lỗi khi hạ trạng thái',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    public function importBulk(Request $request)
    {
        $all     = $request->input('bookings', []);
        $chunks  = array_chunk($all, 100);
        $summary = [];

        foreach ($chunks as $chunkIndex => $chunk) {
            DB::beginTransaction();
            try {
                $createdCount = 0;

                foreach ($chunk as $item) {
                    // 1) Tạo booking với placeholder total_bill, balance
                    $booking = Booking::create([
                        'id'                     => Str::uuid(),
                        'first_name'             => $item['first_name'],
                        'last_name'              => $item['last_name'],
                        'email'                  => $item['email'] ?? null,
                        'phone'                  => $item['phone'],
                        'appointment_time'       => $item['appointment_time'] ?? null,
                        'status'                 => 'Waiting',
                        'payment_status'         => $item['payment_status'],
                        'payment_method'         => $item['payment_method'],
                        'location_id'            => $item['location_id'],
                        'discount'               => collect($item['therapists'])->sum('discount_amount'),
                        'deposit_amount'         => 0, // sẽ cập nhật sau
                        'balance'                => 0, // sẽ cập nhật sau
                        'total_bill'             => 0, // sẽ cập nhật sau
                        'tenant_id'              => Tenant::current()->id ?? null,
                        'booking_code'           => null, // sẽ generate sau
                        'booking_note'           => $item['booking_note'],
                        'created_by_employee_id'           => $item['created_by_employee_id'],
                    ]);

                    // 1.1) Import/update CustomerProfile
                    CustomerProfile::updateOrCreate(
                        [
                            'email'     => $booking->email,
                            'tenant_id' => $booking->tenant_id,
                        ],
                        [
                            'first_name'   => $booking->first_name,
                            'last_name'    => $booking->last_name,
                            'phone_number' => $booking->phone,
                            'location_id'  => $booking->location_id,
                            'total_spent'  => DB::raw('COALESCE(total_spent,0)') // cập nhật sau khi biết total_bill
                        ]
                    );

                    // 2) Tính tổng sau khi trừ discount_amount mỗi service
                    $services       = collect($item['therapists']);
                    $totalService   = $services->sum(function ($t) {
                        $p = (float)$t['price'];
                        return $p - (float)($t['discount_amount'] ?? 0);
                    });

                    // 3) Lấy deposit và clamp
                    $deposit = (float) ($item['custom_deposit'] ?? $item['deposit_amount'] ?? 0);
                    $deposit = min($deposit, $totalService);

                    // 4) Tính balance
                    $balance = max(0, $totalService - $deposit);

                    // 5) Cập nhật booking total_bill, balance, deposit_amount, booking_code
                    $booking->update([
                        'total_bill'     => $totalService,
                        'balance'        => $balance,
                        'deposit_amount' => $deposit,
                        'booking_code'   => $this->generateBookingCode(),
                    ]);

                    // 6) Tạo ServiceBooking, phân bổ discount_amount & deposit_amount
                    $allocatedDeposit = 0;
                    $depositRatio     = $totalService > 0 ? $deposit / $totalService : 0;
                    $countServices    = $services->count();

                    foreach ($services->values() as $index => $t) {
                        $price            = (float)$t['price'];
                        $serviceDiscount  = (float)($t['discount_amount'] ?? 0);
                        $subtotalAfterDisc = max(0, $price - $serviceDiscount);

                        $serviceDeposit   = round($subtotalAfterDisc * $depositRatio, 2);
                        // bù phần còn thiếu ở service cuối cùng
                        if ($index === $countServices - 1) {
                            $serviceDeposit = $deposit - $allocatedDeposit;
                        }
                        $allocatedDeposit += $serviceDeposit;

                        ServiceBooking::create([
                            'id'                      => Str::uuid(),
                            'booking_id'              => $booking->id,
                            'therapist_id'            => $t['therapist_id'],
                            'service_id'              => $t['service_id'],
                            'price'                   => $price,
                            'from_time'               => $t['from_time'] ?? null,
                            'to_time'                 => $t['to_time'] ?? null,
                            'status'                  => 'Waiting',
                            'status_request'          => $t['status_request'],
                            'color'                   => $this->generateRandomBrightColor($index, $countServices),
                            'service_booking_code'    => $this->generateServiceBookingCode("{$booking->first_name} {$booking->last_name}"),
                            'discount_amount'         => $serviceDiscount,
                            'subtotal_after_discount' => $subtotalAfterDisc,
                            'deposit_amount'          => $serviceDeposit,
                            'deposit_ratio'           => $depositRatio,
                        ]);
                    }

                    // 7) Cập nhật lại total_spent của CustomerProfile
                    CustomerProfile::where('email', $booking->email)
                        ->where('tenant_id', $booking->tenant_id)
                        ->update([
                            'total_spent' => DB::raw("COALESCE(total_spent,0) + {$totalService}")
                        ]);

                    $createdCount++;
                }

                DB::commit();
                $summary[] = [
                    'chunk'   => $chunkIndex,
                    'status'  => 'success',
                    'created' => $createdCount,
                ];
            } catch (Exception $e) {
                DB::rollBack();
                Log::error("ImportBulk chunk {$chunkIndex} failed", ['error' => $e->getMessage()]);
                $summary[] = [
                    'chunk'  => $chunkIndex,
                    'status' => 'failed',
                    'error'  => $e->getMessage(),
                ];
            }
        }

        return response()->json([
            'message' => 'Import completed',
            'summary' => $summary,
        ], 200);
    }
    public function checkout(Request $request, $bookingId)
    {
        DB::beginTransaction();
        try {
            // 1) Lấy booking cùng tất cả serviceBookings
            $booking = Booking::with('serviceBookings')->findOrFail($bookingId);

            // ✅ Sử dụng BookingFinanceService để xử lý full payment
            $this->financeService->processFullPayment($booking);

            // 3) Đánh dấu các ServiceBooking
            foreach ($booking->serviceBookings as $sb) {
                if ($sb->status_request !== 'Rejected') {
                    $old = $sb->status_request;
                    $sb->update([
                        'status_request' => 'Done',
                    ]);

                    // 4) Lưu lịch sử thay đổi
                    BookingStatusHistory::createWithNote([
                        'booking_id'          => $booking->id,
                        'booking_code'        => $booking->booking_code,
                        'service_booking_id'  => $sb->id,
                        'previous_status'     => $old,
                        'new_status'          => 'Done',
                        'created_by_admin_id' => $request->header('X-User-Id'),
                    ], [], ['status_request' => 'Done'], $request->updated_by ?: $this->resolveUserNameFromToken($request));
                }
            }

            // 5) Cập nhật checked_out_at
            $booking->update(['checked_out_at' => now()]);

            // 6) Check and create voucher if eligible
            $voucher = null;
            // if ($this->eVoucherService->isEligibleForEVoucher($booking)) {
            //     $voucher = $this->eVoucherService->createVoucher($booking);
            // }

            // // 7) Tạo 2 loại e-voucher tự động
            // $autoVouchers = $this->eVoucherService->createAutoVouchers($booking);

            DB::commit();

            return response()->json([
                'success' => true,
                'booking' => $booking->fresh()->load('serviceBookings'),
                // 'voucher' => $voucher ? [
                //     'code' => $voucher->voucher_code,
                //     'value' => $voucher->value,
                //     'expired_at' => $voucher->end_date->format('Y-m-d H:i:s'),
                // ] : null,
                // 'auto_vouchers' => collect($autoVouchers)->map(function ($voucher) {
                //     return [
                //         'code' => $voucher->voucher_code,
                //         'type' => $voucher->voucher_apply_rule === 'T' ? 'Touch-up' : 'Treatment',
                //         'value' => $voucher->value,
                //         'expired_at' => $voucher->end_date->format('Y-m-d H:i:s'),
                //     ];
                // }),
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    public function addComment(Request $request, Booking $booking)
    {
        $data = $request->validate([
            'comment'      => 'required|string',
            'author_id'    => 'required|uuid',
        ]);

        // Tự động detect commenter_name từ author_id
        $commenterName = null;
        
        // Try to find in EmployeeProfile
        $employee = EmployeeProfile::find($data['author_id']);
        if ($employee) {
            $commenterName = "{$employee->first_name} {$employee->last_name}";
        }
        // Try to find in Admin
        elseif ($admin = Admin::find($data['author_id'])) {
            $commenterName = $admin->name;
        }
        // Fallback
        else {
            $commenterName = 'Unknown User';
        }

        $comment = BookingComment::create([
            'booking_id'     => $booking->id,
            'author_id'      => $data['author_id'],
            'commenter_name' => $commenterName,
            'comment'        => $data['comment'],
        ]);

        return response()->json([
            'message' => 'Comment added',
            'data'    => $comment
        ], 201);
    }

    /**
     * Update multiple service bookings and customer contact fields from the quick edit panel.
     * Payload example:
     * {
     *   "customer": {"first_name":"Violet","last_name":"Ryder","phone":"+61 123456789","email":"violet_customer@gmail.com"},
     *   "services": [
     *     {"service_booking_id":"uuid","price":150,"status_request":"Pending","from_time":"2025-09-17 10:30:00","to_time":"2025-09-17 11:30:00","discount_amount":0,"deposit_amount":25},
     *     {"service_booking_id":"uuid2","status_request":"Approved"}
     *   ]
     * }
     */
    public function quickPanelUpdate(Request $request, Booking $booking)
    {
        DB::beginTransaction();
        try {
            $oldBookingTotal = (float) ($booking->total_bill ?? 0);
            $oldBookingDeposit = (float) ($booking->deposit_amount ?? 0);
            $oldBookingBalance = (float) ($booking->balance ?? 0);
            $validated = $request->validate([
                'customer' => 'sometimes|array',
                'customer.first_name' => 'sometimes|string|max:255',
                'customer.last_name'  => 'sometimes|nullable|string|max:255',
                'customer.phone'      => 'sometimes|string|max:20',
                'customer.email'      => 'sometimes|nullable|max:255',
                'customer.booking_note' => 'sometimes|nullable|max:5000',

                
                'services' => 'sometimes|array',
                'services.*.service_booking_id' => 'required|uuid|exists:service_bookings,id',
                'services.*.service_id'         => 'sometimes|uuid|exists:services,id',
                'services.*.price'              => 'sometimes|numeric|min:0',
                'services.*.from_time'          => 'sometimes|nullable|date',
                'services.*.to_time'            => 'sometimes|nullable|date|after:services.*.from_time',
                'services.*.status_request'     => 'sometimes|in:Pending,Approved,Rejected,Cancelled,AnyTherapist,InService,Completed,WaitingPayment,Undentified,Expired,PartialPaid,Done',
                'services.*.cancel_reason'      => 'nullable|string',
                'services.*.discount_amount'    => 'sometimes|nullable|numeric|min:0',
                'services.*.deposit_amount'     => 'sometimes|nullable|numeric|min:0',
            ]);

            // Update customer contact fields if provided
            if (!empty($validated['customer'])) {
                $booking->update(array_filter([
                    'first_name' => $validated['customer']['first_name'] ?? null,
                    'last_name'  => $validated['customer']['last_name']  ?? null,
                    'phone'      => $validated['customer']['phone']      ?? null,
                    'email'      => $validated['customer']['email']      ?? null,
                    'booking_note' => $validated['customer']['booking_note'] ?? null,
                ], fn($v) => !is_null($v)));
            }

            // Update service bookings in bulk
            if (!empty($validated['services'])) {
                $booking->load('serviceBookings');
                foreach ($validated['services'] as $svc) {
                    /** @var ServiceBooking $sb */
                    $sb = ServiceBooking::where('booking_id', $booking->id)
                        ->where('id', $svc['service_booking_id'])
                        ->firstOrFail();

                    $updateArr = array_filter([
                        'price'          => $svc['price']          ?? null,
                        'from_time'      => $svc['from_time']      ?? null,
                        'to_time'        => $svc['to_time']        ?? null,
                        'status_request' => $svc['status_request'] ?? null,
                        'cancel_reason'  => $svc['cancel_reason']  ?? null,
                    ], fn($v) => !is_null($v));

                    // Handle service change
                    $serviceChanged = false;
                    if (array_key_exists('service_id', $svc)) {
                        $serviceChanged = ($sb->service_id !== $svc['service_id']);
                        $updateArr['service_id'] = $svc['service_id'];

                        // If client did not send price, use new service default price
                        if (!array_key_exists('price', $svc)) {
                            $newService = \App\Models\Service::findOrFail($svc['service_id']);
                            if ($newService && isset($newService->price)) {
                                $updateArr['price'] = (float) $newService->price;
                            }
                            // Update color if defined on service
                            if ($newService && isset($newService->color)) {
                                $updateArr['color'] = $newService->color;
                            }
                            // If we have from_time and service has duration, set to_time
                            if (!empty($svc['from_time']) && !empty($newService->duration)) {
                                $updateArr['to_time'] = \Carbon\Carbon::parse($svc['from_time'])
                                    ->addMinutes((int) $newService->duration);
                            }
                        }
                    }

                    if (array_key_exists('discount_amount', $svc)) {
                        if ($svc['discount_amount'] !== null && $svc['discount_amount'] !== '') {
                            $updateArr['discount_amount'] = (float) $svc['discount_amount'];
                            $updateArr['subtotal_after_discount'] = max(0, ($updateArr['price'] ?? $sb->price) - (float)$svc['discount_amount']);
                        }
                    }
                    if (array_key_exists('deposit_amount', $svc)) {
                        if ($svc['deposit_amount'] !== null && $svc['deposit_amount'] !== '') {
                            $updateArr['deposit_amount'] = (float) $svc['deposit_amount'];
                            // deposit_ratio recalculated later
                        }
                    }

                    $prevStatus = $sb->status_request;
                    // Capture old data snapshot for history, so we can log old vs new service
                    $oldDataForHistory = $sb->only([
                        'service_id',
                        'price',
                        'discount_amount',
                        'deposit_amount',
                        'from_time',
                        'to_time',
                        'status_request',
                        'therapist_id'
                    ]);
                    $sb->update($updateArr);
                    $lastUpdatedSb = $sb;

                    // Tạo text mô tả chi tiết cho action
                    $userName = $this->resolveUserNameFromToken($request);
                    $feText = $request->updated_by ?? '';
                    $hasDetailedText = str_contains($feText, 'service') || str_contains($feText, 'therapist') || str_contains($feText, 'confirmed') || str_contains($feText, 'pending');
                    $actionText = $hasDetailedText ? $feText : $this->generateActionText($userName, $oldDataForHistory, $updateArr);
                    
                    // history
                    BookingStatusHistory::createWithNote([
                        'booking_id'         => $booking->id,
                        'booking_code'       => $booking->booking_code,
                        'service_booking_id' => $sb->id,
                        'previous_status'    => $prevStatus,
                        'new_status'         => $updateArr['status_request'],
                    ], $oldDataForHistory, $updateArr, $actionText);

                    // If service changed, handle voucher compatibility after commit
                    if ($serviceChanged) {
                        $serviceChanges[] = $sb->id;
                    }
                }
            }

            // Recalculate totals and finance after bulk updates
            $booking->refresh();
            $booking->load('serviceBookings');

            // recompute totals like in update()
            $allServiceBookings = $booking->serviceBookings()->orderBy('from_time', 'asc')->get();
            $activeSB = $allServiceBookings->where('status_request', '!=', 'Rejected');
            $rejectedSB = $allServiceBookings->where('status_request', 'Rejected');

            // total after discounts
            $total_bill = $activeSB->sum(function ($sb) {
                $price = (float) $sb->price;
                $discount = (float) ($sb->discount_amount ?? 0);
                return max(0, $price - $discount);
            });

            // redistribute deposits based on current order (service-level)
            $this->redistributeDeposits($allServiceBookings, $activeSB, $rejectedSB);

            $netTotal = max(0, $total_bill - (float)($booking->voucher_price ?? 0));
            // Sum active service deposits
            $totalServiceDeposit = (float) $activeSB->sum('deposit_amount');
            
            // FIXED: Calculate overpayment correctly for cancelled bookings
            // If all services are cancelled (netTotal = 0), overpayment = total paid - original total bill
            // Otherwise, overpayment = deposits exceeding net total
            $overpayment = 0;
            if ($netTotal <= 0) {
                // All services cancelled - coupon = total paid - original total bill
                // Total paid = deposit_amount + partial payments
                $partialPayments = $this->financeService->calculatePaidAmount($booking->id);
                $totalPaid = (float) $booking->deposit_amount + $partialPayments;
                
                // Calculate original total bill from all services (including cancelled ones)
                $allServices = $booking->serviceBookings;
                $originalTotalBill = $allServices->sum(function($sb) {
                    $price = (float) $sb->price;
                    $discount = (float) ($sb->discount_amount ?? 0);
                    return max(0, $price - $discount);
                });
                $overpayment = max(0, $totalPaid - $originalTotalBill);
            } else {
                // Some services active - overpayment = deposits exceeding net total
                $overpayment = max(0, $totalServiceDeposit - $netTotal);
            }
            
            // Keep deposit as-is (not capped); balance cannot be negative
            $bookingDeposit = $totalServiceDeposit;
            $balance = max(0, $netTotal - $totalServiceDeposit);

            $booking->update([
                'total_bill'     => $netTotal,
                'deposit_amount' => $bookingDeposit,
                'balance'        => $balance,
            ]);

            $this->financeService->updateBookingFinance($booking);

            // Handle overpayment via coupon upsert/remove
            $overpaymentCoupon = $this->upsertOverpaymentCoupon($booking, $overpayment);

            // Update appointment_time = earliest active service
            $activeSB = $booking->serviceBookings->where('status_request', '!=', 'Rejected');
            if ($activeSB->isNotEmpty()) {
                $booking->update(['appointment_time' => $activeSB->min('from_time')]);
            }

            // Ghi lịch sử thay đổi tài chính booking cho quick panel
            // Không tạo log Finance để tránh log dư thừa

            DB::commit();

            // Post-commit handling for service changes (voucher compatibility)
            if (!empty($serviceChanges ?? [])) {
                $booking->refresh();
                foreach ($serviceChanges as $sbId) {
                    $sb = ServiceBooking::find($sbId);
                    if ($sb) {
                        try {
                            app(VoucherCompatibilityService::class)->handle($booking, $sb);
                        } catch (\Throwable $e) {
                            \Log::warning('Voucher compatibility handler failed in quickPanelUpdate', [
                                'booking_id' => $booking->id,
                                'service_booking_id' => $sbId,
                                'error' => $e->getMessage(),
                            ]);
                        }
                    }
                }
            }
            $response = [
                'message' => 'Quick panel update successful',
                'booking' => $booking->fresh()->load('serviceBookings'),
            ];

            if ($overpaymentCoupon !== null) {
                if ($overpaymentCoupon === false) {
                    $response['overpayment_coupon_removed'] = true;
                } else {
                    $response['overpayment_coupon'] = [
                        'coupon_code'    => $overpaymentCoupon->coupon_code,
                        'amount'         => (float) $overpaymentCoupon->amount,
                        'status'         => $overpaymentCoupon->status,
                        'reason'         => $overpaymentCoupon->reason,
                        'expired_at'     => optional($overpaymentCoupon->expired_at)->format('Y-m-d H:i:s'),
                    ];
                }
            }

            if (!empty($removedVouchersSummary)) {
                $response['removed_vouchers'] = $removedVouchersSummary;
                $response['warning'] = 'Một số voucher đã bị hủy do không tương thích với dịch vụ mới';
            }

            // DISABLED: Create coupon if total decreased để tránh duplicate với overpayment logic
            // $createdCoupon = null;
            // $deltaTotal = $netTotal - $oldBookingTotal;
            // if ($deltaTotal < 0 && isset($lastUpdatedSb)) {
            //     $createdCoupon = $this->createCouponForNegativeBalance($booking, abs($deltaTotal), $lastUpdatedSb);
            // }

            // if ($createdCoupon) {
            //     $response['coupon'] = [
            //         'coupon_code'    => $createdCoupon->coupon_code,
            //         'amount'         => $createdCoupon->amount,
            //         'customer_phone' => $createdCoupon->customer_phone,
            //         'customer_email' => $createdCoupon->customer_email,
            //         'customer_name'  => $createdCoupon->customer_name,
            //         'expired_at'     => $createdCoupon->expired_at->format('Y-m-d H:i:s'),
            //         'reason'         => $createdCoupon->reason,
            //     ];
            // }

            return response()->json($response, 200);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Quick panel update failed',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Create/update/cancel an overpayment coupon for this booking based on overpayment amount.
     * - If $overpayment > 0: upsert a coupon (status active) with reason and amount
     * - If $overpayment == 0: remove existing overpayment coupon if any (set status cancelled)
     * Returns: Coupon|false|null  (false means removed, null means no action)
     */
    private function upsertOverpaymentCoupon(Booking $booking, float $overpayment)
    {
        try {
            // Identify coupon by prefix and booking
            $prefix = 'OVERPAY-';
            $existing = Coupon::where('booking_id', $booking->id)
                ->where('coupon_code', 'like', $prefix . '%')
                ->orderBy('created_at', 'desc')
                ->first();

            if ($overpayment <= 0) {
                if ($existing) {
                    $existing->delete();
                    return false; // indicate removed
                }
                return null; // nothing to do
            }

            // Upsert: if exists -> update amount and reason and set active; else create new
            if ($existing) {
                $existing->update([
                    'amount' => $overpayment,
                    'reason' => 'Overpayment credit generated from service deposits exceeding net total',
                    'status' => 'active',
                    'expired_at' => now()->addMonths(6),
                ]);
                return $existing;
            }

            $code = $prefix . substr($booking->booking_code ?? $booking->id, -6) . '-' . strtoupper(Str::random(4));
            $coupon = Coupon::create([
                'id' => Str::uuid(),
                'coupon_code' => $code,
                'booking_id' => $booking->id,
                'customer_phone' => $booking->phone,
                'customer_email' => $booking->email,
                'customer_name' => $booking->first_name . ' ' . $booking->last_name,
                'amount' => $overpayment,
                'reason' => 'Overpayment credit generated from service deposits exceeding net total',
                'status' => 'active',
                'expired_at' => now()->addMonths(6),
                'tenant_id' => $booking->tenant_id,
            ]);
            return $coupon;
        } catch (\Throwable $e) {
            \Log::warning('upsertOverpaymentCoupon failed', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
            return null;
        }
    }
    /**
     * API lưu lịch sử thanh toán từng phần (partial payment) cho booking
     */
    public function partialPayment(Request $request, $bookingId)
    {
        $validated = $request->validate([
        'amount'         => 'required|numeric|min:0.01',
        'payment_method' => 'required|string|max:50',
        'payment_name'   => 'nullable|string|max:255',
        'transaction_id' => 'nullable|string|max:255',
        'images'         => 'nullable|array',
        'images.*'       => 'string',
        ]);

        $booking = Booking::findOrFail($bookingId);

        // ✅ Sử dụng BookingFinanceService để xử lý partial payment
        $payment = $this->financeService->processPartialPayment($booking, $validated);

        return response()->json([
            'message' => 'Partial payment saved and balance updated',
            'data'    => $payment,
            'updated_balance' => $booking->fresh()->balance,
            'total_paid' => $booking->fresh()->deposit_amount,
        ], 201);
    }

    // ✅ Sử dụng BookingFinanceService thay vì các hàm private

    /**
     * API lấy thông tin tài chính chi tiết của booking
     */
    public function getFinanceInfo($bookingId)
    {
        try {
            $booking = Booking::findOrFail($bookingId);
            $financeInfo = $this->financeService->getBookingFinanceInfo($booking);
            
            return response()->json([
                'success' => true,
                'data' => $financeInfo,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * API test logic tài chính mới
     */
    public function testFinanceLogic($bookingId)
    {
        try {
            $booking = Booking::findOrFail($bookingId);
            
            // Lấy thông tin trước khi update
            $beforeUpdate = [
                'total_bill' => $booking->total_bill,
                'deposit_amount' => $booking->deposit_amount,
                'balance' => $booking->balance,
                'paid_amount' => $this->financeService->calculatePaidAmount($booking->id),
            ];
            
            // Cập nhật tài chính
            $this->financeService->updateBookingFinance($booking);
            
            // Lấy thông tin sau khi update
            $booking->refresh();
            $afterUpdate = [
                'total_bill' => $booking->total_bill,
                'deposit_amount' => $booking->deposit_amount,
                'balance' => $booking->balance,
                'paid_amount' => $this->financeService->calculatePaidAmount($booking->id),
            ];
            
            return response()->json([
                'success' => true,
                'before_update' => $beforeUpdate,
                'after_update' => $afterUpdate,
                'payment_history' => PaymentHistoryServiceBooking::where('booking_id', $booking->id)->get(),
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * API debug payment history
     */
    public function debugPaymentHistory($bookingId)
    {
        try {
            $booking = Booking::findOrFail($bookingId);
            
            $paymentHistory = PaymentHistoryServiceBooking::where('booking_id', $booking->id)->get();
            $paidAmount = $this->financeService->calculatePaidAmount($booking->id);
            $balance = $this->financeService->calculateBalance($booking->id, $booking->total_bill);
            
            return response()->json([
                'success' => true,
                'booking_id' => $booking->id,
                'total_bill' => $booking->total_bill,
                'deposit_amount' => $booking->deposit_amount,
                'balance' => $booking->balance,
                'payment_history_count' => $paymentHistory->count(),
                'payment_history' => $paymentHistory,
                'calculated_paid_amount' => $paidAmount,
                'calculated_balance' => $balance,
                'expected_balance' => $booking->total_bill - $paidAmount,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get payment history for a booking
     */
    public function getPaymentHistory($bookingId)
    {
        try {
            $booking = Booking::findOrFail($bookingId);
            
            $paymentHistory = PaymentHistoryServiceBooking::where('booking_id', $booking->id)
                ->orderBy('created_at', 'asc')
                ->get([
                    'id',
                    'transaction_id',
                    'method',
                    'payment_name',
                    'amount',
                    'images',
                    'created_at'
                ]);
            
            return response()->json([
                'success' => true,
                'data' => $paymentHistory,
                'booking_id' => $booking->id,
                'total_bill' => $booking->total_bill,
                'balance' => $booking->balance,
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
                'message' => 'Failed to fetch payment history'
            ], 500);
        }
    }

    /**
     * Cập nhật deposit theo từng service
     */
    public function updateServiceDeposits(Request $request, $bookingId)
    {
        try {
            DB::beginTransaction();

            // Validate request
            $validated = $request->validate([
                'service_deposits' => 'required|array',
                'service_deposits.*.service_booking_id' => 'required|uuid|exists:service_bookings,id',
                'service_deposits.*.deposit_amount' => 'required|numeric|min:0',
            ]);

            $booking = Booking::findOrFail($bookingId);
            $booking->load('serviceBookings');

            $totalDeposit = 0;
            $updatedServices = [];

            // Cập nhật deposit cho từng service
            foreach ($validated['service_deposits'] as $item) {
                $serviceBooking = ServiceBooking::find($item['service_booking_id']);
                
                // Kiểm tra service booking thuộc về booking này
                if ($serviceBooking->booking_id !== $bookingId) {
                    throw new Exception('Service booking không thuộc về booking này');
                }

                $oldDeposit = $serviceBooking->deposit_amount;
                $newDeposit = (float) $item['deposit_amount'];

                // Cập nhật deposit cho service
                $serviceBooking->update([
                    'deposit_amount' => $newDeposit,
                    'deposit_ratio' => $booking->total_bill > 0 ? $newDeposit / $booking->total_bill : 0,
                ]);

                $totalDeposit += $newDeposit;
                $updatedServices[] = [
                    'service_booking_id' => $serviceBooking->id,
                    'service_name' => optional($serviceBooking->service)->name ?? 'Unknown',
                    'old_deposit' => $oldDeposit,
                    'new_deposit' => $newDeposit,
                ];
            }

            // Cập nhật tổng deposit và balance của booking (total_bill đã trừ voucher)
            $totalDeposit = min($totalDeposit, $booking->total_bill);
            $balance = max(0, $booking->total_bill - $totalDeposit);

            $booking->update([
                'deposit_amount' => $totalDeposit,
                'balance' => $balance,
            ]);

            // Lưu lịch sử thay đổi
            foreach ($updatedServices as $service) {
                BookingStatusHistory::createWithNote([
                    'booking_id' => $bookingId,
                    'booking_code' => $booking->booking_code,
                    'service_booking_id' => $service['service_booking_id'],
                    'previous_status' => 'Deposit Updated',
                    'new_status' => 'Deposit Updated',
                    'created_by_admin_id' => $request->header('X-User-Id'),
                ], [], ['deposit_amount' => $service['new_deposit']], $request->updated_by ?: $this->resolveUserNameFromToken($request));
            }

            DB::commit();

            return response()->json([
                'message' => 'Cập nhật deposit thành công',
                'booking' => $booking->fresh(['serviceBookings.service']),
                'updated_services' => $updatedServices,
            ], 200);
        } catch (Exception $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Lỗi cập nhật deposit',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy thông tin deposit của từng service trong booking
     */
    public function getServiceDeposits($bookingId)
    {
        try {
            $booking = Booking::with(['serviceBookings.service', 'serviceBookings.therapist'])->findOrFail($bookingId);

            $serviceDeposits = $booking->serviceBookings->map(function ($service) {
                return [
                    'service_booking_id' => $service->id,
                    'service_name' => optional($service->service)->name ?? 'Unknown',
                    'therapist_name' => optional($service->therapist)->first_name . ' ' . optional($service->therapist)->last_name ?? 'Unknown',
                    'price' => $service->price,
                    'discount_amount' => $service->discount_amount ?? 0,
                    'subtotal_after_discount' => $service->subtotal_after_discount ?? 0,
                    'deposit_amount' => $service->deposit_amount ?? 0,
                    'deposit_ratio' => $service->deposit_ratio ?? 0,
                    'status' => $service->status_request,
                ];
            });

            return response()->json([
                'booking_id' => $bookingId,
                'total_bill' => $booking->total_bill,
                'total_deposit' => $booking->deposit_amount,
                'balance' => $booking->balance,
                'service_deposits' => $serviceDeposits,
            ], 200);
        } catch (Exception $e) {
            return response()->json([
                'message' => 'Lỗi lấy thông tin deposit',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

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
            // Debug log để xác nhận method được gọi
            \Log::info('=== assignTherapist CALLED ===', [
                'id' => $id,
                'therapist_id' => $request->therapist_id ?? 'NULL',
                'from_time' => $request->from_time ?? 'NULL',
                'updated_by' => $request->updated_by ?? 'NULL',
                'x_user_id' => $request->header('X-User-Id') ?? 'NULL',
            ]);
            
            DB::beginTransaction();

            // 1) Validate request
            $validated = $request->validate([
                'therapist_id' => 'required|uuid',
                'from_time'   => 'required|date',
                'updated_by'  => 'nullable|string',
            ]);

            // 2) Lấy ServiceBooking với service và booking để lấy thông tin cần thiết
            $serviceBooking = ServiceBooking::with(['service', 'booking'])->findOrFail($id);
            
            if (!$serviceBooking->service) {
                return response()->json([
                    'success' => false,
                    'message' => 'Service không tồn tại hoặc đã bị xóa',
                ], 404);
            }

            $service = $serviceBooking->service;
            $booking = $serviceBooking->booking;
            
            if (!$booking) {
                return response()->json([
                    'success' => false,
                    'message' => 'Booking không tồn tại',
                ], 404);
            }

            // 3) Lưu trạng thái cũ để so sánh và log
            $prevStatus = $serviceBooking->status_request;
            $oldTherapistId = $serviceBooking->therapist_id;
            $oldFromTime = $serviceBooking->from_time;
            $oldToTime = $serviceBooking->to_time;
            
            // Lưu oldData để log vào BookingStatusHistory
            $oldData = [
                'therapist_id' => $oldTherapistId,
                'from_time' => $oldFromTime,
                'to_time' => $oldToTime,
                'status_request' => $prevStatus,
            ];

            // 4) Kiểm tra service có duration không
            if (empty($service->duration)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Service không có duration, không thể tính to_time tự động',
                ], 400);
            }

            // 5) Tính to_time từ from_time + duration
            $fromTime = Carbon::parse($validated['from_time']);
            $toTime = $fromTime->copy()->addMinutes((int) $service->duration);

            // 6) Chuẩn bị dữ liệu mới để update
            $newData = [
                'therapist_id' => $validated['therapist_id'],
                'from_time' => $fromTime->format('Y-m-d H:i:s'),
                'to_time' => $toTime->format('Y-m-d H:i:s'),
            ];

            // 7) Cập nhật ServiceBooking
            $serviceBooking->therapist_id = $validated['therapist_id'];
            $serviceBooking->from_time = $fromTime->format('Y-m-d H:i:s');
            $serviceBooking->to_time = $toTime->format('Y-m-d H:i:s');
            
            // Lưu updated_by nếu có field trong model
            if (isset($validated['updated_by'])) {
                if (in_array('updated_by', $serviceBooking->getFillable())) {
                    $serviceBooking->updated_by = $validated['updated_by'];
                }
            }

            $serviceBooking->save();

            // 8) Tạo action text và log vào BookingStatusHistory (theo luồng như updateServiceBooking)
            $userName = $this->resolveUserNameFromToken($request);
            
            // Nếu FE chỉ gửi tên user (như "demo") thì tự tạo text mô tả chi tiết
            // Nếu FE gửi text chi tiết (như "demo assigned therapist...") thì dùng text từ FE
            $feText = $request->updated_by ?? '';
            $hasDetailedText = str_contains($feText, 'service') || 
                              str_contains($feText, 'therapist') || 
                              str_contains($feText, 'assigned') || 
                              str_contains($feText, 'confirmed') || 
                              str_contains($feText, 'pending');
            
            // Debug để kiểm tra
            \Log::info('=== ASSIGN ACTION TEXT DEBUG ===', [
                'feText' => $feText,
                'hasDetailedText' => $hasDetailedText,
                'userName' => $userName,
                'willCallGenerateActionText' => !$hasDetailedText,
                'oldData' => $oldData,
                'newData' => $newData,
            ]);
            
            // Generate action text nếu FE không gửi text chi tiết
            $actionText = $hasDetailedText ? $feText : $this->generateActionText($userName, $oldData, $newData);
            
            // Debug để kiểm tra kết quả
            \Log::info('Assign action text final result', [
                'feText' => $feText,
                'hasDetailedText' => $hasDetailedText,
                'userName' => $userName,
                'actionText' => $actionText
            ]);
            
            // 9) Lưu log vào BookingStatusHistory
            BookingStatusHistory::createWithNote([
                'booking_id'          => $serviceBooking->booking_id,
                'booking_code'        => $booking->booking_code,
                'service_booking_id'  => $serviceBooking->id,
                'previous_status'     => $prevStatus,
                'new_status'          => $serviceBooking->status_request, // Giữ nguyên status hiện tại
                'booking_note'        => null,
                'created_by_admin_id' => $request->header('X-User-Id'),
            ], $oldData, $newData, $actionText);

            // 10) Cập nhật appointment_time nếu có thay đổi thời gian
            $this->updateBookingAppointmentTime($booking);

            // 11) Refresh để lấy dữ liệu mới nhất
            $serviceBooking->refresh();
            $serviceBooking->load(['service', 'therapist', 'booking']);

            DB::commit();
            
  

            return response()->json([
                'success' => true,
                'message' => 'Assign therapist thành công',
                'data' => [
                    'service_booking' => $serviceBooking,
                    'calculated_to_time' => $toTime->format('Y-m-d H:i:s'),
                    'service_duration' => $service->duration,
                ],
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            DB::rollBack();
            \Log::error('Assign therapist validation error', [
                'id' => $id,
                'errors' => $e->errors(),
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Validation error',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            DB::rollBack();
            \Log::error('Assign therapist not found error', [
                'id' => $id,
                'error' => $e->getMessage(),
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'ServiceBooking không tồn tại',
            ], 404);
        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error('Assign therapist error', [
                'id' => $id,
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi assign therapist',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
