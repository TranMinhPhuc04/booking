# Tenant Master Data Import Service

Service tự động import master data (business types, service groups, services) vào database của tenant khi tạo admin mới.

## Tính năng

- **Tự động import**: Khi tạo admin mới, master data sẽ được tự động import vào database của tenant
- **Quản lý master data**: API để kiểm tra, import lại, hoặc xóa master data của tenant
- **Multi-tenant**: Mỗi tenant có master data riêng biệt
- **Error handling**: Xử lý lỗi và logging chi tiết

## Cấu trúc Database

### Bảng `business_types`
- `id`: Primary key
- `tenant_id`: Foreign key đến tenants table
- `name`: Tên business type
- `slug`: URL-friendly identifier
- `description`: Mô tả
- `icon`: Icon name
- `color`: Hex color code
- `is_active`: Trạng thái active
- `sort_order`: Thứ tự sắp xếp

### Bảng `service_groups`
- `id`: Primary key
- `tenant_id`: Foreign key đến tenants table
- `business_type_id`: Foreign key đến business_types table
- `name`: Tên service group
- `slug`: URL-friendly identifier
- `description`: Mô tả
- `is_active`: Trạng thái active
- `sort_order`: Thứ tự sắp xếp

### Bảng `services`
- `id`: Primary key
- `tenant_id`: Foreign key đến tenants table
- `service_group_id`: Foreign key đến service_groups table
- `business_type_id`: Foreign key đến business_types table
- `name`: Tên service
- `slug`: URL-friendly identifier
- `description`: Mô tả
- `duration_minutes`: Thời gian thực hiện (phút)
- `price_range_min`: Giá tối thiểu (VND)
- `price_range_max`: Giá tối đa (VND)
- `is_active`: Trạng thái active
- `sort_order`: Thứ tự sắp xếp
- `tags`: JSON array các tags
- `requirements`: JSON array các yêu cầu
- `preparation_notes`: Ghi chú chuẩn bị

## API Endpoints

### 1. Tạo Admin với Master Data Import
```bash
POST /api/admin-setup/create
```

**Payload:**
```json
{
  "admin_name": "Nguyễn Văn Admin",
  "admin_email": "admin@newsalon.com",
  "admin_password": "SecurePass123",
  "tenant_name": "New Salon Spa",
  "tenant_subdomain": "newsalon2024",
  "tenant_email": "info@newsalon.com",
  "tenant_phone": "0901234567",
  "tenant_address": "123 Nguyễn Huệ, Quận 1, TP.HCM",
  "create_subdomain": true,
  "enable_ssl": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Admin account created successfully with automatic subdomain setup!",
  "data": {
    "admin": { ... },
    "tenant": { ... },
    "subdomain": { ... },
    "master_data": {
      "business_types": [
        {
          "id": 1,
          "name": "Beauty",
          "slug": "beauty",
          "status": "created",
          "message": "Business type created successfully"
        }
      ],
      "service_groups": [ ... ],
      "services": [ ... ]
    },
    "access_info": { ... }
  },
  "master_data_imported": true
}
```

### 2. Kiểm tra Master Data của Tenant
```bash
GET /api/admin-setup/check-master-data/{tenantId}
```

**Response:**
```json
{
  "success": true,
  "tenant_id": 1,
  "has_master_data": true,
  "counts": {
    "business_types": 10,
    "service_groups": 10,
    "services": 20
  }
}
```

### 3. Import Master Data cho Tenant
```bash
POST /api/admin-setup/import-master-data/{tenantId}
```

**Response:**
```json
{
  "success": true,
  "message": "Master data imported successfully",
  "data": {
    "business_types": [ ... ],
    "service_groups": [ ... ],
    "services": [ ... ]
  }
}
```

### 4. Xóa Master Data của Tenant
```bash
DELETE /api/admin-setup/delete-master-data/{tenantId}
```

**Response:**
```json
{
  "success": true,
  "message": "Master data deleted successfully",
  "data": {
    "deleted_counts": {
      "business_types": 10,
      "service_groups": 10,
      "services": 20
    }
  }
}
```

## Sử dụng Service

### Trong Code
```php
use App\Services\TenantMasterDataImportService;

$importService = new TenantMasterDataImportService();

// Import master data cho tenant
$result = $importService->importMasterDataForTenant($tenant);

// Kiểm tra tenant đã có master data chưa
$hasData = $importService->hasMasterData($tenant);

// Xóa master data của tenant
$deleteResult = $importService->deleteMasterDataForTenant($tenant);

// Import lại master data
$reimportResult = $importService->reimportMasterDataForTenant($tenant);
```

## Workflow

1. **Tạo Admin**: Gọi API `/api/admin-setup/create`
2. **Tạo Tenant**: Tạo tenant record trong database
3. **Tạo Admin Account**: Tạo admin account liên kết với tenant
4. **Tạo Subdomain**: Setup DNS và NPM proxy (nếu được yêu cầu)
5. **Import Master Data**: Tự động import master data từ JSON file
6. **Response**: Trả về thông tin admin, tenant, subdomain và master data

## Error Handling

- Master data import fail không làm rollback transaction tạo admin
- Tất cả errors được log chi tiết
- Response bao gồm thông tin về master data import status
- Có thể import lại master data nếu cần

## Migration

Chạy migration để tạo các bảng:
```bash
php artisan migrate
```

File migration: `database/migrations/2025_01_28_000001_create_master_data_tables.php`

## Lưu ý

- Master data được import từ file JSON: `database/seeders/master_data/services_master_data.json`
- Mỗi tenant có master data riêng biệt
- Foreign key constraints đảm bảo tính toàn vẹn dữ liệu
- Có thể customize master data bằng cách chỉnh sửa file JSON
