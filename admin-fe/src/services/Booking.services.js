import axios from 'axios';
import { commonSettings, httpClient } from '../utils/settings';
import { STAGING_HOST } from '../constants/host';
import { get } from 'lodash';

const currentHost = window.location.hostname;

const isDevHost = currentHost === STAGING_HOST.LOCALHOST || currentHost === STAGING_HOST.STAGING;

const bookingHttp = axios.create({
  baseURL: isDevHost
    ? `${import.meta.env.PUBLIC_DOMAIN_API_BACKEND_ADMIN_CP_PROD}/api`
    : `${import.meta.env.PUBLIC_DOMAIN_API_BACKEND_ADMIN_CP_PROD}/api`,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const ACCESS_TOKEN = 'access_token';

export const BookingServices = {
  createBooking: async data => {
    try {
      const response = await bookingHttp.post('/stripe/payment-link', data);
      return response;
    } catch (error) {
      console.log(error);
      return [];
    }
  },
  createBookingSale: async data => {
    try {
      const token = commonSettings.getStorage(ACCESS_TOKEN);
      const response = await bookingHttp.post('/bookings', data, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 10000,
      });
      if (get(response, 'data.message') === 'booking_create_success') {
        return response;
      }
    } catch (error) {
      console.log(error);
      return [];
    }
  },
  createInstantBooking: async data => {
    try {
      const token = commonSettings.getStorage(ACCESS_TOKEN);
      const response = await bookingHttp.post('/bookings', data, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 10000,
      });
      if (get(response, 'data.message') === 'booking_create_success') {
        return response;
      }
    } catch (error) {
      console.log(error);
      return [];
    }
  },
  getLocationForBooking: async () => {
    try {
      const response = await httpClient.get('api/getlocation?is_booking=true&status=ACTIVE');

      return response.data.data.data.locations;
    } catch (error) {
      console.log(error);
      return [];
    }
  },
  resendPaymentLink: async (booking_id, amount, success_url, cancel_url) => {
    try {
      const response = await bookingHttp.post('/stripe/resendPaymentLink', {
        booking_id,
        amount,
        success_url,
        cancel_url,
      });
      return response.data.checkout_url;
    } catch (error) {
      console.log(error);
      return '';
    }
  },
  resendPaymentLinkAfterPayment: async (booking_id, amount, success_url, cancel_url) => {
    try {
      const response = await bookingHttp.post('/stripe/resendPaymentLinkAfterPay', {
        booking_id,
        amount,
        success_url,
        cancel_url,
      });
      return response.data.checkout_url;
    } catch (error) {
      console.log(error);
      return '';
    }
  },
  updateServiceBooking: async (serviceBookingId, data) => {
    return httpClient.put(`/api/service-bookings/${serviceBookingId}`, data);
  },
  uploadImageForServiceBooking: async (listBeforeImages, listAfterImages, serviceBookingId) => {
    // map mảng listBeforeImages loại bỏ url

    const formData = new FormData();
    if (listBeforeImages) {
      for (const image of listBeforeImages) {
        formData.append('before_photos[]', image.file);
      }
    }

    if (listAfterImages) {
      for (const image of listAfterImages) {
        formData.append('after_photos[]', image.file);
      }
    }

    // tạo formData

    // gửi request
    const tenant = commonSettings.getStorageJson('tenant');
    const response = await httpClient.post(
      `/api/serviceBookingsPhotos/${serviceBookingId}`,
      formData,
      {
        headers: {
          'X-Tenant-ID': localStorage.getItem('X-Tenant-ID')
            ? localStorage.getItem('X-Tenant-ID')
            : tenant?.id,
          'Client-App': 'booking-fe',
          // Không set 'Content-Type' khi dùng FormData
        },
      }
    );
    return response.data;
  },
  uploadPaymentReceipt: async (paymentReceipt, serviceBookingId) => {
    const formData = new FormData();
    paymentReceipt.forEach(image => {
      formData.append('feature_photos[]', image.file);
    });
    const tenant = commonSettings.getStorageJson('tenant');
    const response = await httpClient.post(
      `/api/serviceBookingsPhotos/${serviceBookingId}`,
      formData,
      {
        headers: {
          'X-Tenant-ID': localStorage.getItem('X-Tenant-ID')
            ? localStorage.getItem('X-Tenant-ID')
            : tenant?.id,
          'Client-App': 'booking-fe',
          // Không set 'Content-Type' khi dùng FormData
        },
      }
    );
    return response.data;
  },
  createBookingWithAfterPay: async data => {
    try {
      const response = await bookingHttp.post('/stripe/paymentLink-affterPay', data);
      return response;
    } catch (error) {
      console.log(error);
      return [];
    }
  },
  createPaymentDebt: async (serviceBookingId, data) => {
    try {
      const response = await httpClient.put(`/api/partialPayment/${serviceBookingId}`, data);
      return response;
    } catch (error) {
      console.log(error);
      return [];
    }
  },
  uploadBookingSalePhoto: async (bookingId, data) => {
    try {
      const formData = new FormData();
      data.forEach(image => {
        formData.append('sale_photos[]', image.file);
      });
      const tenant = commonSettings.getStorageJson('tenant');
      const response = await httpClient.post(`/api/bookingsSalePhotos/${bookingId}`, formData, {
        headers: {
          'X-Tenant-ID': localStorage.getItem('X-Tenant-ID')
            ? localStorage.getItem('X-Tenant-ID')
            : tenant?.id,
          'Client-App': 'booking-fe',
          // Không set 'Content-Type' khi dùng FormData
        },
      });
      console.log(response);
    } catch (error) {
      console.log(error);
    }
  },
  editBooking: async (bookingId, data) => {
    return httpClient.put(`api/editBooking/${bookingId}`, data);
  },
  searchCustomerByPhone: async phoneNumber => {
    try {
      const response = await bookingHttp.get(`/customer/by-phone/${phoneNumber}`);
      return response.data;
    } catch (error) {
      console.log(error);
      return { data: { customers: [] } };
    }
  },
  getAllBookingHistory: async (params = {}) => {
    try {
      return httpClient.get('api/booking-status-history', { params });
    } catch (error) {
      console.log(error);
      return [];
    }
  },

  // Lấy lịch sử của booking cụ thể
  getBookingHistory: async bookingId => {
    try {
      return httpClient.get(`api/booking-status-history/${bookingId}`);
    } catch (error) {
      console.log(error);
      return [];
    }
  },
};

bookingHttp.interceptors.request.use(request => {
  const token = commonSettings.getStorage(ACCESS_TOKEN);
  const tenant = commonSettings.getStorageJson('tenant');
  if (token) {
    request.headers = {
      ...request.headers,
      Authorization: `Bearer ${token}`,
      'X-Tenant-ID': localStorage.getItem('X-Tenant-ID')
        ? localStorage.getItem('X-Tenant-ID')
        : tenant?.id,
    };
  } else {
    request.headers = {
      ...request.headers,
      Accept: 'application/json',
    };
  }
  return request;
});
