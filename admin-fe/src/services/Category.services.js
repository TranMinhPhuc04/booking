import { get } from 'lodash';
import { httpClient } from '../utils/settings';

const CategoryServices = {
  getListCategory: async (params = {}) => {
    try {
      const response = await httpClient.get('/api/service-groups', { params });
      if (!get(response, 'status')) return [];
      return get(response, 'data.data.data.service_groups', []);
    } catch (error) {
      console.log(error);
    }
  },

  createCategory: async values => {
    try {
      const response = await httpClient.post('/api/service-groups', values);
      if (get(response, 'data.data.data.status_code') === 201) {
        return get(response, 'data.data.data.message');
      }
      return 'Service Group created failed';
    } catch (error) {
      console.log(error);
    }
  },

  updateCategory: async (id, values) => {
    try {
      const response = await httpClient.put(`/api/service-groups/${id}`, values);
      if (get(response, 'data.data.data.status_code') === 200) {
        return get(response, 'data.data.data.message');
      }
      return 'Service Group created failed';
    } catch (error) {
      console.log(error);
    }
  },

  deleteCategory: async (id = '') => {
    try {
      const response = await httpClient.delete(`/api/service-groups/${id}`);
      if (get(response, 'data.data.data.status_code') === 200) {
        return get(response, 'data.data.data.message');
      }
      return 'Service Group deleted failed';
    } catch (error) {
      console.log(error);
    }
  },
};

export default CategoryServices;
