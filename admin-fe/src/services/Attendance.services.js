import { httpClient } from '../utils/settings';

const AttendanceServices = {
  // Fetch timesheet by user and location, and log the response
  async getTimeSheet(params) {
    console.log('Params:', params);
    const response = await httpClient.get('/api/timesheet', {
      params: {
        ...params,
        user_id: params.user_id,
        location_id: params.location_id,
      },
    });
    // API trả về object với pagination: { page, perpage, total, totalPages, data: [...] }
    // Trả về toàn bộ object để component có thể dùng total và totalPages
    return response.data.data;
  },
  checkin: async params => {
    const response = await httpClient.post('/api/timesheet/checkin', { ...params });
    return response.data.data;
  },
  //params { user_id, latitude, longitude }
  checkout: async params => {
    const response = await httpClient.post('/api/timesheet/checkout', { ...params });
    return response.data.data;
  },
  editTimesheet: async params => {
    const response = await httpClient.put(`/api/timesheet/${params.id}`, { ...params });
    return response.data;
  },
  deleteTimesheet: async (id, date) => {
    const response = await httpClient.delete(`/api/timesheet/${id}`, {
      params: { date },
    });
    return response.data;
  },
  exportTimesheets: async params => {
    const response = await httpClient.post(`/api/timesheet/export/excel?month=${params.month}`);
    return response.data;
  },
};

export default AttendanceServices;
