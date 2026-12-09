<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class NinePayGateway
{
    protected $merchantKey;
    protected $checksumKey;
    protected $secretKey;
    protected $endpoint;
    protected $returnUrl;
    protected $notifyUrl;

    public function __construct()
    {
        $this->merchantKey = config('ninepay.merchant_key');
        $this->checksumKey = config('ninepay.checksum_key');
        $this->secretKey = config('ninepay.secret_key');
        $this->endpoint = config('ninepay.endpoint');
        $this->returnUrl = config('ninepay.return_url');
        $this->notifyUrl = config('ninepay.notify_url');
    }

    protected function assertBasicConfig(): void
    {
        if (empty($this->merchantKey)) {
            throw new \Exception('9Pay merchant key is missing. Please check your configuration.');
        }

        if (empty($this->endpoint)) {
            throw new \Exception('9Pay endpoint is missing. Please check your configuration.');
        }
    }

    protected function isPortalEndpoint(): bool
    {
        if (empty($this->endpoint)) {
            return false;
        }

        $host = parse_url($this->endpoint, PHP_URL_HOST) ?: '';

        if (!empty($host) && str_contains($host, 'sand-payment.9pay.vn')) {
            return true;
        }

        return !str_contains($this->endpoint, '/payment/v2');
    }

    protected function buildPortalPaymentUrl(string $invoiceNo, int $amount, string $description, array $options, int $timestamp): array
    {
        if (empty($this->secretKey)) {
            throw new \Exception('9Pay secret key is missing. Please set NINEPAY_SECRET_KEY for portal flow.');
        }

        $baseEndpoint = rtrim($this->endpoint, '/');
        $returnUrl = $options['return_url'] ?? $this->returnUrl;

        if (empty($returnUrl)) {
            throw new \Exception('9Pay return URL is required. Please set NINEPAY_RETURN_URL or pass return_url option.');
        }

        $backUrl = $options['back_url'] ?? $returnUrl;
        $notifyUrl = $options['notify_url'] ?? $this->notifyUrl;

        $payload = [
            'merchantKey' => $this->merchantKey,
            'time' => $timestamp,
            'invoice_no' => $invoiceNo,
            'amount' => $amount,
            'description' => $description,
            'back_url' => $backUrl,
            'return_url' => $returnUrl,
        ];

        if (!empty($notifyUrl)) {
            $payload['notify_url'] = $notifyUrl;
        }

        $optionalKeys = [
            'customer_email',
            'customer_phone',
            'customer_name',
            'customer_address',
        ];

        foreach ($optionalKeys as $key) {
            if (isset($options[$key])) {
                $payload[$key] = $options[$key];
            }
        }

        $baseEncode = base64_encode(json_encode($payload, JSON_UNESCAPED_UNICODE));
        $signatureMessage = $this->buildPortalSignatureMessage($timestamp, $payload);
        $signature = $this->signPortalMessage($signatureMessage);

        $query = http_build_query([
            'baseEncode' => $baseEncode,
            'signature' => $signature,
        ]);

        $url = $baseEndpoint . '/portal?' . $query;

        return [
            'url' => $url,
            'log_payload' => [
                'payload' => $payload,
                'signature_message' => $signatureMessage,
            ],
            'masked_url' => $this->maskQueryParam($url, 'signature'),
        ];
    }

    protected function buildRedirectV2PaymentUrl(string $invoiceNo, int $amount, string $description, array $options, int $timestamp): array
    {
        if (empty($this->checksumKey)) {
            throw new \Exception('9Pay checksum key is missing. Please set NINEPAY_CHECKSUM_KEY for redirect flow.');
        }

        $returnUrl = $options['return_url'] ?? $this->returnUrl;

        if (empty($returnUrl)) {
            throw new \Exception('9Pay return URL is required. Please set NINEPAY_RETURN_URL or pass return_url option.');
        }

        $data = [
            'invoice_no' => $invoiceNo,
            'amount' => $amount,
            'description' => $description,
            'return_url' => $returnUrl,
            'currency' => $options['currency'] ?? 'VND',
            'time' => $timestamp,
            'merchantKey' => $this->merchantKey,
        ];

        $optionalKeys = [
            'lang',
            'method',
            'bank_code',
            'profile_id',
            'is_customer_pay_fee',
            'card_origin_allow',
            'card_brand_allow',
            'bin_allow',
        ];

        foreach ($optionalKeys as $key) {
            if (isset($options[$key])) {
                $data[$key] = $options[$key];
            }
        }

        if (!empty($this->notifyUrl)) {
            $data['notify_url'] = $this->notifyUrl;
        }

        $checksum = $this->generateMerchantSignature($data);
        $dataWithChecksum = $data;
        $dataWithChecksum['checksum'] = $checksum;

        $queryString = http_build_query($dataWithChecksum);
        $separator = str_contains($this->endpoint, '?') ? '&' : '?';
        $url = $this->endpoint . $separator . $queryString;

        return [
            'url' => $url,
            'log_payload' => $data,
            'masked_url' => $this->maskQueryParam($url, 'checksum'),
        ];
    }

    protected function buildPortalSignatureMessage(int $timestamp, array $payload): string
    {
        $method = 'POST';
        $uri = rtrim($this->endpoint, '/') . '/payments/create';
        $canonicalParams = $this->buildCanonicalParams($payload);

        $components = [$method, $uri, (string) $timestamp];

        if ($canonicalParams !== '') {
            $components[] = $canonicalParams;
        }

        return implode("\n", $components);
    }

    protected function buildCanonicalParams(array $params): string
    {
        if (empty($params)) {
            return '';
        }

        ksort($params);

        $pairs = [];
        foreach ($params as $key => $value) {
            if (is_array($value)) {
                $value = json_encode($value, JSON_UNESCAPED_UNICODE);
            }

            $pairs[] = urlencode((string) $key) . '=' . urlencode((string) $value);
        }

        return implode('&', $pairs);
    }

    protected function signPortalMessage(string $message): string
    {
        $signature = hash_hmac('sha256', $message, $this->secretKey, true);

        return base64_encode($signature);
    }

    protected function maskQueryParam(string $url, string $param): string
    {
        $pattern = '/(' . preg_quote($param, '/') . '=)[^&#]*/i';
        $masked = preg_replace($pattern, '$1***', $url);

        return $masked ?? $url;
    }

    /**
     * Tạo link thanh toán 9Pay.
     * - Endpoint sand-payment.* => flow portal (baseEncode + signature, giống sample PHP)
     * - Endpoint /payment/v2 => flow redirect V2 truyền thống (checksum query)
     *
     * @param string $invoiceNo Mã đơn hàng (invoice_no, unique, max 30 chars)
     * @param int $amount Số tiền (VND, min: 10,000, max: 200,000,000)
     * @param string $description Mô tả đơn hàng (max 255 chars)
     * @param array $options Các tùy chọn bổ sung (method, currency, lang, bank_code, etc.)
     * @return string Redirect URL với query parameters
     * @throws \Exception
     */
    public function createPayment(string $invoiceNo, int $amount, string $description, array $options = []): string
    {
        try {
            $this->assertBasicConfig();

            if ($amount < 10000 || $amount > 200000000) {
                throw new \Exception('Amount must be between 10,000 and 200,000,000 VND');
            }

            if (strlen($invoiceNo) > 30) {
                throw new \Exception('Invoice number must be max 30 characters');
            }

            $timestamp = time();
            $normalizedDescription = substr($description, 0, 255);

            $preferredFlow = $options['flow'] ?? null;
            unset($options['flow']);

            if ($preferredFlow === 'portal') {
                $usePortal = true;
            } elseif ($preferredFlow === 'redirect_v2') {
                $usePortal = false;
            } else {
                $usePortal = $this->isPortalEndpoint();
            }

            if ($usePortal) {
                $buildResult = $this->buildPortalPaymentUrl($invoiceNo, $amount, $normalizedDescription, $options, $timestamp);
                $flow = 'portal';
            } else {
                $buildResult = $this->buildRedirectV2PaymentUrl($invoiceNo, $amount, $normalizedDescription, $options, $timestamp);
                $flow = 'redirect_v2';
            }

            Log::channel('9pay')->info('9Pay Create Payment Request', [
                'invoice_no' => $invoiceNo,
                'amount' => $amount,
                'timestamp' => $timestamp,
                'flow' => $flow,
                'payload' => $buildResult['log_payload'],
            ]);

            Log::channel('9pay')->info('9Pay Create Payment URL', [
                'invoice_no' => $invoiceNo,
                'flow' => $flow,
                'redirect_url' => $buildResult['masked_url'],
            ]);

            return $buildResult['url'];

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Create Payment Error', [
                'invoice_no' => $invoiceNo,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            throw $e;
        }
    }

    /**
     * Xác thực checksum từ webhook/callback
     *
     * @param array $data Dữ liệu nhận được từ 9Pay
     * @return bool
     */
    public function verifyChecksum(array $data): bool
    {
        try {
            if (!isset($data['checksum'])) {
                Log::channel('9pay')->warning('9Pay Verify Checksum: Missing checksum field');
                return false;
            }

            $receivedChecksum = $data['checksum'];
            unset($data['checksum']);

            $calculatedChecksum = $this->generateChecksum($data);

            $isValid = hash_equals($calculatedChecksum, $receivedChecksum);

            if (!$isValid) {
                Log::channel('9pay')->warning('9Pay Verify Checksum: Invalid checksum', [
                    'received' => $receivedChecksum,
                    'calculated' => $calculatedChecksum,
                    'data' => $data,
                ]);
            }

            return $isValid;

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Verify Checksum Error', [
                'error' => $e->getMessage(),
            ]);
            return false;
        }
    }

    /**
     * Tạo Merchant Signature (checksum) theo tài liệu 9Pay
     * Chỉ build merchant signature, không build toàn bộ header
     *
     * @param array $data
     * @return string
     */
    protected function generateMerchantSignature(array $data): string
    {
        // Loại bỏ checksum khỏi data trước khi tính toán
        $signatureData = $data;
        unset($signatureData['checksum']);

        // Sắp xếp data theo key (alphabetical order)
        ksort($signatureData);

        // Tạo query string (không encode các ký tự đặc biệt theo cách đặc biệt của 9Pay)
        $queryString = http_build_query($signatureData, '', '&');

        // Tạo merchant signature bằng HMAC SHA256
        $signature = hash_hmac('sha256', $queryString, $this->checksumKey);

        return $signature;
    }

    /**
     * Tạo checksum (HMAC SHA256) - Legacy method, giữ lại để tương thích
     *
     * @param array $data
     * @return string
     */
    protected function generateChecksum(array $data): string
    {
        return $this->generateMerchantSignature($data);
    }

    /**
     * Tra cứu trạng thái đơn hàng
     *
     * @param string $orderId Mã đơn hàng
     * @return array
     * @throws \Exception
     */
    public function queryOrder(string $orderId): array
    {
        try {
            $requestId = Str::uuid()->toString();
            $timestamp = time() * 1000;

            $data = [
                'partnerCode' => $this->partnerCode,
                'requestId' => $requestId,
                'orderId' => $orderId,
                'timestamp' => $timestamp,
            ];

            $data['checksum'] = $this->generateChecksum($data);

            $response = Http::timeout($this->timeout)
                ->withHeaders([
                    'Content-Type' => 'application/json',
                    'Accept' => 'application/json',
                ])
                ->post($this->endpoint . '/query', $data);

            $responseData = $response->json();

            Log::channel('9pay')->info('9Pay Query Order Response', [
                'order_id' => $orderId,
                'response' => $responseData,
            ]);

            if (!$response->successful()) {
                throw new \Exception('9Pay API error: ' . ($responseData['message'] ?? $response->body()));
            }

            return $responseData;

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Query Order Error', [
                'order_id' => $orderId,
                'error' => $e->getMessage(),
            ]);
            throw $e;
        }
    }

    /**
     * Hủy đơn hàng (nếu hỗ trợ)
     *
     * @param string $orderId Mã đơn hàng
     * @return array
     * @throws \Exception
     */
    public function cancelOrder(string $orderId): array
    {
        try {
            $requestId = Str::uuid()->toString();
            $timestamp = time() * 1000;

            $data = [
                'partnerCode' => $this->partnerCode,
                'requestId' => $requestId,
                'orderId' => $orderId,
                'timestamp' => $timestamp,
            ];

            $data['checksum'] = $this->generateChecksum($data);

            $response = Http::timeout($this->timeout)
                ->withHeaders([
                    'Content-Type' => 'application/json',
                    'Accept' => 'application/json',
                ])
                ->post($this->endpoint . '/cancel', $data);

            $responseData = $response->json();

            Log::channel('9pay')->info('9Pay Cancel Order Response', [
                'order_id' => $orderId,
                'response' => $responseData,
            ]);

            if (!$response->successful()) {
                throw new \Exception('9Pay API error: ' . ($responseData['message'] ?? $response->body()));
            }

            return $responseData;

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Cancel Order Error', [
                'order_id' => $orderId,
                'error' => $e->getMessage(),
            ]);
            throw $e;
        }
    }

    /**
     * Xử lý webhook từ 9Pay
     *
     * @param array $data Dữ liệu nhận được từ webhook
     * @return array
     */
    public function handleWebhook(array $data): array
    {
        try {
            // Log webhook nhận được
            Log::channel('9pay')->info('9Pay Webhook Received', $data);

            // Verify checksum
            if (!$this->verifyChecksum($data)) {
                throw new \Exception('Invalid checksum');
            }

            // Trả về dữ liệu đã verify
            return [
                'success' => true,
                'data' => $data,
            ];

        } catch (\Exception $e) {
            Log::channel('9pay')->error('9Pay Webhook Error', [
                'error' => $e->getMessage(),
                'data' => $data,
            ]);
            throw $e;
        }
    }
}

