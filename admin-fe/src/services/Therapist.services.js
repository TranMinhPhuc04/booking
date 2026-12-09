import { get, trim } from 'lodash';
import { httpClient } from '../utils/settings';

const TherapistServices = {
  getAvailabilityTimeByDate: async (date = '', therapist_id = '') => {
    try {
      const response = await httpClient.get(`/api/getAvailabilityTimeByDate/${therapist_id}`, {
        params: {
          date,
        },
      });
      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  },
  getTimeSlotByTherapistId: async (therapist_id = '') => {
    try {
      const response = await httpClient.get(`/api/therapistsBusyTime-slots/${therapist_id}`);

      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  },
  getTherapistWithParams: async (
    location_id = '',
    service_group_id = '',
    therapist_id = '',
    date = ''
  ) => {
    try {
      const response = await httpClient.get('/api/get-therapists', {
        params: {
          location_id,
          service_group_id,
          only_public_services: false,
          therapist_id,
          date,
        },
      });
      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  },
  getTherapistWithLocationAndService: async (location_id = '', date = '', service_id = '') => {
    try {
      const response = await httpClient.get('/api/get-therapists', {
        params: {
          location_id,
          date,
          only_public_services: false,
          service_id,
        },
      });
      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  },
  getListTherapist: async (location_id = '', date = '', service_id = '') => {
    try {
      const response = await httpClient.get('/api/therapists', {
        params: {
          location_id,
          isactive: false,
          only_public_services: false,
          date,
          service_id,
        },
      });
      if (get(response, 'status') !== 200) {
        return [];
      }

      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  },
  getListTherapist2: async (location_id = '', date = '', service_id = '') => {
    try {
      const response = await httpClient.get('/api/get-therapists2', {
        params: {
          location_id,
          isactive: false,
          only_public_services: false,
          date,
          service_id,
        },
      });
      if (get(response, 'status') !== 200) {
        return [];
      }

      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  },

  getAvailabilityTime: async (id = '') => {
    try {
      const response = await httpClient.get(`/api/getAvailabilityTime/${id}`);
      if (get(response, 'status') !== 200) {
        return {};
      }
      return get(response, 'data.data.data');
    } catch (error) {
      console.log(error);
    }
  },

  getDetailTherapist: async (id = '') => {
    try {
      const response = await httpClient.get(`/api/therapists/${id}`);

      if (get(response, 'status') !== 200) {
        return {};
      }

      return get(response, 'data.data.therapist');
    } catch (error) {
      console.log(error);
    }
  },
  getListTherapistPagination: async (
    page = 1,
    per_page = 9,
    q = '',
    location_id = '',
    isactive = false,
    only_public_services = false,
    date = '',
    service_id = ''
  ) => {
    try {
      const response = await httpClient.get('/api/therapists/getlisttherapists', {
        params: {
          page,
          per_page,
          q,
          location_id,
          isactive: false,
          only_public_services: false,
          date,
          service_id,
        },
      });
      if (get(response, 'status') !== 200) {
        return [];
      }
      return get(response, 'data', {});
    } catch (error) {
      console.log(error);
    }
  },
  createTherapist: async values => {
    try {
      const response = await httpClient.post('/api/therapists', values);
      if (get(response, 'status') !== 201) {
        return trim(get(response, 'data.message'));
      }

      return {
        message: trim(get(response, 'data.data.message')),
        therapistId: get(response, 'data.data.data.id'),
        location_id: get(response, 'data.data.locations[0].location_id'),
        location_name: get(response, 'data.data.locations[0].location_name'),
      };
    } catch (error) {
      console.log(error);
    }
  },

  updateTherapist: async (id = '', values) => {
    try {
      const response = await httpClient.put(`/api/therapists/${id}`, values);

      if (get(response, 'status') !== 200) {
        return 'Update Service failed';
      }

      return get(response, 'data.data.message');
    } catch (error) {
      console.log(error);
    }
  },

  deleteTherapist: async (id = '') => {
    try {
      const response = await httpClient.delete(`/api/therapists/${id}`);

      if (get(response, 'status') !== 200) {
        return 'Therapist deleted failed';
      }

      return get(response, 'data.message');
    } catch (error) {
      console.log(error);
    }
  },

  setAvailabilityTimeForTherapist: async (id = '', values) => {
    try {
      const response = await httpClient.put(`/api/setAvailabilityTime/${id}`, values);

      if (get(response, 'data.data.status_code') === 200) {
        return get(response, 'data.data.message');
      }
      return 'Updated booking time availability failed';
    } catch (error) {
      console.log(error);
    }
  },
  getDataTherapistByDateAndService: async data => {
    return httpClient.get('/api/therapistsBookings', {
      params: data,
    });
  },
};

export default TherapistServices;
