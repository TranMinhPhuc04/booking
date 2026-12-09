// Static route mappings
export const STATIC_ROUTES = {
  tools: 'Tools',
  locations: 'Locations',
  services: 'Services',
  therapists: 'Therapists',
  'revenue-compass': 'Revenue Compass',
  planner: 'Roster',
  'privacy-and-term': 'Privacy & Term',
  'brand-management': 'Brand Management',
  'create-locations': 'Create Locations',
  'services-group': 'Services Group',
  'customer-management': 'Customer Management',
  'transaction-management': 'Transaction Management',
};

// Dynamic route patterns
export const DYNAMIC_ROUTES = {
  'locations/:id': 'Detail Location',
  'services/:id': 'Detail Services',
  'therapists/:id': 'Detail Therapist',
  'services/edit/:id': 'Edit Service',
};

// Helper function to get all possible paths
export const getAllPaths = () => {
  return {
    ...STATIC_ROUTES,
    ...DYNAMIC_ROUTES,
  };
};

export const pathRoutes = {
  staticRoutes: {
    roleAccess: {
      name: 'Role Access',
      path: '/tools/role-access',
      title: 'Role Access',
    },
    bookingIdList: {
      name: 'Booking ID',
      path: '/booking-id-list',
      title: 'Booking ID',
    },
    saleManagement: {
      name: 'Sale Management',
      path: '/tools/sale-management',
      title: 'Sale Management',
      translationKey: 'kpiDashboard.tab.saleManagement',
    },
    kpiDashboard: {
      name: 'KPI Dashboard',
      path: '/tools/kpi-dashboard',
      title: 'KPI Dashboard',
      translationKey: 'kpiDashboard.tab.kpiDashboard',
    },
    businessAnalytics: {
      name: 'Business Analytics',
      path: '/tools/kpi-dashboard/business-analytics',
      title: 'Business Analytics',
      translationKey: 'kpiDashboard.tab.businessAnalytics',
    },
    revenueStaff: {
      name: 'Revenue by staff',
      path: '/tools/kpi-dashboard/business-analytics/revenue-staff',
      title: 'Revenue by staff',
    },
    locationPerformance: {
      name: 'Location Performance',
      path: '/tools/kpi-dashboard/business-analytics/location-performance',
      title: 'Location Performance',
    },
    staffPerformance: {
      name: 'Staff Performance',
      path: '/tools/kpi-dashboard/business-analytics/staff-performance',
      title: 'Staff Performance',
    },
    topTrending: {
      name: 'Top trending services',
      path: '/tools/kpi-dashboard/business-analytics/top-trending',
      title: 'Top trending services',
    },
    createSaleManagement: {
      name: 'Create KPI for sale',
      path: '/tools/sale-management/create-sale-management',
      title: 'Create KPI for sale',
    },
    tools: {
      name: 'Tools',
      path: '/tools',
      title: 'Tools',
      translationKey: 'tools',
    },
    locations: {
      name: 'Locations',
      path: '/tools/locations',
      title: 'Locations',
      translationKey: 'location.breadcrumbs.list',
    },
    services: {
      name: 'Services',
      path: '/tools/services',
      title: 'Services',
      translationKey: 'service.breadcrumbs.list',
    },
    therapists: {
      name: 'Therapists',
      path: '/tools/therapists',
      title: 'Therapists',
      translationKey: 'therapist.breadcrumbs.list',
    },
    revenueCompass: {
      name: 'Revenue Compass',
      path: '/tools/revenue-compass',
      title: 'Revenue Compass',
    },
    planner: {
      name: 'Roster',
      path: '/tools/planner',
      title: 'Roster',
    },
    roster: {
      name: 'Day',
      path: '/roster',
      title: 'Roster',
    },
    rosterMonth: {
      name: 'Month',
      path: '/roster-month',
      title: 'Month',
    },
    privacyAndTerm: {
      name: 'Privacy & Term',
      path: '/tools/privacy-and-term',
      title: 'Privacy & Term',
    },
    brands: {
      name: 'Brands',
      path: '/tools/brands',
      title: 'Brands',
      translationKey: 'brand.breadcrumbs.list',
    },
    brandManagement: {
      name: 'Brand Management',
      path: '/tools/brand-management',
      title: 'Brand Management',
    },
    transactionManagement: {
      name: 'Transaction Management',
      path: '/tools/transaction-management',
      title: 'Transaction Management',
    },
    servicesGroup: {
      name: 'Services Group',
      path: '/tools/services-group',
      title: 'Services Group',
      translationKey: 'serviceGroup.breadcrumbs.list',
    },
    timesheet: {
      name: 'Timesheet',
      path: '/tools/timesheet',
      title: 'Timesheet',
    },
    attendance: {
      name: 'Attendance',
      path: '/attendance',
      title: 'Attendance',
    },
    createServicesGroup: {
      name: 'Create Services Group',
      path: '/tools/services-group/create-services-group',
      title: 'Create Services Group',
      translationKey: 'serviceGroup.breadcrumbs.create',
    },
    customerManagement: {
      name: 'Customer Management',
      path: '/tools/customer-management',
      title: 'Customer Management',
    },
    memberRules: {
      name: 'Member Rules',
      path: '/tools/member-rules',
      title: 'Member Rules',
    },
    couponManagement: {
      name: 'Coupon Management',
      path: '/tools/coupon-management',
      title: 'Coupon Management',
    },
    couponStats: {
      name: 'Coupon Stats',
      path: '/tools/coupon-stats',
      title: 'Coupon Stats',
    },
    createLocations: {
      name: 'Create Location',
      path: '/tools/locations/create-locations',
      title: 'Create Location',
      translationKey: 'location.breadcrumbs.create',
    },
    createServices: {
      name: 'Create Services',
      path: '/tools/services/create-services',
      title: 'Create Services',
      translationKey: 'service.breadcrumbs.create',
    },
    createTherapists: {
      name: 'Create Therapists',
      path: '/tools/therapists/create-therapists',
      title: 'Create Therapists',
      translationKey: 'therapist.breadcrumbs.create',
    },
    consentForm: {
      name: 'Consent Form',
      path: '/tools/consent-form',
      title: 'Consent Form',
    },
    instructions: {
      name: 'Instructions',
      path: '/tools/instructions',
      title: 'Instructions',
    },
    profile: {
      name: 'Profile',
      path: '/profile',
      title: 'Profile',
    },
    editPassword: {
      name: 'Edit password',
      path: '/edit-password',
      title: 'Edit password',
    },
    account: {
      name: 'Account',
      path: '/tools/role-access/account',
      title: 'Account',
    },
  },
  dynamicRoutes: {
    'brands/:id': {
      name: 'Brands Details',
      path: '/tools/brands/:id',
      title: 'Brands Detail',
      translationKey: 'brand.breadcrumbs.detail',
      getPath(id) {
        return this.path.replace(':id', id);
      },
      getTitle(id) {
        return `${this.name} ${id}`;
      },
      getBreadcrumb(id) {
        return {
          name: this.getTitle(id),
          path: this.getPath(id),
        };
      },
    },
    'locations/:id': {
      name: 'Location Details',
      path: '/tools/locations/:id',
      title: 'Location Detail',
      translationKey: 'location.breadcrumbs.detail',
      getPath(id) {
        return this.path.replace(':id', id);
      },
      getTitle(id) {
        return `${this.name} ${id}`;
      },
      getBreadcrumb(id) {
        return {
          name: this.getTitle(id),
          path: this.getPath(id),
        };
      },
    },
    'services/:id': {
      name: 'Service Detail',
      path: '/tools/services/:id',
      title: 'Service Detail',
      translationKey: 'service.breadcrumbs.detail',
      getPath(id) {
        return this.path.replace(':id', id);
      },
      getTitle(id) {
        return `${this.name} ${id}`;
      },
      getBreadcrumb(id) {
        return {
          name: this.getTitle(id),
          path: this.getPath(id),
        };
      },
    },
    'sale-management/create-sale-management?saleId=:saleId': {
      name: 'Create KPI for sale',
      path: '/tools/sale-management/create-sale-management?saleId=:saleId',
      title: 'Create KPI for sale',
      getPath(saleId) {
        return this.path.replace(':saleId', saleId);
      },
    },
    'customer-management/:id': {
      name: 'Edit Customer',
      path: '/tools/customer-management/:id',
      title: 'Edit Customer',
      getPath(id) {
        return this.path.replace(':id', id);
      },
      getTitle(id) {
        return `${this.name} ${id}`;
      },
      getBreadcrumb(id) {
        return {
          name: this.getTitle(id),
          path: this.getPath(id),
        };
      },
    },
    'account/:userId': {
      name: 'Account Details',
      path: '/tools/role-access/account/:userId',
      title: 'Account Details',
      getPath(userId) {
        return this.path.replace(':userId', userId);
      },
      getTitle(userId) {
        return `${this.name} ${userId}`;
      },
      getBreadcrumb(userId) {
        return {
          name: this.getTitle(userId),
          path: this.getPath(userId),
        };
      },
    },
    'services-group/:id': {
      name: 'Edit Services Group',
      path: '/tools/services-group/:id',
      title: 'Edit Services Group',
      translationKey: 'serviceGroup.breadcrumbs.edit',
      getPath(id) {
        return this.path.replace(':id', id);
      },
      getTitle(id) {
        return `${this.name} ${id}`;
      },
      getBreadcrumb(id) {
        return {
          name: this.getTitle(id),
          path: this.getPath(id),
        };
      },
    },
    'therapists/:id': {
      name: 'Therapist Details',
      path: '/tools/therapists/:id',
      title: 'Therapist Detail',
      translationKey: 'therapist.breadcrumbs.detail',
      getPath(id) {
        return this.path.replace(':id', id);
      },
      getTitle(id) {
        return `${this.name} ${id}`;
      },
      getBreadcrumb(id) {
        return {
          name: this.getTitle(id),
          path: this.getPath(id),
        };
      },
    },
    'role-access/:id': {
      name: 'Role Detail',
      path: '/tools/role-access/:id',
      title: 'Role Detail',
      getPath(id) {
        return this.path.replace(':id', id);
      },
      getTitle(id) {
        return `${this.name} ${id}`;
      },
      getBreadcrumb(id) {
        return {
          name: this.getTitle(id),
          path: this.getPath(id),
        };
      },
    },
    'services/edit/:id': {
      name: 'Edit Service',
      path: '/tools/services/edit/:id',
      title: 'Edit Service',
      translationKey: 'service.breadcrumbs.edit',
      getPath(id) {
        return this.path.replace(':id', id);
      },
      getTitle(id) {
        return `${this.name} ${id}`;
      },
      getBreadcrumb(id) {
        return {
          name: this.getTitle(id),
          path: this.getPath(id),
        };
      },
    },
    'sale-management/create-sale-management/:saleId': {
      name: 'Create KPI for sale',
      path: '/tools/sale-management/create-sale-management/:saleId',
      title: 'Create KPI for sale',
      getPath(saleId) {
        return this.path.replace(':saleId', saleId);
      },
    },
  },
};

