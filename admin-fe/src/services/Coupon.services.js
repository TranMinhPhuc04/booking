import { get } from 'lodash';
import { httpClient } from '../utils/settings';

const CouponServices = {
  // Lấy tất cả coupons
  getAllCoupons: async (params = {}) => {
    try {
      const response = await httpClient.get('/api/coupons', { params });
      return get(response, 'data', {});
    } catch (error) {
      console.error('❌ Error getting all coupons:', error);
      throw error;
    }
  },

  // Lấy coupons theo số điện thoại (chỉ coupons chưa sử dụng)
  getCouponsByPhone: async phone => {
    try {
      const response = await httpClient.get(`/api/coupons/by-phone?phone=${phone}`);
      return get(response, 'data', {});
    } catch (error) {
      console.error('❌ Error getting coupons by phone:', error);
      throw error;
    }
  },

  // Lấy tất cả coupons theo số điện thoại (đã dùng + chưa dùng)
  getAllCouponsByPhone: async phone => {
    try {
      const response = await httpClient.get(`/api/coupons/all-by-phone?phone=${phone}`);
      return get(response, 'data', {});
    } catch (error) {
      console.error('❌ Error getting all coupons by phone:', error);
      throw error;
    }
  },

  // Áp dụng coupon cho booking
  applyCoupon: async (coupon_code, amount) => {
    try {
      const response = await httpClient.post('/api/coupons/apply', {
        coupon_code: coupon_code,
        amount: Number(amount),
      });
      return get(response, 'data', {});
    } catch (error) {
      console.error('Error applying coupon:', error);
      throw error;
    }
  },

  // Lấy chi tiết coupon theo mã
  getCouponDetail: async couponCode => {
    try {
      const response = await httpClient.get(`/api/coupons/${couponCode}`);
      return get(response, 'data', {});
    } catch (error) {
      console.error('Error getting coupon detail:', error);
      throw error;
    }
  },

  // Tạo coupon khi edit service booking (tự động)
  createCouponFromServiceEdit: async (serviceBookingId, data) => {
    try {
      const response = await httpClient.put(`/api/service-bookings/${serviceBookingId}/edit`, data);
      return get(response, 'data', {});
    } catch (error) {
      console.error('Error creating coupon from service edit:', error);
      throw error;
    }
  },

  // Xóa coupon theo ID
  deleteCoupon: async id => {
    try {
      const response = await httpClient.delete(`/api/coupons/${id}`);
      return get(response, 'data', {});
    } catch (error) {
      console.error('Error deleting coupon:', error);
      throw error;
    }
  },
};

export default CouponServices;
