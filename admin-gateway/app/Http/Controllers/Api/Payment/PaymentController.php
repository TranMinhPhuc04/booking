<?php

namespace App\Http\Controllers\Api\Payment;

use App\Http\Controllers\Controller;
use App\Services\NinePayGateway;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    protected $ninePayGateway;

    public function __construct(NinePayGateway $ninePayGateway)
    {
        $this->ninePayGateway = $ninePayGateway;
    }

    /**
     * Tạo link thanh toán 9Pay
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse|\Illuminate\Http\RedirectResponse
     */
    public function create(Request $request)
    {
        try {
            // Validate request
            $validated = $request->validate([
                'invoice_no' => 'required|string|max:30', // invoice_no theo tài liệu 9Pay
                'amount' => 'required|integer|min:10000|max:200000000', // 10,000 - 200,000,000 VND
                'description' => 'nullable|string|max:255',
                'method' => 'nullable|string|in:CREDIT_CARD',
                'currency' => 'nullable|string|in:VND,USD,EUR,GBP,CNY,JPY',
                'lang' => 'nullable|string|in:vi,en',
                'bank_code' => 'nullable|string',
                'profile_id' => 'nullable|integer',
                'is_customer_pay_fee' => 'nullable|integer|in:0,1',
                'card_origin_allow' => 'nullable|integer|in:0,1,2',
                'card_brand_allow' => 'nullable|string',
                'bin_allow' => 'nullable|string',
            ]);

            $invoiceNo = $validated['invoice_no'];
            $amount = $validated['amount'];
            $description = $validated['description'] ?? "Thanh toán đơn hàng #{$invoiceNo}";

            $options = [];
            if (isset($validated['lang'])) {
                $options['lang'] = $validated['lang'];
            }
            if (isset($validated['method'])) {
                $options['method'] = $validated['method'];
            }
            if (isset($validated['currency'])) {
                $options['currency'] = $validated['currency'];
            }
            if (isset($validated['bank_code'])) {
                $options['bank_code'] = $validated['bank_code'];
            }
            if (isset($validated['profile_id'])) {
                $options['profile_id'] = $validated['profile_id'];
            }
            if (isset($validated['is_customer_pay_fee'])) {
                $options['is_customer_pay_fee'] = $validated['is_customer_pay_fee'];
            }
            if (isset($validated['card_origin_allow'])) {
                $options['card_origin_allow'] = $validated['card_origin_allow'];
            }
            if (isset($validated['card_brand_allow'])) {
                $options['card_brand_allow'] = $validated['card_brand_allow'];
            }
            if (isset($validated['bin_allow'])) {
                $options['bin_allow'] = $validated['bin_allow'];
            }

            // Tạo link thanh toán
            $redirectUrl = $this->ninePayGateway->createPayment(
                $invoiceNo,
                $amount,
                $description,
                $options
            );

            // Nếu request là AJAX, trả về JSON
            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'data' => [
                        'redirect_url' => $redirectUrl,
                        'invoice_no' => $invoiceNo,
                    ],
                ]);
            }

            // Nếu không, redirect trực tiếp
            return redirect($redirectUrl);

        } catch (\Exception $e) {
            Log::channel('9pay')->error('Payment Create Error', [
                'error' => $e->getMessage(),
                'request' => $request->all(),
            ]);

            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Lỗi khi tạo link thanh toán: ' . $e->getMessage(),
                ], 400);
            }

            return redirect()->back()->with('error', 'Lỗi khi tạo link thanh toán: ' . $e->getMessage());
        }
    }

    /**
     * Callback khi người dùng quay lại từ 9Pay
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse|\Illuminate\View\View
     */
    public function return(Request $request)
    {
        try {
            $data = $request->all();

            Log::channel('9pay')->info('9Pay Return Callback', $data);

            // Verify checksum
            $isValid = $this->ninePayGateway->verifyChecksum($data);

            if (!$isValid) {
                Log::channel('9pay')->warning('9Pay Return: Invalid checksum', $data);
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid checksum',
                ], 400);
            }

            // Xử lý kết quả thanh toán
            $orderId = $data['orderId'] ?? null;
            $status = $data['status'] ?? null;
            $amount = $data['amount'] ?? null;

            // TODO: Cập nhật trạng thái đơn hàng trong database
            // Example:
            // $booking = Booking::where('order_id', $orderId)->first();
            // if ($booking) {
            //     $booking->update([
            //         'payment_status' => $status === 'SUCCESS' ? 'paid' : 'failed',
            //         'payment_amount' => $amount,
            //     ]);
            // }

            // Nếu request là AJAX
            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'data' => $data,
                ]);
            }

            // Nếu không, trả về view
            return view('payment.return', [
                'success' => $status === 'SUCCESS',
                'data' => $data,
            ]);

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Return Error', [
                'error' => $e->getMessage(),
                'request' => $request->all(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Lỗi xử lý callback: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Webhook nhận thông báo từ 9Pay
     * 
     * @param Request $request
     * @return \Illuminate\Http\Response
     */
    public function webhook(Request $request)
    {
        try {
            $data = $request->all();

            Log::channel('9pay')->info('9Pay Webhook Received', $data);

            // Xử lý webhook
            $result = $this->ninePayGateway->handleWebhook($data);

            if (!$result['success']) {
                Log::channel('9pay')->error('9Pay Webhook: Invalid checksum', $data);
                return response('Invalid checksum', 400);
            }

            $webhookData = $result['data'];
            $orderId = $webhookData['orderId'] ?? null;
            $status = $webhookData['status'] ?? null;
            $amount = $webhookData['amount'] ?? null;

            // TODO: Cập nhật trạng thái đơn hàng trong database
            // Example:
            // $booking = Booking::where('order_id', $orderId)->first();
            // if ($booking) {
            //     $booking->update([
            //         'payment_status' => $status === 'SUCCESS' ? 'paid' : 'failed',
            //         'payment_amount' => $amount,
            //         'paid_at' => now(),
            //     ]);
            // }

            // 9Pay yêu cầu trả về "OK" nếu thành công
            return response('OK', 200);

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Webhook Error', [
                'error' => $e->getMessage(),
                'request' => $request->all(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response('Error: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Tra cứu trạng thái đơn hàng
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function query(Request $request)
    {
        try {
            $validated = $request->validate([
                'order_id' => 'required|string',
            ]);

            $result = $this->ninePayGateway->queryOrder($validated['order_id']);

            return response()->json([
                'success' => true,
                'data' => $result,
            ]);

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Query Error', [
                'error' => $e->getMessage(),
                'request' => $request->all(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Lỗi tra cứu đơn hàng: ' . $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Test connection - Kiểm tra kết nối đến 9Pay API
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function testConnection(Request $request)
    {
        try {
            $endpoint = config('ninepay.endpoint');
            $testUrl = $endpoint . '/create';
            
            // Test DNS resolution
            $host = parse_url($endpoint, PHP_URL_HOST);
            $dnsCheck = @gethostbyname($host);
            
            $connectionTest = [
                'endpoint' => $endpoint,
                'test_url' => $testUrl,
                'host' => $host,
                'dns_resolution' => $dnsCheck !== $host ? 'OK' : 'FAILED',
                'resolved_ip' => $dnsCheck !== $host ? $dnsCheck : 'N/A',
            ];
            
            // Test HTTP connection (nếu DNS OK)
            if ($dnsCheck !== $host) {
                try {
                    $testResponse = Http::timeout(5)
                        ->withHeaders([
                            'Content-Type' => 'application/json',
                        ])
                        ->get($endpoint);
                    
                    $connectionTest['http_connection'] = 'OK';
                    $connectionTest['http_status'] = $testResponse->status();
                } catch (\Exception $e) {
                    $connectionTest['http_connection'] = 'FAILED';
                    $connectionTest['http_error'] = $e->getMessage();
                }
            } else {
                $connectionTest['http_connection'] = 'SKIPPED (DNS failed)';
            }
            
            return response()->json([
                'success' => true,
                'message' => 'Connection test completed',
                'data' => $connectionTest,
            ], 200);
            
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Connection test failed',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Test endpoint - Tạo thanh toán test
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse|\Illuminate\Http\RedirectResponse
     */
    public function test(Request $request)
    {
        try {
            // Kiểm tra config
            $merchantKey = config('ninepay.merchant_key');
            $checksumKey = config('ninepay.checksum_key');
            $endpoint = config('ninepay.endpoint');
            $returnUrl = config('ninepay.return_url');
            $notifyUrl = config('ninepay.notify_url');

            $configStatus = [
                'merchant_key' => !empty($merchantKey) ? 'OK' : 'MISSING',
                'checksum_key' => !empty($checksumKey) ? 'OK' : 'MISSING',
                'endpoint' => $endpoint ?? 'MISSING',
                'return_url' => $returnUrl ?? 'MISSING',
                'notify_url' => $notifyUrl ?? 'MISSING',
            ];

            // Nếu request là AJAX hoặc có query param ?json=1, trả về JSON
            $returnJson = $request->expectsJson() || $request->wantsJson() || $request->has('json');

            $invoiceNo = uniqid('TEST_');
            $amount = 10000; // 10.000 VND để test
            $description = "Test thanh toán 9Pay đơn hàng #{$invoiceNo}";

            Log::channel('9pay')->info('9Pay Test Request', [
                'invoice_no' => $invoiceNo,
                'amount' => $amount,
                'config_status' => $configStatus,
            ]);

            // Tạo link thanh toán
            $redirectUrl = $this->ninePayGateway->createPayment(
                $invoiceNo,
                $amount,
                $description,
                [
                    'lang' => 'vi',
                    'method' => 'CREDIT_CARD', // Optional: điều hướng thẳng đến form nhập thẻ
                ]
            );

            Log::channel('9pay')->info('9Pay Test Success', [
                'invoice_no' => $invoiceNo,
                'redirect_url' => $redirectUrl,
            ]);

            // Nếu request là AJAX hoặc có ?json=1, trả về JSON
            if ($returnJson) {
                return response()->json([
                    'success' => true,
                    'message' => 'Test payment created successfully',
                    'data' => [
                        'invoice_no' => $invoiceNo,
                        'amount' => $amount,
                        'description' => $description,
                        'redirect_url' => $redirectUrl,
                        'config_status' => $configStatus,
                    ],
                ], 200);
            }

            // Nếu không, redirect trực tiếp
            return redirect($redirectUrl);

        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::channel('9pay')->error('9Pay Test Validation Error', [
                'errors' => $e->errors(),
            ]);

            if ($request->expectsJson() || $request->wantsJson() || $request->has('json')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $e->errors(),
                ], 422);
            }

            return redirect()->back()->with('error', 'Lỗi validation: ' . json_encode($e->errors()));

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Test Error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);

            // Nếu request là AJAX hoặc có ?json=1, trả về JSON
            if ($request->expectsJson() || $request->wantsJson() || $request->has('json')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Lỗi khi tạo test payment',
                    'error' => $e->getMessage(),
                    'error_type' => get_class($e),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                ], 500);
            }

            return redirect()->back()->with('error', 'Lỗi: ' . $e->getMessage());
        }
    }

    /**
     * Tạo intent payment link với các field từ FE
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function createIntent(Request $request)
    {
        try {
            // Validate request
            $validated = $request->validate([
                'amount' => 'required|integer|min:10000|max:200000000', // 10,000 - 200,000,000 VND (theo yêu cầu 9Pay)
                'orderId' => 'nullable|string|max:255', // nếu FE không truyền -> tự generate booking_code
                'description' => 'nullable|string|max:255',
                'returnUrl' => 'nullable|url', // URL callback khi thanh toán xong
                'notifyUrl' => 'nullable|url', // URL webhook nhận thông báo
                'method' => 'nullable|string|in:QR,CREDIT_CARD', // Phương thức thanh toán
            ], [
                'amount.required' => 'Số tiền là bắt buộc',
                'amount.integer' => 'Số tiền phải là số nguyên',
                'amount.min' => 'Số tiền tối thiểu là 10,000 VND',
                'amount.max' => 'Số tiền tối đa là 200,000,000 VND',
                'orderId.string' => 'Mã đơn hàng phải là chuỗi',
                'orderId.max' => 'Mã đơn hàng không được vượt quá 255 ký tự',
                'returnUrl.url' => 'Return URL không hợp lệ',
                'notifyUrl.url' => 'Notify URL không hợp lệ',
                'method.in' => 'Phương thức thanh toán phải là QR hoặc CREDIT_CARD',
            ]);

            $orderId = $validated['orderId'] ?? $this->generateBookingCode();
            $amount = $validated['amount'];
            $description = $validated['description'] ?? "Thanh toán đơn hàng #{$orderId}";
            
            // 9Pay yêu cầu invoice_no max 30 chars, truncate nếu orderId > 30
            // (NinePayGateway sẽ throw exception nếu > 30)
            $invoiceNo = $orderId;
            if (mb_strlen($orderId) > 30) {
                $invoiceNo = mb_substr($orderId, 0, 30);
                Log::channel('9pay')->warning('9Pay Create Intent: orderId truncated to 30 chars', [
                    'original_order_id' => $orderId,
                    'truncated_invoice_no' => $invoiceNo,
                ]);
            }

            // Build options cho NinePayGateway
            $options = [];

            // Nếu có returnUrl từ FE, dùng nó; nếu không dùng từ config
            if (!empty($validated['returnUrl'])) {
                $options['return_url'] = $validated['returnUrl'];
            }

            // Nếu có notifyUrl từ FE, dùng nó; nếu không dùng từ config
            if (!empty($validated['notifyUrl'])) {
                $options['notify_url'] = $validated['notifyUrl'];
            }

            // Method thanh toán (QR hoặc CREDIT_CARD)
            if (!empty($validated['method'])) {
                $options['method'] = $validated['method'];
            }

            // Tạo link thanh toán qua NinePayGateway
            // Note: NinePayGateway dùng invoice_no, nhưng FE gửi orderId, nên map lại
            $redirectUrl = $this->ninePayGateway->createPayment(
                $invoiceNo, // invoice_no (đã truncate nếu > 30)
                $amount,
                $description,
                $options
            );

            Log::channel('9pay')->info('9Pay Create Intent Payment', [
                'order_id' => $orderId,
                'amount' => $amount,
                'method' => $validated['method'] ?? null,
                'return_url' => $options['return_url'] ?? null,
                'notify_url' => $options['notify_url'] ?? null,
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'redirect_url' => $redirectUrl,
                    'orderId' => $orderId,
                    'amount' => $amount,
                    'description' => $description,
                ],
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::channel('9pay')->error('9Pay Create Intent Validation Error', [
                'errors' => $e->errors(),
                'request' => $request->all(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Create Intent Error', [
                'error' => $e->getMessage(),
                'request' => $request->all(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi tạo intent payment link: ' . $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Generate unique booking code (orderId) giống booking-service
     */
    private function generateBookingCode(): string
    {
        do {
            // sinh 4 byte ngẫu nhiên → 8 ký tự hex => BOOK-XXXXXXXX
            $code = 'BOOK-' . strtoupper(bin2hex(random_bytes(4)));
        } while (Booking::where('booking_code', $code)->exists());

        return $code;
    }
}

