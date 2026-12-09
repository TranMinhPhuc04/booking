import { get } from 'lodash';
import { ACCESS_TOKEN, commonSettings, httpClient } from '../utils/settings';

const tenantServices = {
  getTenant: async () => {
    try {
      const response = await httpClient.get('/api/tenant-by-domain');
      if (get(response, 'status') !== 200) {
        return [];
      }

      return get(response, 'data', []);
    } catch (error) {
      console.error('Error in tenantServices', error);
      return [];
    }
  },
  fetchBrands: async () => {
    try {
      const res = await httpClient.get('/api/tenant-management/me/tenants', {
        headers: {
          Authorization: `Bearer ${commonSettings.getStorage(ACCESS_TOKEN)}`,
        },
      });
      return res.data;
    } catch (e) {
      console.error('Fetch tenants failed:', e);
    }
  },
  handleUpdateTenant: async data => {
    try {
      const response = await httpClient.put('/api/updateTenantByDomain', data);
      if (get(response, 'status') !== 200) {
        throw new Error('Failed to update tenant');
      }
    } catch (error) {
      console.error('Error in handleUpdateTenant', error);
    }
  },
  getListStaffByRole: async role => {
    return httpClient.get('/api/tenant-management/users', {
      params: {
        role,
      },
    });
  },
  getStaffDetail: async staffId => {
    return httpClient.get(`/api/tenant-management/users/${staffId}`);
  },
  resetPasswordProfile: async data => {
    return httpClient.post('api/admin/resetPassword', data);
  },
  updateInformationProfile: data => {
    return httpClient.put('api/admin/profile', data);
  },
  getDetailTenant: async idTenant => {
    return httpClient.get(`/api/tenant-management/${idTenant}`);
  },
  updateTenant: async (id, data) => {
    try {
      const response = await httpClient.put(`/api/tenant-management/${id}`, data);
      return response;
    } catch (error) {
      console.error('Error updating tenant:', error);
      throw error;
    }
  },
  uploadImageForTenant: async data => {
    return httpClient.post('/api/upload-image', data);
  },
};

export default tenantServices;
