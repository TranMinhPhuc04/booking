<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
// 👉 Đổi đúng namespace của service

use Eds\EdsPackage\Services\BookingService;
use App\Services\ExcelExportUploadService;
use Carbon\Carbon;
use Eds\EdsPackage\Models\Tenant;
use Eds\EdsPackage\Services\AdminService;

class CustomerController extends Controller
{
    protected $BookingService;

    public function __construct(BookingService $BookingService)
    {
        $this->BookingService = $BookingService;
    }

    public function index(Request $request)
    {
        $customers = $this->BookingService->getAllCustomers($request);
        return response()->json($customers);
    }

    public function show(string $id)
    {
        $customer = $this->BookingService->showCustomer($id);

        if (isset($customer['error'])) {
            return response()->json(['error' => 'Customer not found'], 404);
        }

        return response()->json($customer);
    }

    public function store(Request $request)
    {
        try {
            $customer = $this->BookingService->storeCustomers($request->all());
            return response()->json($customer, 201);
        } catch (\Throwable $th) {
            Log::error("Error creating Customer: " . $th->getMessage());

            return response()->json([
                'error' => $th->getMessage(),
                'file' => $th->getFile(),
                'line' => $th->getLine(),
                'trace' => $th->getTraceAsString(),
            ], 500);
        }
    }

    public function update(Request $request, string $id)
    {
        $customer = $this->BookingService->updateCustomer($request->all(), $id);

        if (isset($customer['error'])) {
            return response()->json(['error' => 'Failed to update Customer'], 400);
        }

        return response()->json($customer);
    }

    public function destroy(string $id)
    {
        $customer = $this->BookingService->deleteCustomer($id);

        if (isset($customer['error'])) {
            return response()->json(['error' => 'Failed to delete Customer'], 400);
        }

        return response()->json(['message' => 'Customer deleted successfully'], 200);
    }

