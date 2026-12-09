<?php

namespace App\Http\Controllers\Api\Payment;


use App\Events\BookingCreated;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\CustomerProfile;
use App\Models\Location;
use App\Models\Service;
use App\Models\ServiceBooking;
use Illuminate\Http\Request;
use Stripe\Stripe;
use Stripe\PaymentIntent;
use Illuminate\Support\Facades\Mail;
use App\Models\Transaction;
use Carbon\Carbon;
use Eds\EdsPackage\Models\Tenant;
use Exception;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Stripe\Checkout\Session as StripeSession;
use Stripe\Webhook;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use App\Models\BookingComment;
use App\Models\EmployeeProfile;
use App\Models\Admin;
use App\Models\EmployeeKpi;
use App\Mail\DepositConfirmation;
use App\Models\Voucher;
use App\Models\BookingVoucher;

class PaymentController extends Controller
{
    private function generateBookingCode(): string
    {
        do {
            // sinh 4 byte ngẫu nhiên → 8 ký tự hex
            $code = 'BOOK-' . strtoupper(bin2hex(random_bytes(4)));
            // hoặc nếu muốn chữ-số: Str::upper(Str::random(8))
        } while (Booking::where('booking_code', $code)->exists());

        return $code;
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

    public function createPaymentIntent(Request $request)
    {
        try {
            Stripe::setApiKey(Tenant::current()->privateKeyStripe);

            $request->validate([
                'amount' => 'required|integer|min:1', // đây là phần deposit gốc
            ]);

            // 1) Lấy deposit gốc từ request
            $depositAmount = $request->amount;

            // 2) Lấy tỷ lệ fee (phần trăm)
            $feePercent = Tenant::current()->stripe_card_fee ?? 0;

            // 3) Tính fee = deposit × feePercent%
            $feeAmount = round($depositAmount * ($feePercent / 100), 2);

            // 4) Tổng số tiền client phải trả = deposit + fee
            $totalAmount = $depositAmount + $feeAmount;

            // 5) Tạo PaymentIntent trên tổng số tiền (đơn vị cent)
            $paymentIntent = PaymentIntent::create([
                'amount'               => (int) round($totalAmount * 100),
                'currency'             => 'aud',
                'payment_method_types' => ['card'],
            ]);

            // 6) Lưu transaction với đúng số tiền đã charge
            Transaction::create([
                'payment_intent_id' => $paymentIntent->id,
                'amount'            => (int) round($totalAmount * 100),
                'currency'          => 'aud',
                'status'            => 'pending',
            ]);

            // 7) Trả về client secret
            return response()->json([
                'success'       => true,
                'clientSecret'  => $paymentIntent->client_secret,
                'transaction_id' => $paymentIntent->id,
                'fee'           => $feeAmount,         // cho frontend hiển thị nếu cần
                'totalAmount'   => $totalAmount,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'error'   => $e->getMessage(),
            ], 500);
        }
    }


    public function createPaymentIntentAffterPay(Request $request)
    {
        try {
            Stripe::setApiKey(Tenant::current()->privateKeyStripe);

            $request->validate([
                'amount' => 'required|integer|min:1', // đây là phần deposit gốc
            ]);

            // 1) Lấy deposit gốc từ request
            $depositAmount = $request->amount;

            // 2) Lấy tỷ lệ fee (phần trăm)
            $feePercent = Tenant::current()->stripe_afterpay_fee ?? 0;

            // 3) Tính fee = deposit × feePercent%
            $feeAmount = round($depositAmount * ($feePercent / 100), 2);

            // 4) Tổng số tiền client phải trả = deposit + fee
            $totalAmount = $depositAmount + $feeAmount;

            // 5) Tạo PaymentIntent trên tổng số tiền (đơn vị cent)
            $paymentIntent = PaymentIntent::create([
                'amount'               => (int) round($totalAmount * 100),
                'currency'             => 'aud',
                'payment_method_types' => ['afterpay_clearpay'],
            ]);

            // 6) Lưu transaction với đúng số tiền đã charge
            Transaction::create([
                'payment_intent_id' => $paymentIntent->id,
                'amount'            => (int) round($totalAmount * 100),
                'currency'          => 'aud',
                'status'            => 'pending',
            ]);

            // 7) Trả về client secret
            return response()->json([
                'success'       => true,
                'clientSecret'  => $paymentIntent->client_secret,
                'transaction_id' => $paymentIntent->id,
                'fee'           => $feeAmount,         // cho frontend hiển thị nếu cần
                'totalAmount'   => $totalAmount,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'error'   => $e->getMessage(),
            ], 500);
        }
    }




    private function getSalonInfo(string $locationId, string $tenantId): array
    {
        $location = Location::where('id', $locationId)
            ->where('tenant_id', $tenantId)
            ->first();

        if (! $location) {
            Log::warning('Không tìm thấy location phù hợp', [
                'location_id' => $locationId,
                'tenant_id'   => $tenantId,
            ]);

            return [
                'name' => 'Unknown Salon',
                'address' => 'Unknown Address',
            ];
        }

        $address = 'Unknown Address';

        if (!empty($location->address)) {
            $addr = json_decode($location->address, true);
            if (is_array($addr)) {

                $addressParts = array_filter([
                    $addr['street']      ?? null,
                    $addr['city']        ?? null,
                    $addr['state']       ?? null,
                    $addr['postal_code'] ?? null,
                    $addr['country']     ?? null,
                ]);
                $address = implode(', ', $addressParts);
            }
        }

        return [
            'name'    => $location->name,
            'address' => $address,
        ];
    }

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

    private function calculateBookingTotals(
        Collection $serviceBookings,
        bool $isPaid,
        float $existingDeposit = 0.0
        ): array {
        // 1) Lọc ra các serviceBooking chưa bị "Rejected"
        $remaining = $serviceBookings->filter(fn($s) => $s['status_request'] !== 'Rejected');

        // 2) Tổng tiền remaining
        $totalRemaining = $remaining->sum(fn($s) => (float) $s['price']);

        // 3) Tính depositAmount
        if ($isPaid) {
            // giữ deposit cũ không vượt totalRemaining
            $depositAmount = min($existingDeposit, $totalRemaining);
        } else {
            // deposit = 100 × số dịch vụ còn lại, không vượt totalRemaining
            $depositAmount = min(100 * $remaining->count(), $totalRemaining);
        }

        // 4) Balance
        $balance = $totalRemaining - $depositAmount;

        return [
            'totalRemainingAmount' => $totalRemaining,
            'depositAmount'        => $depositAmount,
            'balance'              => $balance,
        ];
    }

    public function createPaymentLink(Request $request)
    {
      //  return $request; 
        // 1. Set tenant context
        Tenant::find($request->header('X-Tenant-ID'))?->makeCurrent();


        // 2. Validate input
        $v = $request->validate([
            'first_name'              => 'required|string|max:255',
            'last_name'               => 'required|string|max:255',
            'email'                   => 'nullable|email|max:255',
            'phone'                   => 'required|string|max:20',
            'location_id'             => 'required|uuid',
            'booking_note'            => 'nullable|string',
            'appointment_time'       => 'nullable|string',
            'therapists'              => 'required|array|min:1',
            'therapists.*.therapist_id'   => 'required|uuid',
            'therapists.*.service_id'     => 'required|uuid|exists:services,id',
            'therapists.*.price'          => 'required|numeric|min:0',
            'therapists.*.from_time'      => 'nullable|date',
              'therapists.*.discount_amount' => 'nullable|numeric|min:0',
            'therapists.*.to_time'        => 'nullable|date|after:therapists.*.from_time',
            'therapists.*.status_request' => 'required|in:Pending,Approved,Rejected,AnyTherapist,WaitingPayment,Done,Undentified',
            'amount'                  => 'nullable|numeric|min:0',    // default deposit
            'custom_deposit'          => 'nullable|numeric|min:0',    // override deposit
            'discount'                => 'nullable|numeric|min:0',    // số tiền giảm
            'is_custom_deposit'      => 'nullable|boolean',
            'success_url'             => 'required|url',
            'cancel_url'              => 'required|url',
            'created_by_employee_id'  => 'required|uuid',
            'comment' => 'nullable|string',
            'send_email'     => 'nullable|boolean',
        ]);
        $therapists = collect($v['therapists'])->map(function($item) {
            return is_array($item) ? $item : (array)$item;
        });
        $earliestTime = collect($therapists)
            ->pluck('from_time')
            ->map(fn($time) => Carbon::parse($time))
            ->sort()
            ->first()
            ->format('Y-m-d H:i');

        // 3. Tính tổng giá gốc
        $totalBefore = collect($v['therapists'])
            ->pluck('price')
            ->sum();

        // 4. Lấy discount và kiểm tra
        $discount = collect($v['therapists'])
        ->sum(fn($t) => (float) ($t['discount_amount'] ?? 0));
        if ($discount > $totalBefore) {
            return response()->json([
                'success' => false,
                'error'   => 'Discount không được lớn hơn tổng giá dịch vụ',
            ], 422);
        }

        // 5. Tính total_bill sau discount
        $totalBill = $totalBefore - $discount;

        // 6. Xác định deposit ban đầu (chưa gồm phí)
        $deposit = isset($v['custom_deposit'])
            ? (float) $v['custom_deposit']
            : (float) ($v['amount'] ?? 0);
        // giới hạn không vượt quá tổng bill
        $deposit = min($deposit, $totalBill);


        $feePercent = Tenant::current()->stripe_card_fee ?? 0;


        // 8. Tính phí trên phần deposit
        $feeAmount      = round($deposit * ($feePercent / 100), 2);

        // 9. Tổng deposit khách trả = deposit dịch vụ + phí
        $depositWithFee = $deposit;

        // 10. Tính phần dịch vụ còn lại (chưa tính phí)
        $serviceRemaining = $totalBill - $deposit;

        // 11. Tổng bill cuối cùng bao gồm phí
        $totalBillWithFee = $serviceRemaining + $depositWithFee;

        // 12. Balance thực sự khách còn nợ dịch vụ
        //    (phí đã cộng vào deposit, nên balance vẫn = serviceRemaining - deposit)
        $balance = $serviceRemaining;
        // 9. Tạo Booking
        $tenantId = Tenant::current()->id;
        $booking = Booking::create([
            'id'                     => Str::uuid(),
            'first_name'             => $v['first_name'],
            'last_name'              => $v['last_name'],
            'email'                  => $v['email'],
            'phone'                  => $v['phone'],
            'location_id'            => $v['location_id'],
            'booking_note'           => $v['booking_note'] ?? null,
            'total_bill'             => $totalBillWithFee,
            'discount'               => $discount,
            'deposit_amount'         => $depositWithFee,
            'custom_deposit'         => $v['custom_deposit'] ?? null,
            'balance'                => $balance,
            'appointment_time'       => $earliestTime,
            'stripe_card_fee'                => \Eds\EdsPackage\Models\Tenant::current()->stripe_card_fee ?? null,

            'fee_amount'       => $feeAmount,
            'payment_status'         => 'WaitingPayment',
            'is_custom_deposit'      => $v['is_custom_deposit'] ?? false, // flat flag
            'payment_method'         => 'stripePaymentLink',
            'created_by_employee_id' => $v['created_by_employee_id'],
            'tenant_id'              => $tenantId,
        ]);
        if (isset($v['created_by_employee_id'])) {
            $empId = $booking->created_by_employee_id;

            // 2. Eager-load quan hệ role
            $emp = EmployeeProfile::with('role')->find($empId);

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

            // 3. Tính KPI amount
            $kpiAmount = $booking->total_bill;

            // 4. Tạo EmployeeKpi record
            EmployeeKpi::create([
                'id'             => Str::uuid(),
                'booking_id'     => $booking->id,
                'employee_id'    => $empId,
                'employee_name'  => $employeeName,
                'role'           => $roleName,
                'tenant_id'              => $tenantId,
                'amount'         => $kpiAmount,
            ]);
        }
        // 10. Sinh booking code
        $code = $this->generateBookingCode($booking->id);
        $booking->update(['booking_code' => $code]);

        // 11. Cập nhật/tao CustomerProfile
        CustomerProfile::updateOrCreate(
            [
                'email'     => $booking->email,
                'tenant_id' => $tenantId,
            ],
            [
                'first_name'  => $booking->first_name,
                'last_name'   => $booking->last_name,
                'location_id' => $booking->location_id,
                'phone_number' => $booking->phone,
                'total_spent' => DB::raw("COALESCE(total_spent, 0) + {$totalBill}"),
            ]
        );
        if ($request->filled('comment')) {
            $author = [
                'id'   => null,
                'type' => 'customer',
                'name' => "{$booking->first_name} {$booking->last_name}",
            ];
            if ($booking->created_by_employee_id) {
                if ($emp = EmployeeProfile::find($booking->created_by_employee_id)) {
                    $author = [
                        'id'   => $emp->id,
                        'type' => match ((int)$emp->role_id) {
                            1 => 'therapist',
                            2 => 'sale',
                            default => 'employee',
                        },
                        'name' => "{$emp->first_name} {$emp->last_name}",
                    ];
                } elseif ($adm = Admin::find($booking->created_by_employee_id)) {
                    $author = [
                        'id'   => $adm->id,
                        'type' => 'admin',
                        'name' => $adm->name,
                    ];
                }
            }

            BookingComment::updateOrCreate(
                ['booking_id' => $booking->id],
                [
                    'author_id'      => $author['id'],
                    'author_type'    => $author['type'],
                    'commenter_name' => $author['name'],
                    'comment'        => $request->comment,
                ]
            );
        }

        $sumOriginal = collect($v['therapists'])->sum('price');

        // 2. Lấy discount tuyệt đối (số tiền giảm) rồi tính tỉ lệ
        $discountAmount    = $discount;                             // vd: 200
        $discountRatio     = $sumOriginal > 0
            ? $discountAmount / $sumOriginal                       // vd: 200/3500
            : 0;

        // 3. Tổng sau khi trừ discount
        $totalAfterDiscount = $sumOriginal - $discountAmount;

        // 4. Tỉ lệ deposit trên tổng sau discount
        $depositRatio      = $totalAfterDiscount > 0
            ? ($deposit) / $totalAfterDiscount                     // vd: 100/3300
            : 0;

        // 12. Tạo ServiceBooking và thu thập tên dịch vụ
      $allocated = 0;
      $serviceNames = [];

        $therapists->values()->each(function($item, $i) use (
            $discount,
            $totalBill,
            $deposit,
            &$allocated,
            &$serviceNames,
            $booking,
            $therapists
            ) {
                $price = (float) $item['price'];
        $serviceDiscount = isset($item['discount_amount'])
            ? (float) $item['discount_amount']
            : round($price * ($discount / $totalBill), 2);
        // 2) Tính subtotal sau discount
        $subtotalAfterDisc = max(0, $price - $serviceDiscount);

        // 3) Tính deposit phân bổ
        $depositRatio = $totalBill > 0
            ? $deposit / $totalBill
            : 0;
        $serviceDeposit = round($subtotalAfterDisc * $depositRatio, 2);

        // 4) Bù phần làm tròn ở phần tử cuối cùng
        if ($i === $therapists->count() - 1) {
            $serviceDeposit = $deposit - $allocated;
        }
        $allocated += $serviceDeposit;

        // 5) Tạo ServiceBooking
        ServiceBooking::create([
            'id'                       => Str::uuid(),
            'booking_id'               => $booking->id,
            'therapist_id'             => $item['therapist_id'],
            'service_id'               => $item['service_id'],
            'price'                    => $price,
            'from_time'                => $item['from_time'],
            'to_time'                  => $item['to_time'],
            'status'                   => 'Waiting',
            'status_request'           => $item['status_request'],
            'discount_amount'          => $serviceDiscount,
            'subtotal_after_discount'  => $subtotalAfterDisc,
            'deposit_amount'           => $serviceDeposit,
            'deposit_ratio'            => $depositRatio,
            'service_booking_code'     => $this->generateServiceBookingCode('Customer'),
            'color'                    => $this->generateRandomBrightColor($i, $therapists->count()),
        ]);

        // 6) Collect tên service để đẩy vào Stripe description
        $serviceNames[] = Service::find($item['service_id'])->name ?? 'Unknown';});

        // 12. Tạo voucher tự động cho booking (sau khi có service bookings)
        $vouchers = $this->createAutoVoucherForBooking($booking);

        // 13. Tạo Stripe Checkout Session
        Stripe::setApiKey(Tenant::current()->privateKeyStripe);
        $frontendSuccess = rtrim($v['success_url'], '/');
        $frontendCancel  = rtrim($v['cancel_url'], '/');
        $session = StripeSession::create([
            'payment_method_types' => ['card'],
            'line_items'           => [[
                'price_data' => [
                    'currency'     => 'aud',
                    'product_data' => [
                        'name'        => "Booking #{$code}",
                        'description' => implode(', ', $serviceNames),
                    ],
                    'unit_amount'  => (int) round(($depositWithFee + $feeAmount) * 100),
                ],
                'quantity' => 1,
            ]],
            'mode'        => 'payment',
            'success_url' => $frontendSuccess,
            'cancel_url'  => $frontendCancel,
            'expires_at'  => Carbon::now()->addMinutes(60)->getTimestamp(),
            'metadata'    => [
                'order_id' => $booking->id,
                'tenant_id' => $tenantId,
            ],
        ]);

        // 14. Phát sự kiện BookingCreated
       broadcast(new BookingCreated());

        // 15. Lưu Transaction
        Transaction::create([
            'session_id'        => $session->id,
            'payment_intent_id' => $session->payment_intent,
            'order_id'          => $code,
            'amount'            => (int) round($deposit * 100),
            'currency'          => 'aud',
            'status'            => 'pending',
        ]);
        $booking->update([
        'payment_intent_id' => $session->payment_intent,    
        'checkout_expires_at'     => Carbon::createFromTimestamp($session->expires_at)]);

        // 16. Gửi email payment link
        $salonInfo = $this->getSalonInfo($booking->location_id, $tenantId);
        $emailData = [
            'email'               => $booking->email,
            'customerName'        => "{$booking->first_name} {$booking->last_name}",
            'bookingCode'         => $code,
            'totalServiceAmount' => $totalBill,
            'total'              => (int) round(($depositWithFee + $feeAmount) * 100),
            'discount'            => $discount,
            'deposit'             => $deposit,
            'custom_deposit'      => $booking->custom_deposit,
            'balance'             => $balance,
            'services'            => $serviceNames,
            'salonName'           => $salonInfo['name'],
            'salonAddress'        => $salonInfo['address'],
            'bookingDateTime'     => $booking->appointment_time->format('Y-m-d H:i'),
            'paymentLink'         => $session->url,
        ];
        $emailInfo = ['status' => 'success', 'message' => 'Email sent successfully.'];
        $shouldSend = $v['send_email'] ?? true;
        if ($shouldSend && !empty($v['email'])) {
            try {
                $tenantName = \Eds\EdsPackage\Models\Tenant::current()->name ?? 'Komobook Salon';
                $fromName = $tenantName;
                if (!empty($salonInfo['name'])) {
                    $fromName = $tenantName . '-' . $salonInfo['name'];
                }   
               
                Mail::send('emails.paymentLink', $emailData, function ($msg) use ($emailData, $fromName) {
                    $msg->to([$emailData['email'] => $emailData['customerName']])
                        ->subject('Your Salon Booking Payment Link')
                        ->from('monica@komobook.com', $fromName);
                });
            } catch (\Throwable $th) {
        
                Log::error('email_sending_error_create_payment_link', [
                    'message' => $th->getMessage(),
                    'trace' => $th->getTraceAsString(),
                ]);
                $emailInfo = ['status' => 'failed', 'message' => 'Payment link created, but failed to send email.'];
            }
        } else {
            $emailInfo = ['status' => 'skipped', 'message' => 'Email sending was skipped.'];
        }


        // 17. Trả về response
        return response()->json([
            'booking'      => $booking,
            'checkout_url' => $session->url,
            'session_id'   => $session->id,
            'vouchers'     => $vouchers,
            'email_info'   => $emailInfo,
        ], 201);
    }






    public function createAfterpayLink(Request $request)
    {
        // 1. Set tenant context
        \Eds\EdsPackage\Models\Tenant::find($request->header('X-Tenant-ID'))?->makeCurrent();

        // 2. Validate input
        $v = $request->validate([
            'first_name'              => 'required|string|max:255',
            'last_name'               => 'required|string|max:255',
            'email'                   => 'nullable|email|max:255',
            'phone'                   => 'required|string|max:20',
            'location_id'             => 'required|uuid',
            'booking_note'            => 'nullable|string',
            'therapists'              => 'required|array|min:1',
            'therapists.*.therapist_id'   => 'required|uuid',
            'therapists.*.service_id'     => 'required|uuid|exists:services,id',
            'therapists.*.price'          => 'required|numeric|min:0',
            'therapists.*.from_time'      => 'nullable|date',
              'therapists.*.discount_amount' => 'nullable|numeric|min:0',
            'therapists.*.to_time'        => 'nullable|date|after:therapists.*.from_time',
            'therapists.*.status_request' => 'required|in:Pending,Approved,Rejected,AnyTherapist,WaitingPayment,Done,Undentified',
            'amount'                  => 'required|numeric|min:0',    // default deposit
            'custom_deposit'          => 'nullable|numeric|min:0',    // override deposit
            'discount'                => 'nullable|numeric|min:0',    // số tiền giảm
            'is_custom_deposit'      => 'nullable|boolean',
            'success_url'             => 'required|url',
            'cancel_url'              => 'required|url',
            'comment' => 'nullable|string',
            'created_by_employee_id'  => 'required|uuid',
            'send_email'     => 'nullable|boolean',
        ]);
        $therapists = collect($v['therapists'])->map(function($item) {
            return is_array($item) ? $item : (array)$item;
        });
        $earliestTime = collect($therapists)
            ->pluck('from_time')
            ->map(fn($time) => Carbon::parse($time))
            ->sort()
            ->first()
            ->format('Y-m-d H:i');


        // 3. Tính tổng giá gốc
        $totalBefore = collect($v['therapists'])
            ->pluck('price')
            ->sum();

        // 4. Xác định discount
        $discount = collect($v['therapists'])
        ->sum(fn($t) => (float) ($t['discount_amount'] ?? 0));
        if ($discount > $totalBefore) {
            return response()->json([
                'success' => false,
                'error'   => 'Discount không được lớn hơn tổng giá dịch vụ',
            ], 422);
        }

        // 5. Tính total_bill
        $totalBill = $totalBefore - $discount;
        // 6. Xác định deposit ban đầu (chưa gồm phí)
        $deposit = isset($v['custom_deposit'])
            ? (float) $v['custom_deposit']
            : (float) ($v['amount'] ?? 0);
        // giới hạn không vượt quá tổng bill
        $deposit = min($deposit, $totalBill);
        $feePercent = Tenant::current()->stripe_afterpay_fee ?? 0;

        // 8. Tính phí trên phần deposit
        $feeAmount      = round($deposit * ($feePercent / 100), 2);

        // 9. Tổng deposit khách trả = deposit dịch vụ + phí
        $depositWithFee = $deposit;

        // 10. Tính phần dịch vụ còn lại (chưa tính phí)
        $serviceRemaining = $totalBill - $deposit;

        // 11. Tổng bill cuối cùng bao gồm phí
        $totalBillWithFee = $serviceRemaining + $depositWithFee;

        // 12. Balance thực sự khách còn nợ dịch vụ
        //    (phí đã cộng vào deposit, nên balance vẫn = serviceRemaining - deposit)
        $balance = $serviceRemaining;

        // 9. Tạo Booking
        $tenantId = Tenant::current()->id;
        $booking = Booking::create([
            'id'                     => Str::uuid(),
            'first_name'             => $v['first_name'],
            'last_name'              => $v['last_name'],
            'email'                  => $v['email'],
            'phone'                  => $v['phone'],
            'location_id'            => $v['location_id'],
            'booking_note'           => $v['booking_note'] ?? null,
            'total_bill'             => $totalBillWithFee,
            'discount'               => $discount,
            'deposit_amount'         => $depositWithFee,
            'custom_deposit'         => $v['custom_deposit'] ?? null,
            'balance'                => $balance,
            'payment_status'         => 'WaitingPayment',
            'fee_amount'             => $feeAmount,
            'stripe_afterpay_fee'      => \Eds\EdsPackage\Models\Tenant::current()->stripe_afterpay_fee ?? null,
            'appointment_time'       => $earliestTime,
            'is_custom_deposit'      => $v['is_custom_deposit'] ?? false, // flat flag
            'payment_method'         => 'stripeAfterpayLink',
            'created_by_employee_id' => $v['created_by_employee_id'],
            'tenant_id'              => $tenantId,
        ]);
        if (isset($v['created_by_employee_id'])) {
            $empId = $booking->created_by_employee_id;

            // 2. Eager-load quan hệ role
            $emp = EmployeeProfile::with('role')->find($empId);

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

            // 3. Tính KPI amount
            $kpiAmount = $booking->total_bill;

            // 4. Tạo EmployeeKpi record
            EmployeeKpi::create([
                'id'             => Str::uuid(),
                'booking_id'     => $booking->id,
                'employee_id'    => $empId,
                'employee_name'  => $employeeName,
                'role'           => $roleName,
                'amount'         => $kpiAmount,
                'tenant_id'              => $tenantId,
            ]);
        }
        // 10. Sinh booking code
        $code = $this->generateBookingCode($booking->id);
        $booking->update(['booking_code' => $code]);

        // 11. Cập nhật/tao CustomerProfile
        CustomerProfile::updateOrCreate(
            [
                'email'     => $booking->email,
                'tenant_id' => $tenantId,
            ],
            [
                'first_name'  => $booking->first_name,
                'last_name'   => $booking->last_name,
                'location_id' => $booking->location_id,
                'phone_number' => $booking->phone,
                'total_spent' => DB::raw("COALESCE(total_spent,0) + {$totalBill}"),
            ]
        );
        if ($request->filled('comment')) {
            $author = [
                'id'   => null,
                'type' => 'customer',
                'name' => "{$booking->first_name} {$booking->last_name}",
            ];
            if ($booking->created_by_employee_id) {
                if ($emp = EmployeeProfile::find($booking->created_by_employee_id)) {
                    $author = [
                        'id'   => $emp->id,
                        'type' => match ((int)$emp->role_id) {
                            1 => 'therapist',
                            2 => 'sale',
                            default => 'employee',
                        },
                        'name' => "{$emp->first_name} {$emp->last_name}",
                    ];
                } elseif ($adm = Admin::find($booking->created_by_employee_id)) {
                    $author = [
                        'id'   => $adm->id,
                        'type' => 'admin',
                        'name' => $adm->name,
                    ];
                }
            }

            BookingComment::updateOrCreate(
                ['booking_id' => $booking->id],
                [
                    'author_id'      => $author['id'],
                    'author_type'    => $author['type'],
                    'commenter_name' => $author['name'],
                    'comment'        => $request->comment,
                ]
            );
        }
        // 12. Tạo ServiceBooking và thu thập tên dịch vụ
        $sumOriginal = collect($v['therapists'])->sum('price');

        // 2. Lấy discount tuyệt đối (số tiền giảm) rồi tính tỉ lệ
        $discountAmount    = $discount;                             // vd: 200
        $discountRatio     = $sumOriginal > 0
            ? $discountAmount / $sumOriginal                       // vd: 200/3500
            : 0;

        // 3. Tổng sau khi trừ discount
        $totalAfterDiscount = $sumOriginal - $discountAmount;

        // 4. Tỉ lệ deposit trên tổng sau discount
        $depositRatio      = $totalAfterDiscount > 0
            ? ($deposit) / $totalAfterDiscount                     // vd: 100/3300
            : 0;
        $allocated = 0;
        $serviceNames = [];
        $therapists->values()->each(function($item, $i) use (
            $discount,
            $totalBill,
            $deposit,
            &$allocated,
            &$serviceNames,
            $booking,
            $therapists
            ) {
                $price = (float) $item['price'];
                $serviceDiscount = isset($item['discount_amount'])
                ? (float) $item['discount_amount']
                : round($price * ($discount / $totalBill), 2);
                // 2) Tính subtotal sau discount
                $subtotalAfterDisc = max(0, $price - $serviceDiscount);

                // 3) Tính deposit phân bổ
                $depositRatio = $totalBill > 0
                ? $deposit / $totalBill
                : 0;
                $serviceDeposit = round($subtotalAfterDisc * $depositRatio, 2);

            // 4) Bù phần làm tròn ở phần tử cuối cùng
            if ($i === $therapists->count() - 1) {
                $serviceDeposit = $deposit - $allocated;
            }
            $allocated += $serviceDeposit;

            // 5) Tạo ServiceBooking
            ServiceBooking::create([
                'id'                       => Str::uuid(),
                'booking_id'               => $booking->id,
                'therapist_id'             => $item['therapist_id'],
                'service_id'               => $item['service_id'],
                'price'                    => $price,
                'from_time'                => $item['from_time'],
                'to_time'                  => $item['to_time'],
                'status'                   => 'Waiting',
                'status_request'           => $item['status_request'],
                'discount_amount'          => $serviceDiscount,
                'subtotal_after_discount'  => $subtotalAfterDisc,
                'deposit_amount'           => $serviceDeposit,
                'deposit_ratio'            => $depositRatio,
                'service_booking_code'     => $this->generateServiceBookingCode('Customer'),
                'color'                    => $this->generateRandomBrightColor($i, $therapists->count()),
            ]);

            // 6) Collect tên service để đẩy vào Stripe description
            $serviceNames[] = Service::find($item['service_id'])->name ?? 'Unknown';
        });


        // 13. Tạo Stripe Checkout Session cho Afterpay/Clearpay
        Stripe::setApiKey(Tenant::current()->privateKeyStripe);
        $frontendSuccess = rtrim($v['success_url'], '/');
        $frontendCancel  = rtrim($v['cancel_url'], '/');
        $session = StripeSession::create([
            'payment_method_types' => ['afterpay_clearpay'],
            'line_items'           => [[
                'price_data' => [
                    'currency'     => 'aud',
                    'product_data' => [
                        'name'        => "Booking #{$code}",
                        'description' => implode(', ', $serviceNames),
                    ],
                    'unit_amount'  => (int) round(($depositWithFee + $feeAmount) * 100),
                ],
                'quantity' => 1,
            ]],
            'mode'        => 'payment',
            'success_url' => $frontendSuccess,
            'cancel_url'  => $frontendCancel,
            'expires_at'  => Carbon::now()->addMinutes(60)->getTimestamp(),
            'metadata'    => [
                'order_id' => $booking->id,
                'tenant_id' => $tenantId,
            ],
        ]);

        // 14. Phát sự kiện BookingCreated
        broadcast(new BookingCreated());

        // 15. Lưu Transaction
        Transaction::create([
            'session_id'        => $session->id,
            'payment_intent_id' => $session->payment_intent,
            'order_id'          => $code,
            'amount'            => (int) round($deposit * 100),
            'currency'          => 'aud',
            'status'            => 'pending',
        ]);
        $booking->update(['payment_intent_id' => $session->payment_intent,'checkout_expires_at'     => Carbon::createFromTimestamp($session->expires_at)]);

        // 16. Gửi email payment link
        $salonInfo = $this->getSalonInfo($booking->location_id, $tenantId);
        $emailData = [
            'email'               => $booking->email,
            'customerName'        => "{$booking->first_name} {$booking->last_name}",
            'bookingCode'         => $code,
            'total'              => (int) round(($depositWithFee + $feeAmount) * 100),
            'totalServiceAmount'  => $totalBill,
            'discount'            => $discount,
            'deposit'             => $deposit,
            'custom_deposit'      => $booking->custom_deposit,
            'balance'             => $balance,
            'services'            => $serviceNames,
            'salonName'           => $salonInfo['name'],
            'salonAddress'        => $salonInfo['address'],
            'bookingDateTime'     => $booking->appointment_time->format('Y-m-d H:i'),
            'paymentLink'         => $session->url,
        ];
        $emailInfo = ['status' => 'success', 'message' => 'Email sent successfully.'];
        $shouldSend = $v['send_email'] ?? true;
        if ($shouldSend && !empty($v['email'])) {
            try {
                $tenantName = \Eds\EdsPackage\Models\Tenant::current()->name ?? 'Komobook Salon';
                $fromName = $tenantName;
                if (!empty($salonInfo['name'])) {
                    $fromName = $tenantName . '-' . $salonInfo['name'];
                }
                Mail::send('emails.paymentLink', $emailData, function ($msg) use ($emailData, $fromName) {
                    $msg->to([$emailData['email'] => $emailData['customerName']])
                        ->subject('Your Salon Booking Payment Link')
                        ->from('monica@komobook.com', $fromName);
                });
            } catch (\Throwable $th) {
                Log::error('email_sending_error_create_afterpay_link', [
                    'message' => $th->getMessage(),
                    'trace' => $th->getTraceAsString(),
                ]);
            }
        } else {
            $emailInfo = ['status' => 'skipped', 'message' => 'Email sending was skipped.'];
        }

        // 17. Trả về response
        return response()->json([
            'booking'      => $booking,
            'checkout_url' => $session->url,
            'session_id'   => $session->id,
            'email_info'   => $emailInfo,
        ], 201);
    }


    public function resendPaymentLink(Request $request)
    {
        try {
            // 1. Validate
            $request->validate([
                'booking_id'  => 'required|uuid|exists:bookings,id',
                'amount'      => 'nullable|numeric|min:0',
                'success_url' => 'nullable|url',
                'cancel_url'  => 'nullable|url',
                'send_email'  => 'nullable|boolean',
            ]);

            // 2. Lấy booking và context tenant
            Tenant::find($request->header('X-Tenant-ID'))?->makeCurrent();
            $booking = Booking::findOrFail($request->booking_id);
            if ($booking->payment_status === 'Expired') {
                $booking->update([
                    'payment_status' => 'WaitingPayment',
                ]);
                ServiceBooking::where('booking_id', $booking->id)
                ->where('status_request', 'Expired')
                ->update(['status_request' => 'WaitingPayment']);
            }
            // 3. Tính toán lại deposit và các thông số liên quan
            $oldFee            = $booking->fee_amount ?? 0;
            $oldDepositWithFee = $booking->deposit_amount;
            $oldBaseDeposit    = $oldDepositWithFee - $oldFee;
            $feePercent        = Tenant::current()->stripe_card_fee ?? 0;

            // Tổng giá gốc các dịch vụ (không bao gồm Rejected)
            $services     = ServiceBooking::where('booking_id', $booking->id)
                ->where('status_request', '!=', 'Rejected')
                ->get();
            $sumOriginal  = $services->sum('price');

            // Lấy baseDeposit mới (FE truyền lên hoặc giữ nguyên)
            $baseDeposit = $request->input('amount', $oldBaseDeposit);
            // Không để vượt tổngAfterDiscount
            $discount = $booking->discount ?? 0;
            $totalAfterDiscount = max(0, $sumOriginal - $discount);
            $baseDeposit = min($baseDeposit, $totalAfterDiscount);

            // Tính fee mới và tổng deposit mới
            $newFeeAmount      = round($baseDeposit * ($feePercent / 100), 2);
            $newDepositWithFee = $baseDeposit;

            // Tính phần còn lại của dịch vụ
            $serviceRemaining = $totalAfterDiscount - $baseDeposit;
            $newTotalBill     = $serviceRemaining + $newDepositWithFee;
            $newBalance       = $serviceRemaining;

            // 4. Cập nhật trong transaction: Booking và ServiceBooking
            DB::transaction(function () use (
                $booking,
                $services,
                $discount,
                $baseDeposit,
                $newFeeAmount,
                $newDepositWithFee,
                $newTotalBill,
                $newBalance,
                $totalAfterDiscount
            ) {
                // A) Update Booking
                $booking->update([
                    'deposit_amount' => $newDepositWithFee,
                    'fee_amount'     => $newFeeAmount,
                    // 'total_bill'     => $newTotalBill,
                     'balance'        => $newBalance,
                    'payment_method' => 'stripe',
                    'payment_status' => 'WaitingPayment',
                ]);

                // B) Tính tỷ lệ discount và deposit cho mỗi service (không tính lại discount)
                $sumOriginal        = $services->sum('price');
                $discountRatio      = $sumOriginal > 0 ? $discount / $sumOriginal : 0;
                $totalAfterDiscount = max(0, $sumOriginal - $discount);
                $depositRatio       = $totalAfterDiscount > 0
                    ? $baseDeposit / $totalAfterDiscount
                    : 0;

                // C) Cập nhật từng ServiceBooking
                $cumulative = 0;
                foreach ($services as $i => $s) {
                    // Sử dụng subtotal_after_discount đã có sẵn
                    $subtotalAfterDisc = $s->subtotal_after_discount;
                    $depositAmount     = round($subtotalAfterDisc * $depositRatio, 2);

                    // Phần tử cuối cùng: gán bù để tránh sai lệch rounding
                    if ($i === $services->count() - 1) {
                        $depositAmount = $baseDeposit - $cumulative;
                    }
                    $cumulative += $depositAmount;

                    $s->update([
                        'deposit_ratio'           => $depositRatio,
                        'deposit_amount'          => $depositAmount,
                        // Không update discount_amount và subtotal_after_discount vì đã có sẵn
                    ]);
                }
            });

            // 5. Tạo Stripe Session mới
            Stripe::setApiKey(Tenant::current()->privateKeyStripe);
            $stripeAmount   = (int) round(($newDepositWithFee + $newFeeAmount)* 100);
            $frontendSuccess = $request->input('success_url')
                ? rtrim($request->success_url, '/')
                : url('/payment-success');
            $frontendCancel  = $request->input('cancel_url')
                ? rtrim($request->cancel_url, '/')
                : url('/payment-cancel');

            // Chuẩn bị mô tả dịch vụ và salon info
            $serviceNames = ServiceBooking::where('booking_id', $booking->id)
                ->pluck('service_id')
                ->map(fn($id) => Service::find($id)?->name ?? 'Unknown')
                ->toArray();
            $salonInfo = $this->getSalonInfo($booking->location_id, Tenant::current()->id);

            $session = StripeSession::create([
                'payment_method_types' => ['card'],
                'line_items' => [[
                    'price_data' => [
                        'currency'     => 'aud',
                        'product_data' => [
                            'name'        => "Booking #{$booking->booking_code}",
                            'description' => implode(', ', $serviceNames),
                        ],
                        'unit_amount'  => $stripeAmount,
                    ],
                    'quantity' => 1,
                ]],
                'mode'        => 'payment',
                'success_url' => $frontendSuccess,
                'cancel_url'  => $frontendCancel,
                'expires_at'  => Carbon::now()->addMinutes(60)->getTimestamp(),
                'metadata'    => [
                    'order_id'  => $booking->id,
                    'tenant_id' => Tenant::current()->id,
                ],
            ]);

            // 6. Gửi email (nếu yêu cầu)
            $emailInfo = ['status' => 'skipped', 'message' => 'Email sending was skipped.'];
            if ($request->boolean('send_email', true) && !empty($booking->email)) {
                $emailData = [
                    'email' => $booking->email,
                    'customerName' => "{$booking->first_name} {$booking->last_name}",
                    'bookingCode' => $booking->booking_code,
                    'total' => $stripeAmount,
                    'totalServiceAmount' => $totalAfterDiscount,
                    'discount' => $booking->discount,
                    'deposit' => $baseDeposit,
                    'custom_deposit' => $booking->custom_deposit,
                    'balance' => $newBalance,
                    'services' => $serviceNames,
                    'salonName' => $salonInfo['name'],
                    'salonAddress' => $salonInfo['address'],
                    'bookingDateTime' => $booking->appointment_time->format('Y-m-d H:i'),
                    'paymentLink' => $session->url,
                ];
                try {
                    $tenantName = \Eds\EdsPackage\Models\Tenant::current()->name ?? 'Komobook Salon';
                    $fromName = $tenantName;
                    if (!empty($salonInfo['name'])) {
                        $fromName = $tenantName . '-' . $salonInfo['name'];
                    }
                    Mail::send('emails.resentpaymentLink', $emailData, function ($msg) use ($emailData, $fromName) {
                        $msg->to($emailData['email'])
                            ->subject('Your Resent Payment Link')
                            ->from('monica@komobook.com', $fromName);
                    });
                    $emailInfo = ['status' => 'success', 'message' => 'Email resent successfully.'];
                } catch (\Throwable $th) {
                    Log::error('email_sending_error_resend_payment_link', [
                        'message' => $th->getMessage(),
                        'trace' => $th->getTraceAsString(),
                    ]);
                    $emailInfo = ['status' => 'failed', 'message' => 'Link regenerated, but failed to resend email.'];
                }
            }

            // 7. Lưu transaction và cập nhật booking lại session_id
            Transaction::create([
                'session_id'        => $session->id,
                'payment_intent_id' => $session->payment_intent,
                'order_id'          => $booking->id,
                'amount'            => $stripeAmount,
                'currency'          => 'aud',
                'status'            => 'pending',
            ]);
            $booking->update(
                ['payment_intent_id' => $session->payment_intent,  
                'checkout_expires_at'   => Carbon::createFromTimestamp($session->expires_at),
                'payment_status'        => 'WaitingPayment']);

                $emailInfo = ['status' => 'success', 'message' => 'Email sent successfully.'];
                return response()->json([
                'success'      => true,
                'checkout_url' => $session->url,
                'session_id'   => $session->id,
                'email_info'   => $emailInfo,
            ]);
        } catch (\Throwable $th) {
            Log::error('resend_payment_link_error', ['exception' => $th]);
            return response()->json([
                'success' => false,
                'error'   => $th->getMessage(),
            ], 500);
        }
    }

    public function resendPaymentLinkAfterPay(Request $request)
    {
        try {
            // 1. Validate
            $request->validate([
                'booking_id'  => 'required|uuid|exists:bookings,id',
                'amount'      => 'nullable|numeric|min:0',
                'success_url' => 'nullable|url',
                'cancel_url'  => 'nullable|url',
                'send_email'  => 'nullable|boolean',
            ]);

            // 2. Set tenant context và lấy booking
            Tenant::find($request->header('X-Tenant-ID'))?->makeCurrent();
            $booking = Booking::findOrFail($request->booking_id);
            if ($booking->payment_status === 'Expired') {
                $booking->update([
                    'payment_status' => 'WaitingPayment',
                ]);
                ServiceBooking::where('booking_id', $booking->id)
                ->where('status_request', 'Expired')
                ->update(['status_request' => 'WaitingPayment']);
            }
            // 3. Tính toán lại deposit & balance
            $oldFee             = $booking->stripe_afterpay_fee ?? 0;
            $oldDepositWithFee  = $booking->deposit_amount;
            $oldBaseDeposit     = $oldDepositWithFee - $oldFee;
            $feePercent         = Tenant::current()->stripe_afterpay_fee ?? 0;

            // A) Lấy tất cả service không bị Rejected
            $services = ServiceBooking::where('booking_id', $booking->id)
                ->where('status_request', '!=', 'Rejected')
                ->get();
            $sumOriginal = $services->sum('price');
            $discount    = $booking->discount ?? 0;
            $totalAfterDiscount = max(0, $sumOriginal - $discount);

            // B) Base deposit mới từ request hoặc giữ nguyên, clamp vào totalAfterDiscount
            $baseDeposit = $request->input('amount', $oldBaseDeposit);
            $baseDeposit = min($baseDeposit, $totalAfterDiscount);

            // C) Tính fee mới và tổng deposit mới
            $newFeeAmount      = round($baseDeposit * ($feePercent / 100), 2);
            $newDepositWithFee = $baseDeposit;

            // D) Tính phần còn lại, tổng bill và balance
            $serviceRemaining = $totalAfterDiscount - $baseDeposit;
            $newTotalBill     = $serviceRemaining + $newDepositWithFee;
            $newBalance       = $serviceRemaining;

            // 4. Transaction: cập nhật Booking và ServiceBooking
            DB::transaction(function () use (
                $booking,
                $services,
                $discount,
                $baseDeposit,
                $newFeeAmount,
                $newDepositWithFee,
                $newTotalBill,
                $newBalance
            ) {
                // A) Update Booking
                $booking->update([
                    'deposit_amount' => $newDepositWithFee,
                    'fee_amount'     => $newFeeAmount,
                    // 'total_bill'     => $newTotalBill,
                     'balance'        => $newBalance,
                    'payment_method' => 'stripeAfterpayLink',
                    'payment_status' => 'WaitingPayment',
                ]);

                // B) Tính lại ratios
                $sumOriginal        = $services->sum('price');
                $discountRatio      = $sumOriginal > 0 ? $discount / $sumOriginal : 0;
                $totalAfterDiscount = max(0, $sumOriginal - $discount);
                $depositRatio       = $totalAfterDiscount > 0
                    ? $baseDeposit / $totalAfterDiscount
                    : 0;

                // C) Cập nhật từng ServiceBooking
                $cumulative = 0;
                foreach ($services as $i => $s) {
                    $price             = (float) $s->price;
                    $serviceDiscount   = round($price * $discountRatio, 2);
                    $subtotalAfterDisc = $price - $serviceDiscount;
                    $depositAmount     = round($subtotalAfterDisc * $depositRatio, 2);

                    // Phần tử cuối cùng: điều chỉnh để tổng deposit đúng
                    if ($i === $services->count() - 1) {
                        $depositAmount = $baseDeposit - $cumulative;
                    }
                    $cumulative += $depositAmount;

                    $s->update([
                        // 'discount_amount'         => $serviceDiscount,
                        // 'subtotal_after_discount' => $subtotalAfterDisc,
                        'deposit_ratio'           => $depositRatio,
                        'deposit_amount'          => $depositAmount,
                    ]);
                }
            });

            // 5. Tạo Stripe Session mới (Afterpay)
            Stripe::setApiKey(Tenant::current()->privateKeyStripe);
            $stripeAmount   = (int) round(($newDepositWithFee + $newFeeAmount)* 100);
            $frontendSuccess = $request->input('success_url')
                ? rtrim($request->success_url, '/')
                : url('/payment-success');
            $frontendCancel  = $request->input('cancel_url')
                ? rtrim($request->cancel_url, '/')
                : url('/payment-cancel');

            // Chuẩn bị mô tả dịch vụ và salon info
            $serviceNames = ServiceBooking::where('booking_id', $booking->id)
                ->pluck('service_id')
                ->map(fn($id) => Service::find($id)?->name ?? 'Unknown')
                ->toArray();
            $salonInfo = $this->getSalonInfo($booking->location_id, Tenant::current()->id);

            $session = StripeSession::create([
                'payment_method_types' => ['afterpay_clearpay'],
                'line_items' => [[
                    'price_data' => [
                        'currency'     => 'aud',
                        'product_data' => [
                            'name'        => "Booking #{$booking->booking_code}",
                            'description' => implode(', ', $serviceNames),
                        ],
                        'unit_amount'  => $stripeAmount,
                    ],
                    'quantity' => 1,
                ]],
                'mode'        => 'payment',
                'success_url' => $frontendSuccess,
                'cancel_url'  => $frontendCancel,
                'expires_at'  => Carbon::now()->addMinutes(60)->getTimestamp(),
                'metadata'    => [
                    'order_id'  => $booking->id,
                    'tenant_id' => Tenant::current()->id,
                ],
            ]);

            // 6. Gửi email lại link (nếu cần)
            $emailInfo = ['status' => 'skipped', 'message' => 'Email sending was skipped.'];
            if ($request->boolean('send_email', true) && !empty($booking->email)) {
                $emailData = [
                    'email' => $booking->email,
                    'customerName' => "{$booking->first_name} {$booking->last_name}",
                    'bookingCode' => $booking->booking_code,
                    'total' => $stripeAmount,
                    'totalServiceAmount' => $totalAfterDiscount,
                    'discount' => $booking->discount,
                    'deposit' => $baseDeposit,
                    'custom_deposit' => $booking->custom_deposit,
                    'balance' => $newBalance,
                    'services' => $serviceNames,
                    'salonName' => $salonInfo['name'],
                    'salonAddress' => $salonInfo['address'],
                    'bookingDateTime' => $booking->appointment_time->format('Y-m-d H:i'),
                    'paymentLink' => $session->url,
                ];
                try {
                    $tenantName = \Eds\EdsPackage\Models\Tenant::current()->name ?? 'Komobook Salon';
                    $fromName = $tenantName;
                    if (!empty($salonInfo['name'])) {
                        $fromName = $tenantName . '-' . $salonInfo['name'];
                    }
                    Mail::send('emails.resentpaymentLink', $emailData, function ($msg) use ($emailData, $fromName) {
                        $msg->to($emailData['email'])
                            ->subject('Your Resent Payment Link (Afterpay)')
                            ->from('monica@komobook.com', $fromName);
                    });
                    $emailInfo = ['status' => 'success', 'message' => 'Email resent successfully.'];
                } catch (\Throwable $th) {
                    Log::error('email_sending_error_resend_afterpay_link', [
                        'message' => $th->getMessage(),
                        'trace' => $th->getTraceAsString(),
                    ]);
                    $emailInfo = ['status' => 'failed', 'message' => 'Link regenerated, but failed to resend email.'];
                }
            }

            // 7. Lưu transaction mới và cập nhật booking.session_id
            Transaction::create([
                'session_id'        => $session->id,
                'payment_intent_id' => $session->payment_intent,
                'order_id'          => $booking->booking_code,
                'amount'            => $stripeAmount,
                'currency'          => 'aud',
                'status'            => 'pending',
            ]);
            $booking->update([
                'payment_intent_id' => $session->payment_intent,
                'checkout_expires_at'   => Carbon::createFromTimestamp($session->expires_at),
                'payment_status'        => 'WaitingPayment']);

            $emailInfo = ['status' => 'success', 'message' => 'Email sent successfully.'];
            return response()->json([
                'success'      => true,
                'checkout_url' => $session->url,
                'session_id'   => $session->id,
                'email_info'   => $emailInfo,
            ]);

        } catch (\Throwable $th) {
            Log::error('resend_payment_link_error', ['exception' => $th]);
            return response()->json([
                'success' => false,
                'error'   => $th->getMessage(),
            ], 500);
        }
    }



     public function handleWebhook(Request $request)
    {
        // 1) Lấy payload & Stripe-Signature header
        $payload   = $request->getContent();
        $sigHeader = $request->header('Stripe-Signature');

        // 2) Lấy tenant_id từ metadata (nếu có)
        $data      = json_decode($payload, true);
        $tenantId  = $data['data']['object']['metadata']['tenant_id'] ?? null;

        if (! $tenantId || ! $tenant = Tenant::find($tenantId)) {
            Log::error('Stripe Webhook: invalid tenant_id', ['tenant_id' => $tenantId]);
            // Trả 200 để Stripe không retry với case tenant không tồn tại
            return response()->json(['error' => 'Invalid tenant'], 200);
        }

        // 3) Khởi tạo Stripe và secret cho webhook
        $tenant->makeCurrent();
        Stripe::setApiKey($tenant->privateKeyStripe);
        $endpointSecret = $tenant->privateKeyStripeWebHook;

        // 4) Xác thực signature
        try {
            $event = Webhook::constructEvent($payload, $sigHeader, $endpointSecret);
        } catch (\Exception $e) {
            Log::error('Stripe Webhook signature error: ' . $e->getMessage());
            return response()->json(['error' => 'Invalid signature'], 400);
        }

        // 5) Dispatch xử lý theo loại event
        switch ($event->type) {

            // Thanh toán thành công
            case 'checkout.session.completed':
                $session = $event->data->object;
                $orderId = $session->metadata['order_id'] ?? null;

                if ($orderId && $booking = Booking::find($orderId)) {
                    // 1) Retrieve PaymentIntent với detail
                    $paymentIntentId = $session->payment_intent;
                    $pi = PaymentIntent::retrieve($paymentIntentId, [
                        'expand' => ['payment_method_details']
                    ]);

                    // 2) Lấy loại thanh toán thật sự
                    $methodType = $pi->payment_method_details->type ?? 'card'; // "card" hoặc "afterpay_clearpay"

                    // 3) Map sang giá trị bạn muốn lưu
                 

                    // 4) Cập nhật booking
                    $booking->update([
                        'payment_status'    => 'Paid',
                      //  'payment_method'    => $paymentMethod,
                        'payment_intent_id' => $paymentIntentId,
                    ]);
                    
                    ServiceBooking::where('booking_id', $booking->id)
                        ->where('status_request', '!=', 'Rejected')
                        ->where('status_request', '!=', 'Undentified')
                        ->update(['status_request' => 'Pending']);

                    Log::info("Booking {$orderId} marked as Paid by Stripe webhook with payment method: {$paymentMethod}");
                }
                break;

            // Phiên Checkout hết hạn
            case 'checkout.session.expired':
                $session = $event->data->object;
                $orderId = $session->metadata['order_id'] ?? null;

                if ($orderId && $booking = Booking::find($orderId)) {
                    // Chỉ chuyển về Expired nếu đang ở WaitingPayment
                    ServiceBooking::where('booking_id', $booking->id)
                        ->where('status_request', 'WaitingPayment')
                        ->update(['status_request' => 'Expired']);
                    Log::info("Booking {$orderId} marked as Expired by Stripe webhook.");
                }
                break;

            // Các event khác (nếu cần)
            default:
                Log::debug("Unhandled Stripe event: {$event->type}");
                break;
        }

        // 6) Trả về 200 để Stripe biết đã nhận và không retry
        return response()->json(['received' => true], 200);
    }


    public function getBookingTransactions(Request $request)
    {
        try {
            $tenantId = $request->header('X-Tenant-ID');

            // Số bản ghi trên mỗi trang (mặc định 15 nếu không truyền)
            $perPage = intval($request->input('per_page', 15));

            $query = Booking::query()
                ->withoutGlobalScope(\App\Models\Scopes\TenantScope::class)
                ->leftJoin('transactions', 'bookings.payment_intent_id', '=', 'transactions.payment_intent_id')
                ->where('bookings.tenant_id', $tenantId)
                ->select([
                    'bookings.booking_code',
                    DB::raw("CONCAT(bookings.first_name, ' ', bookings.last_name) AS customer_name"),
                    'transactions.amount',
                    'bookings.deposit_amount',
                    'bookings.balance',
                    'bookings.total_bill',
                    'bookings.location_id',
                    'bookings.created_at AS booking_created_at', // alias ngày tạo
                    'bookings.appointment_time',
                    'bookings.payment_status',
                    'bookings.payment_method',
                ]);

            // 1) Lọc theo khoảng created_at (ngày tạo booking)
            if ($request->filled('created_start') && $request->filled('created_end')) {
                $query->whereBetween('bookings.created_at', [
                    $request->input('created_start') . ' 00:00:00',
                    $request->input('created_end')   . ' 23:59:59',
                ]);
            }

            // 2) Lọc theo location_id (nếu có)
            if ($request->filled('location_id')) {
                $query->where('bookings.location_id', $request->input('location_id'));
            }

            // 3) Lọc theo customer_name (tìm tổng hợp first + last)
            if ($request->filled('customer_name')) {
                $query->where(
                    DB::raw("CONCAT(bookings.first_name, ' ', bookings.last_name)"),
                    'like',
                    '%' . $request->input('customer_name') . '%'
                );
            }

            // 4) Lọc theo booking_code (exact match)
            if ($request->filled('booking_code')) {
                $query->where('bookings.booking_code', $request->input('booking_code'));
            }

            // 5) Lọc theo payment_status (nếu có)
            if ($request->filled('payment_status')) {
                $query->where('bookings.payment_status', $request->input('payment_status'));
            }

            // 6) Sắp xếp theo created_at mới nhất
            $query->orderBy('bookings.created_at', 'desc');

            // 7) Phân trang
            $paginated = $query->paginate($perPage);

            return response()->json($paginated);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'error'   => $e->getMessage(),
            ]);
        }
    }


    /**
     * Lấy tổng hợp thống kê booking và payment
     */
    public function getBookingSummary(Request $request)
    {
        try {
            $query = Booking::query()
                ->leftJoin('transactions', 'bookings.payment_intent_id', '=', 'transactions.payment_intent_id');

            // Lọc theo khoảng thời gian nếu có
            if ($request->has('start_date') && $request->has('end_date')) {
                $query->whereBetween('bookings.appointment_time', [
                    $request->start_date,
                    $request->end_date
                ]);
            }

            $summary = $query->selectRaw('
                 COUNT(bookings.id) AS total_bookings,
                 SUM(CASE WHEN bookings.payment_status = "Paid" THEN 1 ELSE 0 END) AS paid_bookings,
                 SUM(CASE WHEN bookings.payment_status = "Pending" THEN 1 ELSE 0 END) AS pending_bookings,
                 SUM(COALESCE(transactions.amount, 0)) / 100 AS total_revenue,
                 SUM(bookings.deposit_amount) AS total_deposits
             ')->first();

            return response()->json([
                'data' => $summary
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ]);
        }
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
                \Log::warning('No service booking found for voucher creation', [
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
                \Log::info('Auto vouchers created for booking', [
                    'booking_id' => $booking->id,
                    'vouchers_count' => count($vouchers),
                    'treatment_date' => $treatmentDate,
                ]);

                return $vouchers;
            }

            return null;
        } catch (\Exception $e) {
            \Log::error('Failed to create auto vouchers for booking', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
            return null;
        }
    }

    /**
     * Tạo Touch-up voucher ($30) - 3 tháng
     */
    private function createTouchupVoucher(Booking $booking, $treatmentDate): ?\App\Models\Voucher
    {
        try {
            $voucher = \App\Models\Voucher::create([
                'id' => \Illuminate\Support\Str::uuid(),
                'voucher_code' => $this->generateTouchupVoucherCode($booking),
                'voucher_apply_rule' => 'T', // Touch-up services
                'value' => 30.00,
                'start_date' => $treatmentDate,
                'end_date' => $treatmentDate->copy()->addMonths(3),
                'duration' => 90, // 3 tháng
                'is_used' => false,
                'is_sent' => false,
                'tenant_id' => $booking->tenant_id,
            ]);

            // Tạo booking voucher
            \App\Models\BookingVoucher::create([
                'id' => \Illuminate\Support\Str::uuid(),
                'booking_id' => $booking->id,
                'voucher_id' => $voucher->id,
                'customer_id' => $booking->id,
                'tenant_id' => $booking->tenant_id,
            ]);

            \Log::info('Touch-up voucher created', [
                'booking_id' => $booking->id,
                'voucher_code' => $voucher->voucher_code,
                'treatment_date' => $treatmentDate,
                'expiry_date' => $voucher->end_date,
            ]);

            return $voucher;
        } catch (\Exception $e) {
            \Log::error('Failed to create touch-up voucher', [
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
     * Tạo Treatment voucher ($50) - 2 tháng
     */
    private function createTreatmentVoucher(Booking $booking, $treatmentDate): ?\App\Models\Voucher
    {
        try {
            $voucher = \App\Models\Voucher::create([
                'id' => \Illuminate\Support\Str::uuid(),
                'voucher_code' => $this->generateTreatmentVoucherCode($booking),
                'voucher_apply_rule' => 'A', // All services
                'value' => 50.00,
                'start_date' => $treatmentDate,
                'end_date' => $treatmentDate->copy()->addMonths(3),
                'duration' => 60, // 2 tháng
                'is_used' => false,
                'is_sent' => false,
                'tenant_id' => $booking->tenant_id,
            ]);

            // Tạo booking voucher
            \App\Models\BookingVoucher::create([
                'id' => \Illuminate\Support\Str::uuid(),
                'booking_id' => $booking->id,
                'voucher_id' => $voucher->id,
                'customer_id' => $booking->id,
                'tenant_id' => $booking->tenant_id,
            ]);

            \Log::info('Treatment voucher created', [
                'booking_id' => $booking->id,
                'voucher_code' => $voucher->voucher_code,
                'treatment_date' => $treatmentDate,
                'expiry_date' => $voucher->end_date,
            ]);

            return $voucher;
        } catch (\Exception $e) {
            \Log::error('Failed to create treatment voucher', [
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
}
