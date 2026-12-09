import { get, isEmpty, isNull } from 'lodash';
import { ADMIN_EMAIL, commonSettings, httpClient, USER_ID } from '../utils/settings';

export const convertBookingDataFromRoster = input => {
  let convertData = {
    therapist_id: get(input, 'therapist_id', ''),
    service_id: get(input, 'service_id', ''),
    price: get(input, 'price', ''),
    status: get(input, 'status', 'Waiting'),
    status_request: get(input, 'status_request', 'Approved'),
    from_time: get(input, 'from_time', ''),
    to_time: get(input, 'to_time', ''),
    updated_by: commonSettings.getStorage(ADMIN_EMAIL),
    created_by_admin_id: commonSettings.getStorage(USER_ID),
    note: get(input, 'note', 'updated'),
  };

  if (!isEmpty(input.cancel_reason) || !isNull(input.cancel_reason)) {
    convertData = { ...convertData, cancel_reason: get(input, 'cancel_reason', '') };
  }
  if (!isEmpty(input.service_booking_note) || !isNull(input.service_booking_note)) {
    convertData = { ...convertData, booking_note: get(input, 'booking_note') };
  }
  return convertData;
};
export const convertBookingDataFromBooking = input => {
  const newBookingData = {
    status: 'Waiting',
    updated_by: commonSettings.getStorage(ADMIN_EMAIL),
    created_by_admin_id: commonSettings.getStorage(USER_ID),
    first_name: input.first_name,
    last_name: input.last_name,
    email: input.email,
    phone: input.phone,
    payment_detail: input?.payment_detail,
    deposit_amount: input?.deposit_amount,
    location_id: input.location_id,
    appointment_time: input.appointment_time,
    payment_method: input.payment_method,
    payment_status: input.payment_status,
    therapists: input.therapists,
  };
  return newBookingData;
};
const RosterServices = {
  getListRoster: async (locationId, date, paramsSaleId) => {
    try {
      const tenantId = localStorage.getItem('X-Tenant-ID');

      const response = await httpClient.get('/api/rosters', {
        params: { location_id: locationId, date, sale_id: paramsSaleId },
        headers: tenantId ? { 'X-Tenant-ID': tenantId } : {},
      });

      const status = get(response, 'status');
      const data = get(response, 'data.data.data', []);

      return status === 200 ? data : [];
    } catch (error) {
      console.error('Error fetching roster:', error);
      return []; // fallback an toàn nếu lỗi
    }
  },
  getListRoster2: async (locationId, date, paramsSaleId) => {
    try {
      const tenantId = localStorage.getItem('X-Tenant-ID');
      const response = await httpClient.get('/api/rosters/index2', {
        params: { location_id: locationId, date, sale_id: paramsSaleId },
        headers: tenantId ? { 'X-Tenant-ID': tenantId } : {},
      });
      const status = get(response, 'status');
      const data = get(response, 'data.data.data', []);

      return status === 200 ? data : [];
    } catch (error) {
      console.error('Error fetching roster:', error);
      return []; // fallback an toàn nếu lỗi
    }
  },
  getServiceBookingForTherapist: (locationId, date, serviceId) => {
    return httpClient.get('/api/therapistsBookings', {
      params: { location_id: locationId, date, service_id: serviceId },
    });
  },
  getTherapistBookingsByTimeRange: params => {
    return httpClient.get('/api/getTherapistBookingsByTimeRange', {
      params: params,
    });
  },
  addCommentsBooking: async (id, value) => {
    try {
      const response = await httpClient.put(`/api/bookingsComments/${id}`, {
        author_id: value.author_id,
        author_type: value.author_type,
        commenter_name: value.commenter_name,
        comment: value.comment,
      });
    } catch (error) {
      console.log(error);
    }
  },
  getDetailBooking: async request => {
    try {
      const response = await httpClient.get(`/api/bookings/${request}`);
      if (get(response, 'status') !== 200) {
        return null;
      }

      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  },

  confirmBooking: async (bookingId, request) => {
    try {
      const response = await httpClient.put(`/api/bookings/${bookingId}`, request);

      if (get(response, 'data.status_code') !== 200) {
        return 'Booking update error';
      }
      return response.data;
    } catch (error) {
      console.log(error);
    }
  },
  isTimeSlotAvailable: async (therapistId, date) => {
    try {
      const response = await httpClient.get(`/api/therapistsBusyTime-slots/${therapistId}`, {
        params: { date },
      });
      return response;
    } catch (error) {
      console.log(error);
    }
  },
  confirmBookingImage: async (bookingId, listImages) => {
    const tenant = commonSettings.getStorageJson('tenant');

    const formData = new FormData();
    formData.append('_method', 'PUT');
    listImages.forEach(image => {
      formData.append('photo_payment_receipt[]', image.file);
    });

    try {
      const response = await httpClient.post(`/api/bookings/${bookingId}`, formData, {
        headers: {
          'X-Tenant-ID': localStorage.getItem('X-Tenant-ID') ? tenant?.id : null,
          'Client-App': tenant ? tenant.website : 'booking-fe',
        },
      });
      if (get(response, 'data.status_code') !== 200) {
        return 'Booking update error';
      }
      return response.data;
    } catch (error) {
      console.log(error);
    }
  },
  confirmServiceBooking: async (serviceBookingId, request) => {
    try {
      const response = await httpClient.put(`/api/service-bookings/${serviceBookingId}`, request);
      if (get(response, 'status') !== 200) {
        return [];
      }
      return get(response, 'data.message', []);
    } catch (error) {
      console.log(error);
    }
  },
  getRosterWeekView: async (startDate, endDate, location_id) => {
    try {
      if (!startDate || !endDate || !location_id) {
        console.warn(
          '⛔ Skipped API call: missing required parameters (startDate, endDate, location_id)'
        );
        return [];
      }

      const params = {
        start_date: startDate,
        end_date: endDate,
        location_id,
      };

      const response = await httpClient.get(`/api/rosters/week-view`, { params });

      if (get(response, 'data.code') === 200) {
        return get(response, 'data.data', []);
      }

      return [];
    } catch (error) {
      console.error('❌ getRosterWeekView error:', error);
      return [];
    }
  },
  setAvailabilityTimeByDate: async (therapist_id, data) => {
    return httpClient.put(`/api/setAvailabilityTimeByDate/${therapist_id}`, data);
  },
  getAvailableTherapistsByConditions: async request => {
    try {
      const response = await httpClient.post('/api/getAvailableTherapistsByConditions', request);
      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  },
  updateListServiceBookingRoster: data => {
    return httpClient.post('/api/downgradeApprovedToWaiting', data);
  },
  getListRosterForBookingList: queryData => {
    return httpClient.get('/api/rosters', {
      params: queryData,
    });
  },
  getListDataForBookingId: queryData => {
    return httpClient.get('/api/rosters/bookingId', {
      params: queryData,
    });
  },
  exportBookingIdList: async data => {
    console.log(data);
    try {
      const response = await httpClient.get('/api/service-bookings/export', {
        params: data,
      });
      return response;
    } catch (error) {
      console.log(error);
    }
  },
};

export default RosterServices;
