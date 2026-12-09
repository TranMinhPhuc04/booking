import { get } from 'lodash';
import { httpClient } from '../utils/settings';

const LocationServices = {
  getAllLocations: async (params = {}) => {
    try {
      const response = await httpClient.get('/api/locations', { params });
      if (!get(response, 'status')) {
        return { locations: [], meta: { total: 0, last_page: 0 } };
      }

      return get(response, 'data.data.data', { locations: [], meta: { total: 0, last_page: 0 } });
    } catch (error) {
      console.log(error);
      return { locations: [], meta: { total: 0, last_page: 0 } };
    }
  },

  getDetailLocation: async (id = '') => {
    try {
      const response = await httpClient.get(`/api/locations/${id}`);

      if (get(response, 'status') !== 200) {
        return {};
      }

      return get(response, 'data.data.data');
    } catch (error) {
      console.log(error);
    }
  },

  createLocation: async values => {
    try {
      const response = await httpClient.post('/api/locations', values);

      if (get(response, 'status') !== 200) {
        return 'Created location failed';
      }
      return 'Created location successfully';
    } catch (error) {
      console.log(error);
    }
  },

  updateLocations: async (id = '', values) => {
    try {
      const response = await httpClient.put(`/api/locations/${id}`, values);

      if (get(response, 'data.data.data.code') !== 200) {
        return 'Update location failed';
      }

      return 'Updated location successfully';
    } catch (error) {
      console.log(error);
    }
  },

  deleteLocation: async (id = '') => {
    try {
      const response = await httpClient.delete(`/api/locations/${id}`);

      if (get(response, 'status') !== 200) {
        return 'Location deleted successfully';
      }

      return get(response, 'data.message');
    } catch (error) {
      console.log(error);
    }
  },
};

export default LocationServices;
