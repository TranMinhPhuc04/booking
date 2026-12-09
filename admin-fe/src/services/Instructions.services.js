import { httpClient } from '../utils/settings';

const InstructionsServices = {
  getListAfterCareForm: async () => {
    try {
      const response = await httpClient.get('/api/after-cares');
      return response;
    } catch (error) {
      console.error('❌ API Error:', error);
      throw error;
    }
  },
  createAfterCareForm: async data => {
    try {
      const response = await httpClient.post('/api/after-cares', data);
      return response;
    } catch (error) {
      console.error('❌ API Error:', error);
      throw error;
    }
  },
  updateAfterCareForm: async (id, data) => {
    try {
      const response = await httpClient.put(`/api/after-cares/${id}`, data);
      return response;
    } catch (error) {
      console.error('❌ API Error:', error);
      throw error;
    }
  },
  deleteAfterCareForm: async id => {
    try {
      const response = await httpClient.delete(`/api/after-cares/${id}`);
      return response;
    } catch (error) {
      console.error('❌ API Error:', error);
      throw error;
    }
  },
  getAfterCareFormById: async id => {
    try {
      const response = await httpClient.get(`/api/after-cares/${id}`);
      return response;
    } catch (error) {
      console.error('❌ API Error:', error);
      throw error;
    }
  },
};

export default InstructionsServices;
