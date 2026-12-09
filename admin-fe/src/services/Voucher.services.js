import { get } from 'lodash';
import { httpClient } from '../utils/settings';

const VoucherService = {
  // GET /api/vouchers?page=&per_page=&is_used=&is_sent=&location_id=&date_from=&date_to=
  getVouchers: async (params = {}) => {
    const response = await httpClient.get('/api/vouchers', { params });
    const payload = get(response, 'data', {});
    // Một số gateway bọc thêm { data: {...} }
    const normalized =
      typeof payload.success !== 'undefined'
        ? payload
        : get(payload, 'data')
          ? payload.data
          : payload;
    return normalized;
  },
  checkVoucherIsUsed: data => {
    return httpClient.post('api/vouchers/get-request', data);
  },
  appyVoucherForBooking: data => {
    return httpClient.post('/api/vouchers/apply', data);
  },
};

export default VoucherService;