// Helper functions
export const getRouteByPath = path => {
  // Check static routes first
  const staticRoute = Object.values(pathRoutes.staticRoutes).find(route => route.path === path);
  if (staticRoute) return staticRoute;

  // Check dynamic routes
  const dynamicRoute = Object.values(pathRoutes.dynamicRoutes).find(route => {
    const pattern = route.path.replace(/:[^/]+/g, '[^/]+');
    const regex = new RegExp(`^${pattern}$`);
    return regex.test(path);
  });

  return dynamicRoute;
};

export const getRouteTitle = (path, params = {}) => {
  const route = getRouteByPath(path);
  if (!route) return 'Eye Design';

  if (route.getTitle && params.id) {
    return route.getTitle(params.id);
  }

  return route.title;
};

// New helper functions for dynamic routes
export const getDynamicRoutePath = (routeKey, id) => {
  const route = pathRoutes.dynamicRoutes[routeKey];
  if (!route || !route.getPath) return null;
  return route.getPath(id);
};

export const getDynamicRouteBreadcrumb = (routeKey, id) => {
  const route = pathRoutes.dynamicRoutes[routeKey];
  if (!route || !route.getBreadcrumb) return null;
  return route.getBreadcrumb(id);
};

// Example usage:
// const locationPath = getDynamicRoutePath('locations/:id', '123');
// const locationBreadcrumb = getDynamicRouteBreadcrumb('locations/:id', '123');
