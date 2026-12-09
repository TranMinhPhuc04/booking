export const locationTabs = [
  {
    label: 'Brand',
    translationKey: 'location.tabs.brand',
    route: '/tools/brands',
    module: 'brands',
    viewName: 'brands-page',
  },
  {
    label: 'Locations',
    translationKey: 'location.tabs.locations',
    route: '/tools/locations',
    module: 'locations',
    viewName: 'location-page',
  },
];

export const servicesTabs = [
  {
    label: 'Services',
    translationKey: 'service.tabs.services',
    route: '/tools/services',
    module: 'services',
    viewName: 'services-page',
  },
  {
    label: 'Service Groups',
    translationKey: 'service.tabs.groups',
    route: '/tools/services-group',
    module: 'service_groups',
    viewName: 'service-group-page',
  },
];

export const therapistsTabs = [
  {
    label: 'Therapists',
    translationKey: 'therapist.tabs.therapists',
    route: '/tools/therapists',
    disabled: false,
  },
  {
    label: 'Timesheet',
    translationKey: 'therapist.tabs.timesheet',
    route: '/tools/timesheet',
    disabled: true,
  },
  {
    label: 'Price tiers',
    translationKey: 'therapist.tabs.priceTiers',
    route: '/tools/price-tiers',
    disabled: true,
  },
];

export const salesTabs = [
  {
    label: 'KPI Dashboard',
    translationKey: 'kpiDashboard.tab.kpiDashboard',
    route: '/tools/kpi-dashboard',
    disabled: false,
  },
  {
    label: 'Sale Management',
    translationKey: 'kpiDashboard.tab.saleManagement',
    route: '/tools/sale-management',
    disabled: true,
  },
];

export const kpiDashboardTabs = [
  {
    label: 'Overview',
    disabled: false,
  },
  {
    label: 'Details',
    disabled: false,
  },
];

export const couponTabs = [
  {
    label: 'Coupon',
    route: '/tools/coupon-management',
    disabled: false,
  },
  {
    label: 'Voucher',
    route: '/tools/coupon-stats',
    disabled: false,
  },
];

export const RoleAccessTabs = [
  {
    label: 'Role Access',
    route: '/tools/role-access',
    disabled: false,
  },
  {
    label: 'Staff Access',
    route: '/tools/role-access/staff-access',
    disabled: false,
  },
];
