import { httpClient } from '../utils/settings';

export const CalendarServies = {
  getTherapistAvaileble: async (date, locationId) => {
    try {
      const response = await httpClient.get('/api/rosters/v2/therapists-available', {
        params: {
          date,
          location_id: locationId,
        },
      });
      return response.data.data;
    } catch (error) {
      return [];
    }
  },
  getServiceBookingForListTherapist: async (date, locationId) => {
    try {
      const response = await httpClient.get('/api/rosters/v2/service-bookings-by-therapists', {
        params: {
          date,
          location_id: locationId,
        },
      });
      console.log(response);
      return response.data.bookings;
    } catch (error) {
      return [];
    }
  },
  getRevenueByDate: async (date, locationId) => {
    try {
      const response = await httpClient.get('/api/rosters/v2/revenue-by-date', {
        params: {
          date,
          location_id: locationId,
        },
      });
      return response.data;
    } catch (error) {
      console.log(error);
      return null;
    }
  },
  createBusyTimeForTherapist: async data => {
    try {
      const response = await httpClient.post('api/therapist-busy-times', data);
      return response.data.data;
      console.log(response);
    } catch (error) {
      console.log(error);
    }
  },
  assignServiceBookingToTherapist: async (serviceBookingId, dataPayload) => {
    try {
      const response = await httpClient.put(
        `api/service-bookings/${serviceBookingId}/assign`,
        dataPayload
      );
      console.log(response);
      return response.data.data;
    } catch (error) {
      console.log(error);
      return null;
    }
  },
};
