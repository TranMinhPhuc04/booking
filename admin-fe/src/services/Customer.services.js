import { get } from 'lodash';
import { httpClient } from '../utils/settings';

class CustomerService {
  // Lấy danh sách customers có phân trang
  getCustomers = async (page = 1, per_page = 10) => {
    const response = await httpClient.get(`/api/customers?page=${page}&per_page=${per_page}`);
    return response.data?.data?.data;
  };

  // Lấy thông tin chi tiết một customer
  getCustomerById = async id => {
    const response = await httpClient.get(`/api/customers/${id}`);
    return response.data?.data?.data;
  };

  // Tạo mới customer
  createCustomer = async customerData => {
    const response = await httpClient.post('/api/customers', customerData);
    return response.data?.data;
  };

  // Cập nhật thông tin customer
  updateCustomer = async (id, customerData) => {
    const response = await httpClient.put(`/api/customers/${id}`, customerData);
    return response.data?.data;
  };

  // Xóa customer
  deleteCustomer = async id => {
    const response = await httpClient.delete(`/api/customers/${id}`);
    return response.data;
  };

  getDetailServiceBooking = async serviceBookingId => {
    try {
      const response = await httpClient.get(`/api/service-bookings/${serviceBookingId}`);
      if (get(response, 'status') !== 200) {
        return null;
      }

      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  };
}

export const customerService = new CustomerService();