    /**
     * Export customers to Excel
     */
    public function export(Request $request, ExcelExportUploadService $exporter)
    {
        try {
            $tenantId = $request->header('X-Tenant-ID');
            
            if (!$tenantId) {
                return response()->json(['message' => 'Missing X-Tenant-ID'], 400);
            }

            // Kiểm tra xem có param export_all không
            // Nếu có export_all=true thì export tất cả (vẫn tôn trọng các filter params khác)
            // Nếu không thì respect pagination params
            $exportAll = $request->boolean('export_all', false);
            
            if ($exportAll) {
                // Export tất cả: fetch first page để lấy total với các filter params hiện tại
                // Giữ lại tất cả params (search, filters, etc.) chỉ thay đổi pagination
                $firstPageRequest = $request->duplicate();
                $firstPageRequest->merge(['page' => 1, 'per_page' => 1]);
                
                $firstResponse = $this->BookingService->getAllCustomers($firstPageRequest);
                $firstPayload = $firstResponse['data'] ?? null;
                if (is_object($firstPayload)) {
                    $firstPayload = json_decode(json_encode($firstPayload), true);
                }
                
                $firstCustomers = $firstPayload['data'] ?? [];
                if (is_object($firstCustomers)) {
                    $firstCustomers = json_decode(json_encode($firstCustomers), true);
                }
                
                if (empty($firstCustomers)) {
                    return response()->json([
                        'message' => 'Không có dữ liệu để export',
                        'url' => null,
                    ], 200);
                }

                $paginationInfo = $firstPayload['pagination'] ?? [];
                $total = $paginationInfo['total'] ?? count($firstCustomers);
                
                // Fetch all customers với tất cả params (search, filters, etc.) được giữ nguyên
                // Chỉ thay đổi per_page = total và remove page, export_all
                $allParams = $request->all();
                $allParams['per_page'] = $total;
                unset($allParams['page'], $allParams['export_all']);
                
                // Tạo request mới với tất cả params
                $req = Request::create($request->url(), 'GET', $allParams);
                $req->headers->add($request->headers->all());
                
                $response = $this->BookingService->getAllCustomers($req);
            } else {
                // Export theo pagination params được truyền vào
                // Tất cả params (search, filters, page, per_page) được tôn trọng
                $response = $this->BookingService->getAllCustomers($request);
            }
            
            // Response structure: ['message' => '...', 'data' => ['data' => [...], 'pagination' => [...]]]
            $payload = $response['data'] ?? null;
            
            // Convert to array if object
            if (is_object($payload)) {
                $payload = json_decode(json_encode($payload), true);
            }
            
            $customersData = $payload['data'] ?? null;
            $pagination = $payload['pagination'] ?? [];
            
            if (is_object($customersData)) {
                $customersData = json_decode(json_encode($customersData), true);
            }
            
            // Log để debug
            Log::info('Customer Export - Full Response', [
                'total' => $pagination['total'] ?? 'N/A',
                'data_count' => is_array($customersData) ? count($customersData) : 0,
                'payload_keys' => is_array($payload) ? array_keys($payload) : 'N/A',
                'first_customer' => isset($customersData[0]) ? $customersData[0] : 'N/A',
                'first_customer_type' => isset($customersData[0]) ? gettype($customersData[0]) : 'N/A',
                'first_customer_keys' => isset($customersData[0]) && is_array($customersData[0]) ? array_keys($customersData[0]) : 'N/A',
            ]);
            
            if (!$customersData || empty($customersData)) {
                return response()->json([
                    'message' => 'Không có dữ liệu để export',
                    'url' => null,
                ], 200);
            }
            
            $customers = collect($customersData);
            
            // Get tenant info for mapping
            $tenant = Tenant::find($tenantId);
            $tenantName = $tenant ? $tenant->name : $tenantId;
            
            // Get all unique location_ids to fetch location names
            $locationIds = $customers->pluck('location_id')->filter()->unique()->values()->all();
            $locationMap = [];
            
            // Fetch location names from admin-service if we have location_ids
            if (!empty($locationIds)) {
                try {
                    $adminService = new AdminService();
                    $locationRequest = new Request();
                    $locationRequest->headers->set('X-Tenant-ID', $tenantId);
                    $locationResponse = $adminService->getLocations($locationRequest);
                    
                    if (isset($locationResponse['data']) && is_array($locationResponse['data'])) {
                        $locations = $locationResponse['data'];
                        foreach ($locations as $location) {
                            if (isset($location['id']) && isset($location['name'])) {
                                $locationMap[$location['id']] = $location['name'];
                            }
                        }
                    }
                } catch (\Exception $e) {
                    Log::warning('Failed to fetch location names', ['error' => $e->getMessage()]);
                }
            }
            
            // Format data for Excel export
            $data = $customers->map(function ($customer) use ($tenantName, $locationMap) {
                // Convert to array if object - handle multiple cases
                if (is_object($customer)) {
                    // Try toArray() if available (Eloquent models)
                    if (method_exists($customer, 'toArray')) {
                        $customer = $customer->toArray();
                    } else {
                        // Use json encode/decode for stdClass or other objects
                        $customer = json_decode(json_encode($customer), true);
                    }
                }
                
                // Ensure it's an array
                if (!is_array($customer)) {
                    Log::error('Customer Export - Failed to convert to array', [
                        'type' => gettype($customer),
                        'customer' => $customer,
                    ]);
                    $customer = [];
                }
                
                // Log để debug - log first customer only
                static $logged = false;
                if (!$logged && (!isset($customer['id']) || !isset($customer['first_name']))) {
                    Log::warning('Customer Export - Missing key fields', [
                        'customer_keys' => array_keys($customer),
                        'customer_sample' => $customer,
                        'has_id' => isset($customer['id']),
                        'has_first_name' => isset($customer['first_name']),
                    ]);
                    $logged = true;
                }
                
                // Format gender - để trống nếu null thay vì "Unknown"
                $gender = $customer['gender'] ?? null;
                $genderFormatted = '';
                if ($gender) {
                    $genderLower = strtolower($gender);
                    if (in_array($genderLower, ['male', 'm', '1'])) {
                        $genderFormatted = 'Nam';
                    } elseif (in_array($genderLower, ['female', 'f', '0'])) {
                        $genderFormatted = 'Nữ';
                    } elseif ($genderLower === 'other') {
                        $genderFormatted = 'Khác';
                    } else {
                        $genderFormatted = $gender;
                    }
                }
                
                // Format total_spent - luôn format với 2 chữ số thập phân, dấu phẩy phân cách hàng nghìn
                $totalSpent = (float)($customer['total_spent'] ?? 0);
                // Luôn format với 2 chữ số thập phân, kể cả khi là số nguyên
                $totalSpentFormatted = number_format($totalSpent, 2, '.', ',');
                
                // Format dates
                $createdAt = $customer['created_at'] ?? null;
                $createdAtFormatted = $createdAt ? Carbon::parse($createdAt)->format('Y-m-d') : '';
                
                $startDate = $customer['start_date'] ?? null;
                $startDateFormatted = $startDate ? Carbon::parse($startDate)->format('Y-m-d') : '';
                
                $dateOfBirth = $customer['date_of_birth'] ?? null;
                $dateOfBirthFormatted = $dateOfBirth ? Carbon::parse($dateOfBirth)->format('Y-m-d') : '';
                
                // Get location name from locationMap or fallback to location_id
                $locationId = $customer['location_id'] ?? null;
                $locationName = 'N/A';
                if ($locationId) {
                    $locationName = $locationMap[$locationId] ?? $locationId;
                }
                
                // Extract customer data - handle both array and object
                $customerId = $customer['id'] ?? 'N/A';
                $firstName = $customer['first_name'] ?? '';
                $lastName = $customer['last_name'] ?? '';
                
                // Phone number - nếu không có dấu + thì thêm vào
                $phoneNumber = $customer['phone_number'] ?? '';
                if ($phoneNumber && !str_starts_with($phoneNumber, '+')) {
                    // Nếu không có dấu +, thêm dấu + vào đầu
                    $phoneNumber = '+' . $phoneNumber;
                }
                
                $email = $customer['email'] ?? '';
                $classification = $customer['classification'] ?? '';
                $memberTier = $customer['member_tier'] ?? '';
                $memberScore = $customer['member_score'] ?? '';
                
                // Get bookings count and service bookings count
                $bookingsCount = $customer['bookings_count'] ?? 0;
                $serviceBookingsCount = $customer['service_bookings_count'] ?? 0;
                
                return [
                    'Customer ID' => $customerId,
                    'First Name' => $firstName,
                    'Last Name' => $lastName,
                    'Phone Number' => $phoneNumber,
                    'Email' => $email,
                    'Gender' => $genderFormatted,
                    'Date of Birth' => $dateOfBirthFormatted,
                    'Tenant' => $tenantName,
                    'Location' => $locationName,
                    'Classification' => $classification,
                    'Member Tier' => $memberTier,
                    'Member Score' => $memberScore,
                    'Total Spent' => $totalSpentFormatted,
                    'Customer Since' => $createdAtFormatted,
                    'Tier Start Date' => $startDateFormatted,
                    'Bookings Count' => $bookingsCount,
                    'Service Bookings Count' => $serviceBookingsCount,
                ];
            })->values()->toArray();
            
            // Validate data before export
            if (empty($data)) {
                return response()->json([
                    'message' => 'Không có dữ liệu để export',
                    'url' => null,
                ], 200);
            }
            
            // Log để debug
            Log::info('Customer Export Data Prepared', [
                'count' => count($data),
                'first_row_keys' => !empty($data) ? array_keys($data[0]) : [],
                'sample_first_row' => !empty($data) ? $data[0] : null,
            ]);
            
            // Export
            $url = $exporter->exportAndUpload($data, 'customer_exports');
            
            return response()->json([
                'message' => 'Export thành công',
                'url' => $url,
            ]);
        } catch (\Exception $e) {
            Log::error('Customer Export Error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'message' => 'Lỗi khi export: ' . $e->getMessage(),
                'url' => null,
            ], 500);
        }
    }

    /**
     * Upload nhiều ảnh và tạo customer note
     */
    public function createNote(Request $request, string $id)
    {
        try {
            $response = $this->BookingService->createCustomerNote($request, $id);
            return response()->json($response, isset($response['error']) ? 500 : 201);
        } catch (\Throwable $th) {
            Log::error("Error creating customer note: " . $th->getMessage(), [
                'customer_id' => $id,
                'trace' => $th->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'internal_server_error',
                'error' => $th->getMessage(),
            ], 500);
        }
    }

    /**
     * Lấy danh sách customer notes
     */
    public function getNotes(Request $request, string $id)
    {
        try {
            $response = $this->BookingService->getCustomerNotes($request, $id);
            return response()->json($response);
        } catch (\Throwable $th) {
            Log::error("Error fetching customer notes: " . $th->getMessage(), [
                'customer_id' => $id,
                'trace' => $th->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'internal_server_error',
                'error' => $th->getMessage(),
            ], 500);
        }
    }

    /**
     * Cập nhật customer note
     */
    public function updateNote(Request $request, string $noteId)
    {
        try {
            $response = $this->BookingService->updateCustomerNote($request, $noteId);
            return response()->json($response, isset($response['error']) ? 500 : 200);
        } catch (\Throwable $th) {
            Log::error("Error updating customer note: " . $th->getMessage(), [
                'note_id' => $noteId,
                'trace' => $th->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'internal_server_error',
                'error' => $th->getMessage(),
            ], 500);
        }
    }

    /**
     * Xóa customer note
     */
    public function deleteNote(string $noteId)
    {
        try {
            $response = $this->BookingService->deleteCustomerNote($noteId);
            return response()->json($response);
        } catch (\Throwable $th) {
            Log::error("Error deleting customer note: " . $th->getMessage(), [
                'note_id' => $noteId,
                'trace' => $th->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'internal_server_error',
                'error' => $th->getMessage(),
            ], 500);
        }
    }
}