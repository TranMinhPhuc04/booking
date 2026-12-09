import { get } from 'lodash';
import { httpClient } from '../utils/settings';

const Services = {
  getServiceGroupByLocationId: async (locationId, query) => {
    try {
      const response = await httpClient.get(
        `/api/getServiceGroupsByLocationId/${locationId ? locationId : '9f6957d6-16bf-44f7-942a-7676e2fa9a38'}`,
        {
          params: query,
        }
      );

      return get(response, 'data.data.service_group', []);
    } catch (error) {
      console.log(error);
    }
  },
  getAllServices: async () => {
    try {
      const response = await httpClient.get('/api/services');
      if (!get(response, 'status')) {
        return [];
      }
      return get(response, 'data.data.data.services', []);
    } catch (error) {
      console.log(error);
    }
  },
  getServicesByStatus: async () => {
    try {
      const response = await httpClient.get('/api/services', {
        params: { status: 'ACTIVE' },
      });
      if (!get(response, 'status')) {
        return [];
      }
      return get(response, 'data.data.data.services', []);
    } catch (error) {
      console.log(error);
    }
  },
  getAllServiceGroup: async () => {
    try {
      const response = await httpClient.get('/api/service-groups');
      if (!get(response, 'status')) {
        return [];
      }
      return get(response, 'data.data.data.service_groups', []);
    } catch (error) {
      console.log(error);
    }
  },

  getDetailServices: async (id = '') => {
    try {
      const response = await httpClient.get(`/api/services/${id}`);

      if (get(response, 'status') !== 200) {
        return {};
      }

      return get(response, 'data.data.data.service');
    } catch (error) {
      console.log(error);
    }
  },

  createServices: async values => {
    try {
      const response = await httpClient.post('/api/services', values);

      if (get(response, 'data.data.data.code') !== 201) {
        return 'Created Service failed';
      }

      return get(response, 'data.data.data.message');
    } catch (error) {
      console.log(error);
    }
  },

  updateServices: async (id = '', values) => {
    try {
      const response = await httpClient.put(`/api/services/${id}`, values);

      if (get(response, 'status') !== 200) {
        return 'Update Service failed';
      }

      return get(response, 'data.data.data.message');
    } catch (error) {
      console.log(error);
    }
  },

  deleteServices: async (id = '') => {
    try {
      const response = await httpClient.delete(`/api/services/${id}`);

      if (get(response, 'data.data.data.status_code') !== 200) {
        return 'Service deleted failed';
      }

      return 'Service deleted successfully';
    } catch (error) {
      console.log(error);
    }
  },
  getAllServiceWithParams: async data => {
    return httpClient.get('/api/services', {
      params: data,
    });
  },
};

export default Services;
