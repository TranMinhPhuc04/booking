<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Illuminate\Http\Request;
use App\Models\CustomerProfile;
use App\Models\CustomerNote;
use App\Models\Service;
use App\Models\ServiceBooking;
use App\Models\Location;
use App\Models\EmployeeProfile;
use App\Models\Admin;
use App\Models\BookingComment;
use App\Models\PaymentHistoryServiceBooking;
use App\Models\Coupon;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use App\Services\ImageUploadService;
use Illuminate\Validation\Rule;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');
    
        if (!$tenantId) {
            return response()->json(['message' => 'Missing X-Tenant-ID'], 400);
        }
    
        $excludeStatuses = ['rejected', 'expired'];
    
        $page    = max(1, (int) $request->query('page', 1));
        $perPage = min(max((int) $request->query('per_page', 10), 1), 100);
    
        // -------------------------
        // Tính thống kê tất cả booking
        // -------------------------
        $query = DB::table('customer_profiles as cp')
            ->where('cp.tenant_id', $tenantId)
            ->leftJoin(DB::raw("
                (
                    SELECT 
                        CASE 
                            WHEN b.email IS NOT NULL THEN b.email
                            ELSE b.phone
                        END AS contact_key,
                        b.tenant_id,
                        COUNT(*) AS visits_count,
                        MIN(sb.from_time) AS first_visit_date,
                        MAX(sb.from_time) AS last_visit_date
                    FROM service_bookings sb
                    JOIN bookings b ON sb.booking_id = b.id
                    WHERE COALESCE(LOWER(sb.status_request), '') 
                        NOT IN ('rejected','expired')
                    GROUP BY contact_key, b.tenant_id
                ) AS stats
            "), function ($join) {
                $join->on('stats.contact_key', '=', DB::raw("
                    CASE 
                        WHEN cp.email IS NOT NULL THEN cp.email
                        ELSE cp.phone_number
                    END
                "));
                $join->on('stats.tenant_id', '=', 'cp.tenant_id'); // ⭐ RẤT QUAN TRỌNG
            })
            ->select(
                'cp.id',
                'cp.first_name',
                'cp.last_name',
                'cp.phone_number',
                'cp.email',
                'cp.date_of_birth',
                'cp.created_at',
                'cp.total_spent',
                DB::raw('COALESCE(stats.visits_count, 0) AS visits_count'),
                DB::raw('stats.first_visit_date'),
                DB::raw('stats.last_visit_date')
            );

        if ($request->has('search')) {
            $q = $request->search;
            $query->where(function ($sub) use ($q) {
                $sub->where('cp.first_name', 'like', "%$q%")
                    ->orWhere('cp.last_name', 'like', "%$q%")
                    ->orWhere('cp.email', 'like', "%$q%");
            });
        }
    
        $paginator = $query->paginate($perPage, ['*'], 'page', $page);
    
        // Format output
        $data = $paginator->getCollection()->map(function ($c) {
            return [
                'id'               => $c->id,
                'first_name'       => $c->first_name,
                'last_name'        => $c->last_name,
                'phone_number'     => $c->phone_number,
                'email'            => $c->email,
                'visits_count'     => (int)$c->visits_count,
                'first_visit_date' => $c->first_visit_date ? Carbon::parse($c->first_visit_date)->toDateString() : null,
                'last_visit_date'  => $c->last_visit_date ? Carbon::parse($c->last_visit_date)->toDateString() : null,
                'created_at'       => optional($c->created_at)->toDateString(),
                'total_spent'      => (float)$c->total_spent,
                'date_of_birth'    => $c->date_of_birth ? Carbon::parse($c->date_of_birth)->toDateString() : null,
            ];
        });
    
        return response()->json([
            'message' => 'customers_fetch_success',
            'data' => [
                'data' => $data,
                'pagination' => [
                    'current_page' => $paginator->currentPage(),
                    'per_page'     => $paginator->perPage(),
                    'total'        => $paginator->total(),
                    'last_page'    => $paginator->lastPage(),
                    'from'         => $paginator->firstItem(),
                    'to'           => $paginator->lastItem(),
                ]
            ]
        ]);
    }

    public function store(Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');
        if (! $tenantId) {
            return response()->json(['message' => 'Missing X-Tenant-ID'], 400);
        }

        try {
            $data = $request->validate([
    'first_name'          => 'required|string|max:255',
    'last_name'           => 'required|string|max:255',
    'phone_number' => [
    'required', // từ nullable -> required
    'string',
    'max:20',
    Rule::unique('customer_profiles')->where(fn($q) => $q->where('tenant_id', $tenantId))
],
'email' => 'nullable|email', // không cần unique nữa
    'date_of_birth'       => 'nullable|date',
    'gender'              => 'nullable|in:MALE,FEMALE,OTHER',
    'avatar'              => 'nullable|string',

    // THÊM CÁC TRƯỜNG BỊ THIẾU
    'location_id'         => 'nullable|string',
    'classification'      => 'nullable|string',
    'medical_notes'       => 'nullable|array',
    'preferred_services'  => 'nullable|string',
    'service_source'      => 'nullable|string',
    'start_date'          => 'nullable|string', // hoặc 'date' nếu bạn lưu đúng định dạng ngày
]);


            $data['tenant_id'] = $tenantId;
            $customer = CustomerProfile::create($data);

            return response()->json([
                'message' => 'customer_created_success',
                'data'    => $customer,
            ], 200);
        } catch (\Throwable $e) {
            Log::error('Create customer failed: ' . $e->getMessage());

            return response()->json([
                'message' => 'internal_server_error',
                'error'   => app()->environment('production') ? 'Unexpected error' : $e->getMessage(),
            ], 200);
        }
    }


    public function show($id)
    {
        try {
            $customer = CustomerProfile::with('location')->findOrFail($id);

            $bookings = Booking::with([
                    'location',
                    'serviceBookings.service.serviceGroup',
                    'serviceBookings.therapist',
                ])
                ->where('tenant_id', $customer->tenant_id)
                ->where(function ($q) use ($customer) {
                    $hasClause = false;
                    if ($customer->phone_number) {
                        $q->where('phone', $customer->phone_number);
                        $hasClause = true;
                    }
                    if ($customer->email) {
                        if ($hasClause) {
                            $q->orWhere('email', $customer->email);
                        } else {
                            $q->where('email', $customer->email);
                            $hasClause = true;
                        }
                    }
                    if (! $hasClause) {
                        $q->where('customer_id', $customer->id);
                    }
                })
                ->orderByDesc('appointment_time')
                ->get();

            $excludeStatuses = ['rejected', 'expired'];

            $serviceEntries = $bookings->flatMap(function ($booking) use ($excludeStatuses) {
                return $booking->serviceBookings->map(function ($serviceBooking) use ($booking, $excludeStatuses) {
                    $status = strtolower($serviceBooking->status_request ?? '');
                    $isExcluded = $status && in_array($status, $excludeStatuses, true);
                    return [
                        'booking'  => $booking,
                        'service'  => $serviceBooking,
                        'excluded' => $isExcluded,
                    ];
                });
            });

            $validEntries = $serviceEntries->filter(fn($entry) => !$entry['excluded'])->values();
            $visitsCount  = $validEntries->count();

            $visitMoments = $validEntries->map(function ($entry) {
                $from = $entry['service']->from_time;
                return $from ? Carbon::parse($from) : null;
            })->filter();

            $firstVisit = $visitMoments->isNotEmpty() ? $visitMoments->sort()->first()->toDateString() : null;
            $lastVisit  = $visitMoments->isNotEmpty() ? $visitMoments->sortDesc()->first()->toDateString() : null;

            $now = Carbon::now();
            
            // Format booking theo format của get booking detail
            $formatBookingDetail = function ($booking) {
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
                    ->filter()
                    ->unique()
                    ->values()
                    ->all();

                $createdBy = null;
                if ($booking->created_by_employee_id) {
                    $employee = EmployeeProfile::with('role')->find($booking->created_by_employee_id);
                    if ($employee) {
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
                
                // Lấy applied vouchers
                $voucherService = app(\App\Services\Voucher\VoucherCalculationService::class);
                $appliedVouchers = $voucherService->getAppliedVouchers($booking);
                
                // Lấy coupons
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

                return [
                    'booking' => $booking,
                    'location' => $location,
                    'created_by' => $createdBy,
                    'service_details' => $serviceDetails,
                    'consent_form_ids' => $consentFormIds,
                    'payment_history' => $paymentHistory,
                    'applied_vouchers' => $appliedVouchers,
                    'coupons' => $coupons,
                ];
            };

            // Group bookings by booking ID (không phải service booking)
            $uniqueBookings = $bookings->unique('id');
            
            $upcomingBookings = $uniqueBookings->filter(function ($booking) use ($now) {
                // Check nếu có service booking nào có from_time >= now
                return $booking->serviceBookings->contains(function ($sb) use ($now) {
                    return $sb->from_time && Carbon::parse($sb->from_time)->gte($now);
                });
            })->sortBy(function ($booking) {
                // Sort by earliest service booking from_time
                $earliest = $booking->serviceBookings
                    ->filter(fn($sb) => $sb->from_time)
                    ->sortBy('from_time')
                    ->first();
                return $earliest ? $earliest->from_time : '9999-12-31';
            })->map($formatBookingDetail)->values();

            $pastBookings = $uniqueBookings->filter(function ($booking) use ($now) {
                // Check nếu tất cả service bookings đều có from_time < now
                $hasUpcoming = $booking->serviceBookings->contains(function ($sb) use ($now) {
                    return $sb->from_time && Carbon::parse($sb->from_time)->gte($now);
                });
                return !$hasUpcoming && $booking->serviceBookings->contains(function ($sb) use ($now) {
                    return $sb->from_time && Carbon::parse($sb->from_time)->lt($now);
                });
            })->sortByDesc(function ($booking) {
                // Sort by latest service booking from_time
                $latest = $booking->serviceBookings
                    ->filter(fn($sb) => $sb->from_time)
                    ->sortByDesc('from_time')
                    ->first();
                return $latest ? $latest->from_time : '0000-01-01';
            })->map($formatBookingDetail)->values();

            // Lấy notes từ bảng customer_notes
            $notes = CustomerNote::where('customer_id', $customer->id)
                ->orderBy('created_at', 'desc')
                ->get()
                ->map(function ($note) {
                    return [
                        'id'          => $note->id,
                        'type'        => 'note',
                        'title'       => null,
                        'content'     => $note->message,
                        'created_at'  => $note->created_at ? $note->created_at->toIso8601String() : null,
                        'attachments' => $note->image_urls ?? [],
                    ];
                })
                ->values();

            $payments = $bookings->map(function ($booking) {
                return [
                    'booking_id'     => $booking->id,
                    'service_summary'=> $booking->serviceBookings->pluck('service.name')->filter()->values(),
                    'payment_status' => $booking->payment_status,
                    'payment_method' => $booking->payment_method,
                    'total_bill'     => (float) ($booking->total_bill ?? 0),
                    'deposit_amount' => (float) ($booking->deposit_amount ?? 0),
                    'updated_at'     => optional($booking->updated_at)->toIso8601String(),
                ];
            })->take(5)->values();

            $profile = [
                'id'               => $customer->id,
                'first_name'       => $customer->first_name,
                'last_name'        => $customer->last_name,
                'full_name'        => trim("{$customer->first_name} {$customer->last_name}") ?: null,
                'tag'              => $visitsCount <= 3 ? 'New' : 'Returning',
                'visits_count'     => $visitsCount,
                'first_visit_date' => $firstVisit,
                'last_visit_date'  => $lastVisit,
                'created_at'       => optional($customer->created_at)->toDateString(),
                'total_spent'      => (float) ($customer->total_spent ?? 0),
                'date_of_birth'    => $customer->date_of_birth ? Carbon::parse($customer->date_of_birth)->toDateString() : null,
            ];

            $contact = [
                'phone_number' => $customer->phone_number,
                'email'        => $customer->email,
            ];

            $communicationPreferences = [
                'appointment_notification' => $customer->appointment_notification ?? 'Email',
                'reminder_channel'         => $customer->reminder_channel ?? 'SMS_AND_EMAIL',
            ];

            return response()->json([
                'message' => 'customer_fetch_success',
                'data'    => [
                    'profile'                   => $profile,
                    'contact'                   => $contact,
                    'communication_preferences' => $communicationPreferences,
                    'notes'                     => $notes,
                    'bookings'                  => [
                        'upcoming' => $upcomingBookings,
                        'past'     => $pastBookings,
                    ],
                    'payments'                  => $payments,
                ],
            ]);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'customer_not_found',
                'error'   => $e->getMessage(),
            ], 404);
        } catch (\Throwable $e) {
            Log::error('Error fetching customer detail', [
                'id'    => $id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'message' => 'server_error',
                'error'   => 'Something went wrong: ' . $e->getMessage(),
            ], 500);
        }
    }

    private function humanizeStatus(?string $status): string
    {
        return match (strtolower($status ?? '')) {
            'pending'     => 'Chờ xác nhận',
            'approved'    => 'Đã xác nhận',
            'done', 'completed' => 'Hoàn thành',
            'rejected'    => 'Từ chối',
            'expired'     => 'Hết hạn',
            'inservice'   => 'Đang phục vụ',
            'waitingpayment' => 'Chờ thanh toán',
            default       => $status ?? 'Unknown',
        };
    }


    public function update(Request $request, $id)
    {
        $data = $request->validate([
            'first_name'        => 'required|string',
            'last_name'         => 'required|string',
            'email'             => 'nullable|email',
            'phone_number'      => 'nullable|string',
            'gender'            => 'nullable|in:MALE,FEMALE,OTHER',
            'date_of_birth'     => 'nullable|date',
            'tenant_id'         => 'nullable|string',
            'location_id'       => 'nullable|string',
            'member_tier'       => 'nullable|string',
            'member_score'      => 'nullable|integer',
            'service_source'    => 'nullable|string',
            'start_date'        => 'nullable|date',
            'classification'    => 'nullable|string',
            'preferred_services' => 'nullable|string',
            'medical_notes'     => 'nullable|array',
        ]);

        $customer = CustomerProfile::findOrFail($id);
        $customer->update($data);

        return response()->json([
            'message' => 'customer_update_success',
            'data'    => $customer
        ]);
    }


    public function destroy($id)
    {
        $customer = CustomerProfile::findOrFail($id);
        $customer->delete(); // soft delete
        return response()->json(['message' => 'Customer soft deleted.']);
    }

    /**
     * Search customers by first name for autocomplete
     */
    public function searchByFirstName(Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');

        if (!$tenantId) {
            return response()->json(['message' => 'Missing X-Tenant-ID'], 400);
        }

        $firstName = $request->input('first_name');
        
        if (!$firstName || strlen($firstName) < 2) {
            return response()->json([
                'message' => 'customers_search_success',
                'data' => []
            ]);
        }

        $customers = CustomerProfile::where('tenant_id', $tenantId)
            ->where('first_name', 'like', "%{$firstName}%")
            ->select('id', 'first_name', 'last_name', 'phone_number', 'email')
            ->limit(10)
            ->get();

        return response()->json([
            'message' => 'customers_search_success',
            'data' => $customers
        ]);
    }

    /**
     * Upload nhiều ảnh và tạo customer note
     */
    public function createNote(Request $request, $id)
    {
        try {
            $customer = CustomerProfile::findOrFail($id);

            $validated = $request->validate([
                'message' => 'nullable|string|max:5000',
                'images' => 'required|array|min:1|max:20',
                'images.*' => 'file|image|max:15120', // Max 15MB per image
            ]);

            $imageUrls = [];

            // Upload từng ảnh lên S3
            if ($request->hasFile('images')) {
                $uploader = app(ImageUploadService::class);
                foreach ($request->file('images') as $file) {
                    if ($file->isValid()) {
                        // Upload to S3 using ImageUploadService
                        $url = $uploader->uploadFile($file, 'customer-notes');
                        $imageUrls[] = $url;
                    }
                }
            }

            // Tạo customer note
            $note = CustomerNote::create([
                'id' => Str::uuid(),
                'customer_id' => $customer->id,
                'message' => $validated['message'] ?? null,
                'image_urls' => $imageUrls,
                'created_at' => now(),
            ]);

            return response()->json([
                'message' => 'customer_note_created_success',
                'data' => $note,
            ], 201);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'customer_not_found',
                'error' => 'Customer not found'
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'validation_error',
                'errors' => $e->errors()
            ], 422);
        } catch (\Throwable $e) {
            Log::error('Error creating customer note: ' . $e->getMessage(), [
                'customer_id' => $id,
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'internal_server_error',
                'error' => app()->environment('production') ? 'Unexpected error' : $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy danh sách customer notes
     */
    public function getNotes(Request $request, $id)
    {
        try {
            $customer = CustomerProfile::findOrFail($id);

            $notes = CustomerNote::where('customer_id', $customer->id)
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'message' => 'customer_notes_fetch_success',
                'data' => $notes,
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'customer_not_found',
                'error' => 'Customer not found'
            ], 404);
        } catch (\Throwable $e) {
            Log::error('Error fetching customer notes: ' . $e->getMessage(), [
                'customer_id' => $id,
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'internal_server_error',
                'error' => app()->environment('production') ? 'Unexpected error' : $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Cập nhật customer note
     */
    public function updateNote(Request $request, $noteId)
    {
        try {
            $note = CustomerNote::findOrFail($noteId);

            $validated = $request->validate([
                'message' => 'nullable|string|max:5000',
                'images' => 'sometimes|array|max:20',
                'images.*' => 'file|image|max:15120', // Max 15MB per image
                'image_urls' => 'sometimes|array', // URLs của ảnh đã có sẵn (giữ lại)
                'image_urls.*' => 'string|url',
            ]);

            $updateData = [];

            // Update message nếu có
            if ($request->has('message')) {
                $updateData['message'] = $validated['message'];
            }

            // Xử lý ảnh mới upload
            $newImageUrls = [];
            if ($request->hasFile('images')) {
                $uploader = app(ImageUploadService::class);
                foreach ($request->file('images') as $file) {
                    if ($file->isValid()) {
                        // Upload to S3 using ImageUploadService
                        $url = $uploader->uploadFile($file, 'customer-notes');
                        $newImageUrls[] = $url;
                    }
                }
            }

            // Merge ảnh mới với ảnh cũ (nếu có)
            $existingImageUrls = $note->image_urls ?? [];
            $keepImageUrls = $request->input('image_urls', []); // URLs muốn giữ lại
            
            // Nếu có image_urls trong request, dùng nó (có thể thêm/xóa ảnh)
            // Nếu không có, giữ nguyên ảnh cũ và thêm ảnh mới
            if ($request->has('image_urls')) {
                $finalImageUrls = array_merge($keepImageUrls, $newImageUrls);
            } else {
                // Giữ nguyên ảnh cũ, chỉ thêm ảnh mới
                $finalImageUrls = array_merge($existingImageUrls, $newImageUrls);
            }

            // Loại bỏ duplicate
            $updateData['image_urls'] = array_values(array_unique($finalImageUrls));

            // Update note
            $note->update($updateData);

            return response()->json([
                'message' => 'customer_note_updated_success',
                'data' => $note->fresh(),
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'note_not_found',
                'error' => 'Note not found'
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'validation_error',
                'errors' => $e->errors()
            ], 422);
        } catch (\Throwable $e) {
            Log::error('Error updating customer note: ' . $e->getMessage(), [
                'note_id' => $noteId,
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'internal_server_error',
                'error' => app()->environment('production') ? 'Unexpected error' : $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Xóa customer note
     */
    public function deleteNote(Request $request, $noteId)
    {
        try {
            $note = CustomerNote::findOrFail($noteId);
            $note->delete(); // Hard delete (bảng không có deleted_at)

            return response()->json([
                'message' => 'customer_note_deleted_success',
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'note_not_found',
                'error' => 'Note not found'
            ], 404);
        } catch (\Throwable $e) {
            Log::error('Error deleting customer note: ' . $e->getMessage(), [
                'note_id' => $noteId,
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'internal_server_error',
                'error' => app()->environment('production') ? 'Unexpected error' : $e->getMessage(),
            ], 500);
        }
    }
}