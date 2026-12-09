import {
  LocationIcon,
  Services,
  Customer,
  Therapist,
  MessageTemplate,
  Revenue,
  Planner,
  RoleAccess,
  Payment,
  Promotion,
  Loyalty,
  SaleTeams,
  Transaction,
} from '../components/Icons';
import PrivacyIcon from '../components/Icons/PrivacyIcon';
import {
  BRANDS_PERMISSIONS,
  CONSENT_FORM_PERMISSIONS,
  CUSTOMERS_PERMISSIONS,
  INSTRUCTIONS_PERMISSIONS,
  LOCATIONS_PERMISSIONS,
  LOYALTY_PERMISSIONS,
  MESSAGE_TEMPLATE_PERMISSIONS,
  PRIVACY_PERMISSIONS,
  PROMOTION_PERMISSIONS,
  REVENUE_PERMISSIONS,
  ROLE_ACCESS_PERMISSIONS,
  ROSTER_PERMISSIONS,
  SALE_PERMISSIONS,
  SERVICE_GROUPS_PERMISSIONS,
  SERVICES_PERMISSIONS,
  THERAPISTS_PERMISSIONS,
  TRANSACTIONS_PERMISSIONS,
  TIMESHEET_PERMISSIONS,
} from './permission.js';
import { usePermissions } from '../context/PermissionContext';

