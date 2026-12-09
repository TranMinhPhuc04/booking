// Permission modules constants
export const PERMISSION_MODULES = {
  BOOKING: 'booking',
  BOOKING_LIST: 'booking_list',
  BRAND_MANAGEMENT: 'brand-management',
  BRANDS: 'brands',
  CONSENT_FORM: 'consent_form',
  CUSTOMERS: 'customers',
  LOCATIONS: 'locations',
  PRIVACY: 'privacy',
  PROMOTION: 'promotion',
  REVENUE: 'revenue',
  ROSTER: 'roster',
  SALE: 'sale',
  SERVICE_GROUPS: 'service_groups',
  SERVICES: 'services',
  THERAPISTS: 'therapists',
  TRANSACTIONS: 'transactions',
};

// Permission actions constants
export const PERMISSION_ACTIONS = {
  MANAGE: 'manage',
  VIEW: 'view',
};

// Booking permissions
export const BOOKING_PERMISSIONS = {
  MANAGE: {
    CANCEL: 'booking.manage.cancel',
    CHECKOUT_SERVICE_BOOKING: 'booking.manage.checkout-service-booking',
    COMMENT_BOOKING: 'booking.manage.comment-booking',
    COMPLETE_SERVICE_BOOKING: 'booking.manage.complete-service-booking',
    CONFIRM_UNCONFIRM: 'booking.manage.confirm-unconfirm',
    CREATE: 'booking.manage.create',
    DEPOSIT_SERVICE_BOOKING: 'booking.manage.deposit-service-booking',
    DISCOUNT_SERVICE_BOOKING: 'booking.manage.discount-service-booking',
    EDIT_BOOKING: 'booking.manage.edit-booking',
    RESCHEDULE_SERVICE_BOOKING: 'booking.manage.reschedule-service-booking',
    SALE_NOTE_IMAGE: 'booking.manage.sale-note-image',
    START_SERVICE_BOOKING: 'booking.manage.start-service-booking',
    WALK_IN: 'booking.manage.walk-in',
  },
  VIEW: {
    CLIENT_INFORMATION: 'booking.view.client-information',
    CONSENT_FORM: 'booking.view.consent_form',
    PAYMENT_HISTORY: 'booking.view.payment_history',
    VIEW_BOOKING_PAGE: 'booking.view.view_booking_page',
    VIEW_COMMENT: 'booking.view.view_comment',
    ASSIGNED_ONLY: 'booking.view.assigned_only',
    LOCATION_REVENUE: 'booking.view.location_revenue',
  },
};

// Booking List permissions
export const BOOKING_LIST_PERMISSIONS = {
  MANAGE: {
    CHANGE_CREATE_BY: 'booking_list.manage.change-create-by',
    EXPORT_FILE: 'booking_list.manage.export-file',
  },
  VIEW: {
    BOOKING_ID_PAGE: 'booking_list.view.bookingid-page',
  },
};

// Brand Management permissions
export const BRAND_MANAGEMENT_PERMISSIONS = {
  MANAGE: {
    ASSIGN_BRAND: 'brand-management.manage.assign_brand',
    REGISTER_USER: 'brand-management.manage.register_user',
    UNASSIGN_BRAND: 'brand-management.manage.unassign_brand',
  },
  VIEW: {
    BRAND_PAGE: 'brand-management.view.brand-page',
  },
};

// Brands permissions
export const BRANDS_PERMISSIONS = {
  MANAGE: {
    CREATE: 'brands.manage.create',
    EDIT: 'brands.manage.edit',
    ENABLE: 'brands.manage.enable',
  },
  VIEW: {
    BRANDS_PAGE: 'brands.view.brands-page',
    DETAIL_PAGE: 'brands.view.detail-page',
  },
};

// Consent Form permissions
export const CONSENT_FORM_PERMISSIONS = {
  MANAGE: {
    ADD_QUESTION: 'consent_form.manage.add-question',
    CREATE: 'consent_form.manage.create',
    DELETE: 'consent_form.manage.delete',
    EDIT: 'consent_form.manage.edit',
  },
  VIEW: {
    CONSENT_FORM_PAGE: 'consent_form.view.consent-form-page',
    DETAIL_PAGE: 'consent_form.view.detail-page',
  },
};

// Customers permissions
export const CUSTOMERS_PERMISSIONS = {
  MANAGE: {
    CREATE: 'customers.manage.create',
    DELETE: 'customers.manage.delete',
    EDIT: 'customers.manage.edit',
  },
  VIEW: {
    CUSTOMER_PAGE: 'customers.view.customer-page',
    DETAIL_PAGE: 'customers.view.detail-page',
  },
};

