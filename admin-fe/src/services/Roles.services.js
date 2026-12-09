import { httpClient } from '../utils/settings';

export const RolesService = {
  getAllRole: (search = '') => {
    return httpClient.get(`/api/roles?search=${search}&status=ACTIVE&is_system=false`);
  },
  getAllUserAndRole: ({ search, role, page, per_page = 20 }) => {
    const params = { search };
    if (role) params.role_id = role;
    if (page) params.page = page;
    if (per_page) params.per_page = per_page;
    return httpClient.get('/api/user-roles', { params });
  },
  createNewRole: data => {
    return httpClient.post('/api/roles', data);
  },
  getPermissionByRoleId: id => {
    return httpClient.get(`api/roles/${id}/permissions`);
  },
  getPermissionByUserId: id => {
    return httpClient.get(`api/users/${id}/permissions`);
  },
  updatePermissionForRoleId: (roleId, data) => {
    return httpClient.put(`api/roles/${roleId}/permissions`, data);
  },
  updatePermissionForUserId: (userId, data) => {
    return httpClient.put(`api/users/${userId}/permissions/sync`, data);
  },
  updateUserRole: (userId, roleId) => {
    return httpClient.put(`api/user-roles/${userId}`, { role_id: roleId });
  },
  deleteRole: id => {
    return httpClient.delete(`api/roles/${id}`);
  },
  applyLocations: (userId, locationIds) => {
    return httpClient.post(`/api/users/apply-locations`, {
      user_id: userId,
      location_ids: locationIds,
    });
  },

};