export const toolMenu = () => {
  const { hasPermission } = usePermissions();
  return [
  {
    name: 'Location',
    icon: <LocationIcon />,
    path: hasPermission(LOCATIONS_PERMISSIONS.VIEW.LOCATION_PAGE)
      ? '/tools/locations'
      : hasPermission(BRANDS_PERMISSIONS.VIEW.BRANDS_PAGE)
      ? '/tools/brands'
      : '/tools/locations',
    permissionKey: LOCATIONS_PERMISSIONS.VIEW.LOCATION_PAGE,
    isActive: hasPermission(LOCATIONS_PERMISSIONS.VIEW.LOCATION_PAGE) || hasPermission(BRANDS_PERMISSIONS.VIEW.BRANDS_PAGE),
  },
  {
    name: 'Services',
    icon: <Services />,
    path: hasPermission(SERVICES_PERMISSIONS.VIEW.SERVICES_PAGE) 
      ? '/tools/services' 
      : hasPermission(SERVICE_GROUPS_PERMISSIONS.VIEW.SERVICE_GROUP_PAGE)
      ? '/tools/services-group'
      : '/tools/services',
    permissionKey: SERVICES_PERMISSIONS.VIEW.SERVICES_PAGE,
    isActive: hasPermission(SERVICES_PERMISSIONS.VIEW.SERVICES_PAGE) || hasPermission(SERVICE_GROUPS_PERMISSIONS.VIEW.SERVICE_GROUP_PAGE),
  },
  {
    name: 'Role Access',
    icon: <RoleAccess />,
    path: '/tools/role-access',
    permissionKey: ROLE_ACCESS_PERMISSIONS.VIEW.ROLE_ACCESS_PAGE,
    isActive: hasPermission(ROLE_ACCESS_PERMISSIONS.VIEW.ROLE_ACCESS_PAGE),
  },
  {
    name: 'Revenue',
    icon: <Revenue />,
    path: '/tools/revenue-compass',
    permissionKey: REVENUE_PERMISSIONS.VIEW.REVENUE_PAGE,
    isActive: hasPermission(REVENUE_PERMISSIONS.VIEW.REVENUE_PAGE),
  },
  {
    name: 'Therapists',
    icon: <Therapist />,
    path: '/tools/therapists',
    permissionKey: THERAPISTS_PERMISSIONS.VIEW.THERAPIST_PAGE,
    isActive: hasPermission(THERAPISTS_PERMISSIONS.VIEW.THERAPIST_PAGE),
  },
  {
    name: 'Timesheet',
    icon: <Planner />,
    path: '/tools/timesheet',
    permissionKey: TIMESHEET_PERMISSIONS.VIEW.ALL,
    isActive: true,
  },
  {
    name: 'Msg Template',
    icon: <MessageTemplate />,
    path: '/tools/message-template',
    permissionKey: MESSAGE_TEMPLATE_PERMISSIONS.VIEW.MESSAGE_TEMPLATE_PAGE,
    isActive: hasPermission(MESSAGE_TEMPLATE_PERMISSIONS.VIEW.MESSAGE_TEMPLATE_PAGE),
  },
  {
    name: 'Customer',
    icon: <Customer />,
    path: '/tools/customer-management',
    permissionKey: CUSTOMERS_PERMISSIONS.VIEW.CUSTOMER_PAGE,
    isActive: hasPermission(CUSTOMERS_PERMISSIONS.VIEW.CUSTOMER_PAGE),
  },
  {
    name: 'Promotion',
    icon: <Promotion />,
    path: hasPermission(PROMOTION_PERMISSIONS.VIEW.COUPON_PAGE)
      ? '/tools/coupon-management'
      : hasPermission(PROMOTION_PERMISSIONS.VIEW.VOUCHER_PAGE)
      ? '/tools/coupon-stats'
      : '/tools/coupon-management',
    permissionKey: PROMOTION_PERMISSIONS.VIEW.COUPON_PAGE,
    isActive: hasPermission(PROMOTION_PERMISSIONS.VIEW.COUPON_PAGE) || hasPermission(PROMOTION_PERMISSIONS.VIEW.VOUCHER_PAGE),
  },
  {
    name: 'Privacy & Term',
    icon: <PrivacyIcon />,
    path: '/tools/privacy-and-term',
    permissionKey: PRIVACY_PERMISSIONS.VIEW.PRIVACY_TERM_PAGE,
    isActive: hasPermission(PRIVACY_PERMISSIONS.VIEW.PRIVACY_TERM_PAGE),
  },
  {
    name: 'Loyalty',
    icon: <Loyalty />,
    path: '/tools/loyalty',
    permissionKey: LOYALTY_PERMISSIONS.VIEW.LOYALTY_PAGE,
    isActive: hasPermission(LOYALTY_PERMISSIONS.VIEW.LOYALTY_PAGE),
  },
  {
    name: 'Roster',
    icon: <Planner />,
    path: '/tools/planner',
    permissionKey: ROSTER_PERMISSIONS.VIEW.ROSTER_PAGE,
    isActive: hasPermission(ROSTER_PERMISSIONS.VIEW.ROSTER_PAGE),
  },
  {
    name: 'Brand',
    icon: <RoleAccess />,
    path: '/tools/brand-management',
    permissionKey: BRANDS_PERMISSIONS.VIEW.BRANDS_PAGE,
    isActive: hasPermission(BRANDS_PERMISSIONS.VIEW.BRANDS_PAGE),
  },
  {
    name: 'Service Group',
    icon: <Services />,
    path: '/tools/services-group',
    permissionKey: SERVICE_GROUPS_PERMISSIONS.VIEW.SERVICE_GROUP_PAGE,
        isActive: hasPermission(SERVICE_GROUPS_PERMISSIONS.VIEW.SERVICE_GROUP_PAGE),
  },
  {
    name: 'Sale Teams',
    icon: <SaleTeams />,
    path: '/tools/kpi-dashboard',
    permissionKey: SALE_PERMISSIONS.VIEW.OVERVIEW_DASHBOARD,
    isActive: hasPermission(SALE_PERMISSIONS.VIEW.OVERVIEW_DASHBOARD) || hasPermission(SALE_PERMISSIONS.VIEW.BUSINESS_ANALYTICS) || hasPermission(SALE_PERMISSIONS.VIEW.SALE_PERSON_KPIS),
  },
  {
    name: 'Transaction',
    icon: <Transaction />,
    path: '/tools/transaction-management',
    permissionKey: TRANSACTIONS_PERMISSIONS.VIEW.TRANSACTIONS_PAGE,
    isActive: hasPermission(TRANSACTIONS_PERMISSIONS.VIEW.TRANSACTIONS_PAGE),
  },
  {
    name: 'Consent Form',
    icon: <Transaction />,
    path: '/tools/consent-form',
    permissionKey: CONSENT_FORM_PERMISSIONS.VIEW.CONSENT_FORM_PAGE,
    isActive: hasPermission(CONSENT_FORM_PERMISSIONS.VIEW.CONSENT_FORM_PAGE),
  },
  {
    name: 'Instructions',
    icon: <Transaction />,
    path: '/tools/instructions',
    permissionKey: INSTRUCTIONS_PERMISSIONS.VIEW.INSTRUCTIONS_PAGE,
    isActive: hasPermission(INSTRUCTIONS_PERMISSIONS.VIEW.INSTRUCTIONS_PAGE),
  },
];
};