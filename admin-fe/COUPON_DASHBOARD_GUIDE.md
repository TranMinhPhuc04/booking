# COUPON DASHBOARD GUIDE - ADMIN FRONTEND

## Tổng quan
Dashboard Coupon Management đã được tích hợp vào admin-fe với đầy đủ tính năng quản lý và thống kê coupon theo số điện thoại khách hàng.

## Cấu trúc Files

### 1. Services
- **File:** `src/services/Coupon.services.js`
- **Chức năng:** Gọi API coupon từ admin-gateway
- **Methods:**
  - `getCouponsByPhone()` - Lấy coupons chưa sử dụng
  - `getAllCouponsByPhone()` - Lấy tất cả coupons
  - `applyCoupon()` - Áp dụng coupon
  - `getCouponDetail()` - Lấy chi tiết coupon
  - `createCouponFromServiceEdit()` - Tạo coupon từ service edit

### 2. Pages
- **File:** `src/pages/CouponManagement/CouponManagement.jsx`
- **Chức năng:** Container chính với tab navigation
- **Tabs:**
  - Danh sách Coupon
  - Thống kê

### 3. Components
- **File:** `src/pages/CouponManagement/Children/CouponList.jsx`
- **Chức năng:** Hiển thị danh sách coupon với tìm kiếm
- **Features:**
  - Tìm kiếm theo số điện thoại
  - Hiển thị coupon chưa dùng hoặc tất cả
  - Xem chi tiết coupon
  - Thống kê tổng quan

- **File:** `src/pages/CouponManagement/Children/CouponStats.jsx`
- **Chức năng:** Thống kê chi tiết coupon theo khách hàng
- **Features:**
  - Thống kê tổng giá trị
  - Phân loại coupon đã dùng/chưa dùng
  - Bảng chi tiết từng loại

### 4. Routes & Navigation
- **File:** `src/constants/initialRoute.jsx`
- **Routes:**
  - `/tools/coupon-management` - Danh sách coupon
  - `/tools/coupon-stats` - Thống kê coupon

- **File:** `src/constants/menu-items.js`
- **Menu:** Coupon Management với icon Tag

- **File:** `src/constants/tabItem.js`
- **Tabs:** couponTabs configuration

- **File:** `src/constants/breadcrumbPaths.js`
- **Paths:** Breadcrumb navigation paths

## Tính năng Dashboard

### 1. Danh sách Coupon (`/tools/coupon-management`)

#### Tìm kiếm
- Input số điện thoại khách hàng
- Toggle hiển thị "Tất cả coupon" hoặc "Chỉ coupon chưa dùng"
- Button tìm kiếm với loading state

#### Thống kê Cards
- **Tổng số coupon:** Số lượng coupon tìm được
- **Tổng giá trị:** Tổng giá trị coupon (format currency)
- **Coupon chưa sử dụng:** Số coupon có thể sử dụng

#### Bảng Coupon
- **Mã Coupon:** Hiển thị với font monospace
- **Khách hàng:** Tên và số điện thoại
- **Giá trị:** Format currency với màu primary
- **Trạng thái:** Chip màu sắc theo trạng thái
  - Xanh: Có thể sử dụng
  - Xám: Đã sử dụng
  - Đỏ: Không khả dụng
- **Ngày tạo:** Format DD/MM/YYYY HH:mm
- **Lý do:** Tooltip cho text dài
- **Thao tác:** Button xem chi tiết

#### Dialog Chi tiết
- Thông tin đầy đủ coupon
- Layout responsive với Grid
- Button đóng dialog

### 2. Thống kê Coupon (`/tools/coupon-stats`)

#### Tìm kiếm
- Input số điện thoại khách hàng
- Button xem thống kê

#### Cards Thống kê
- **Tổng giá trị có thể dùng:** Màu xanh với icon CheckCircle
- **Tổng giá trị đã dùng:** Màu primary với icon Money
- **Coupon chưa dùng:** Màu xanh với icon TrendingUp
- **Coupon đã dùng:** Màu xám với icon TrendingDown