// Instructions permissions
export const INSTRUCTIONS_PERMISSIONS = {
  MANAGE: {
    CREATE: 'instructions.manage.create',
    DELETE: 'instructions.manage.delete',
    EDIT: 'instructions.manage.edit',
  },
  VIEW: {
    INSTRUCTIONS_PAGE: 'instructions.view.all',
  },
};

// Locations permissions
export const LOCATIONS_PERMISSIONS = {
  MANAGE: {
    CREATE: 'locations.manage.create',
    DELETE: 'locations.manage.delete',
    EDIT: 'locations.manage.edit',
    ENABLE: 'locations.manage.enable',
  },
  VIEW: {
    DETAIL_PAGE: 'locations.view.detail-page',
    LOCATION_PAGE: 'locations.view.location-page',
  },
};

// Privacy permissions
export const PRIVACY_PERMISSIONS = {
  MANAGE: {
    EDIT_PRIVACY: 'privacy.manage.edit_privacy',
    EDIT_TERM: 'privacy.manage.edit_term',
  },
  VIEW: {
    PRIVACY_TERM_PAGE: 'privacy.view.privacy-term-page',
  },
};

// Promotion permissions
export const PROMOTION_PERMISSIONS = {
  MANAGE: {
    DELETE_COUPON: 'promotion.manage.delete-coupon',
  },
  VIEW: {
    COUPON_PAGE: 'promotion.view.coupon-page',
    VOUCHER_PAGE: 'promotion.view.voucher-page',
  },
};

// Revenue permissions
export const REVENUE_PERMISSIONS = {
  MANAGE: {
    EDIT: 'revenue.manage.edit',
  },
  VIEW: {
    REVENUE_PAGE: 'revenue.view.revenue-page',
  },
};

// Roster permissions
export const ROSTER_PERMISSIONS = {
  MANAGE: {
    REGISTER: 'roster.manage.register',
    REMOVE: 'roster.manage.remove',
  },
  VIEW: {
    ROSTER_PAGE: 'roster.view.roster-page',
  },
};

// Sale permissions
export const SALE_PERMISSIONS = {
  MANAGE: {
    ADD_SALE_PERSON_KPIS: 'sale.manage.add_sale_person_kpis',
    EDIT_SALE_PERSON_KPIS: 'sale.manage.edit_sale_person_kpis',
  },
  VIEW: {
    BUSINESS_ANALYTICS: 'sale.view.business_analytics',
    OVERVIEW_DASHBOARD: 'sale.view.overview_dashboard',
    SALE_PERSON_KPIS: 'sale.view.sale_person_kpis',
  },
};

// Service Groups permissions
export const SERVICE_GROUPS_PERMISSIONS = {
  MANAGE: {
    CREATE: 'service_groups.manage.create',
    DELETE: 'service_groups.manage.delete',
    EDIT: 'service_groups.manage.edit',
  },
  VIEW: {
    DETAIL_SERVICE_GROUPS: 'service_groups.view.detail-service-groups',
    SERVICE_GROUP_PAGE: 'service_groups.view.service-group-page',
  },
};

// Services permissions
export const SERVICES_PERMISSIONS = {
  MANAGE: {
    CREATE: 'services.manage.create',
    DELETE: 'services.manage.delete',
    EDIT: 'services.manage.edit',
    ENABLE: 'services.manage.enable',
  },
  VIEW: {
    DETAIL_PAGE: 'services.view.detail-page',
    SERVICES_PAGE: 'services.view.services-page',
  },
};

// Therapists permissions
export const THERAPISTS_PERMISSIONS = {
  MANAGE: {
    CREATE: 'therapists.manage.create',
    DELETE: 'therapists.manage.delete',
    EDIT: 'therapists.manage.edit',
    ENABLE: 'therapists.manage.enable',
  },
  VIEW: {
    DETAIL_PAGE: 'therapists.view.detail-page',
    THERAPIST_PAGE: 'therapists.view.therapist-page',
  },
};

// Transactions permissions
export const TRANSACTIONS_PERMISSIONS = {
  VIEW: {
    TRANSACTIONS_PAGE: 'transactions.view.transactions-page',
  },
};

// Timesheet permissions
export const TIMESHEET_PERMISSIONS = {
  VIEW: {
    ALL: 'timesheet.view.all',
  },
};

export const ROLE_ACCESS_PERMISSIONS = {
  VIEW: {
    ROLE_ACCESS_PAGE: 'role.view.role_management',
  },
};

export const MESSAGE_TEMPLATE_PERMISSIONS = {
  VIEW: {
    MESSAGE_TEMPLATE_PAGE: 'message-template.view.message-template-page',
  },
};

export const LOYALTY_PERMISSIONS = {
  VIEW: {
    LOYALTY_PAGE: 'loyalty.view.loyalty-page',
  },
};
