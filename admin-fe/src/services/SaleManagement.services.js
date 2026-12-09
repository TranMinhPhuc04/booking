import { httpClient } from '../utils/settings';

export const SaleManagementServices = {
  getAllSaleList: queryData => {
    // ?page={page}&per_page={per_page}
    return httpClient.get('/api/kpis', {
      params: queryData,
    });
  },
  exportBusinesssAnalytics: queryData => {
    return httpClient.get('/api/dashboard/export-top-trending-services', {
      params: queryData,
    });
  },
  // getKpiSaleDetail: id => {
  //   return httpClient.get(`/api/kpis/${id}`);
  // },
  getKpiSaleDetail: id => {
    return httpClient.get(`/api/kpis/${id}`);
  },
  createKpiSale: data => {
    return httpClient.post('/api/kpis', data);
  },
  updateKpiSale: (id, data) => {
    return httpClient.put(`/api/kpis/${id}`, data);
  },
  deleteKpiSaleByLocation: (saleId, locationId, year, months) => {
    return httpClient.delete(
      `/api/kpis/bulk?saleId=${saleId}&locationId=${locationId}&year=${year}&months=${months}`
    );
  },
  deleteKpiSale: id => {
    return httpClient.delete(`/api/kpis/${id}`);
  },
  updateStatusSale: (id, data) => {
    // active || inactive
    return httpClient.put(`/api/kpis/${id}/status`, data);
  },
  getDataOverviewDoneBookingValue: query => {
    return httpClient.get('/api/dashboard/overview/done-booking-value', {
      params: query,
    });
  },
  getDataOverviewDoneBookingCount: query => {
    return httpClient.get('/api/dashboard/overview/done-booking-count', {
      params: query,
    });
  },
  getDataOverviewBookingValue: query => {
    return httpClient.get('/api/dashboard/overview/booking-value', {
      params: query,
    });
  },
  getDataOverviewBookingTotalValue: query => {
    return httpClient.get('/api/dashboard/overview/booking-count', {
      params: query,
    });
  },
  getDataOverviewBookingCancel: query => {
    return httpClient.get('/api/dashboard/overview/cancel-count', {
      params: query,
    });
  },
  getDataOverviewBookingUnscheduled: query => {
    return httpClient.get('/api/dashboard/overview/unscheduled-summary', {
      params: {
        locationId: query.locationId,
      },
    });
  },
  getDataOverviewBookedRevenue: query => {
    return httpClient.get('/api/dashboard/overview/booked-revenue-value', {
      params: query,
    });
  },
  getDataBookingTotalRevenue: query => {
    return httpClient.get('/api/dashboard/overview/booking-revenue-value', {
      params: query,
    });
  },
  getDataOverviewDepositValue: query => {
    return httpClient.get('/api/dashboard/overview/booking-deposit-value', {
      params: query,
    });
  },
  getDataOverviewRemainingValue: query => {
    return httpClient.get('/api/dashboard/overview/booking-remaining-value', {
      params: query,
    });
  },
  getDataOverviewBookingCancelValue: query => {
    return httpClient.get('/api/dashboard/overview/cancel-booking-value', {
      params: query,
    });
  },
  getDataOverviewBookingStats: query => {
    return httpClient.get('/api/dashboard/overview/booking-stats', {
      params: query,
    });
  },
  getDataBookingRevenue: query => {
    return httpClient.get('/api/dashboard/overview/booking-revenue-value', {
      params: query,
    });
  },
  getDataBookingDeposit: query => {
    return httpClient.get('/api/dashboard/overview/booking-deposit-value', {
      params: query,
    });
  },
  getDataBookingCancelValue: query => {
    return httpClient.get('/api/dashboard/overview/cancel-booking-value', {
      params: query,
    });
  },
  getDataBookingCancel: query => {
    return httpClient.get('/api/dashboard/overview/cancel-booking-count', {
      params: query,
    });
  },
  getDataDashboardDetail: query => {
    return httpClient.get('/api/dashboard/details', {
      params: query,
    });
  },
  createKpiForSale: data => {
    return httpClient.post('/api/kpis', data);
  },

  // Backup function for reset KPI
  resetKpiByLocation: (saleId, locationId, year, months) => {
    return httpClient.delete(
      `/api/kpis/bulk?saleId=${saleId}&locationId=${locationId}&year=${year}&months=${months}`
    );
  },

  // updateKpiSale function đã được định nghĩa ở trên
  // {{base_url}}/kpis/time-remaining?saleId=50a5e166-f9fa-49ed-a58e-22705ffe7b3f&month=2&year=2025
  getKpiTimeRemaining: query => {
    return httpClient.get('/api/kpis/time-remaining', {
      params: query,
    });
  },
};