#### Bảng Coupon Chưa Sử Dụng
- Header màu xanh
- Hiển thị coupon available
- Thông tin: Mã, giá trị, ngày tạo, lý do, trạng thái

#### Bảng Coupon Đã Sử Dụng
- Header màu xám
- Hiển thị coupon đã used
- Thêm cột "Ngày sử dụng"
- Thông tin đầy đủ như bảng trên

## UI/UX Features

### 1. Responsive Design
- Grid system với breakpoints
- Mobile-friendly layout
- Adaptive table columns

### 2. Loading States
- CircularProgress cho buttons
- Loading indicators
- Disabled states

### 3. Error Handling
- Alert components cho errors
- Try-catch trong services
- User-friendly error messages

### 4. Data Formatting
- Currency formatting với `formatCurrency()`
- Date formatting với `moment()`
- Text truncation với tooltip

### 5. Color Scheme
- Primary: Blue (#1976d2)
- Success: Green (#2e7d32)
- Error: Red (#d32f2f)
- Default: Grey (#757575)

## API Integration

### 1. Service Layer
```javascript
// Example usage
const coupons = await CouponServices.getCouponsByPhone('0123456789');
const stats = await CouponServices.getAllCouponsByPhone('0123456789');
const detail = await CouponServices.getCouponDetail('COUPON-ABC123-XYZ9');
```

### 2. Error Handling
```javascript
try {
  const response = await CouponServices.getCouponsByPhone(phone);
  // Handle success
} catch (error) {
  // Handle error
  setError('Lỗi khi tải dữ liệu coupon');
}
```

### 3. Response Format
```javascript
// Success response
{
  success: true,
  coupons: [...],
  total_amount: 400
}

// Error response
{
  success: false,
  message: 'Error message'
}
```

## Navigation

### 1. Menu Access
- **Path:** Tools > Coupon Management
- **Roles:** ADMIN, SUPER_ADMIN, SALES
- **Icon:** Tag icon từ feather-icons-react

### 2. Breadcrumb
- Tools > Coupon Management
- Tools > Coupon Stats

### 3. Tab Navigation
- Danh sách Coupon
- Thống kê

## Testing

### 1. Manual Testing
```bash
# Start development server
npm run dev

# Navigate to coupon management
http://localhost:3000/tools/coupon-management
```

### 2. Test Cases
- Tìm kiếm với số điện thoại hợp lệ
- Tìm kiếm với số điện thoại không có coupon
- Toggle hiển thị tất cả/chưa dùng
- Xem chi tiết coupon
- Thống kê theo khách hàng
- Error handling

### 3. Test Data
```javascript
// Test phone numbers
const testPhones = [
  '0123456789', // Có coupon
  '0987654321', // Không có coupon
  'invalid',    // Invalid format
];
```

## Dependencies

### 1. UI Libraries
- `@mui/material` - Material-UI components
- `@mui/icons-material` - Icons
- `feather-icons-react` - Tag icon

### 2. Utilities
- `lodash` - get function
- `moment` - Date formatting
- `formatCurrency` - Currency formatting

### 3. Internal
- `httpClient` - API client
- `useTitle` - Page title hook
- `Container` - Layout component
- `TabMenu` - Tab navigation

## Future Enhancements

### 1. Features
- Export coupon data to Excel
- Bulk operations
- Coupon usage analytics
- Customer coupon history
- Coupon expiration alerts

### 2. Performance
- Pagination for large datasets
- Virtual scrolling
- Caching strategies
- Lazy loading

### 3. UX Improvements
- Advanced filters
- Search suggestions
- Keyboard shortcuts
- Dark mode support

## Troubleshooting

### 1. Common Issues
- **API Connection Error:** Kiểm tra admin-gateway
- **Empty Results:** Verify phone number format
- **Loading Issues:** Check network connectivity
- **Permission Error:** Verify user roles

### 2. Debug Tips
- Check browser console for errors
- Verify API responses in Network tab
- Test with different phone numbers
- Check user permissions

### 3. Support
- Check admin-gateway logs
- Verify eds-package configuration
- Test API endpoints directly
- Review error messages
