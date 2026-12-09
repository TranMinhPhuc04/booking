import {
  CalendarOutlined,
  DashboardOutlined,
  CustomerServiceOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons';
import { Scissors, Tool, DollarSign, Tag } from 'feather-icons-react';
import RoomIcon from '@mui/icons-material/Room';
import { ROLES } from '../constants/role';
import { pathRoutes } from './breadcrumbPaths';

const icons = {
  DashboardOutlined,
  RoomIcon,
  CustomerServiceOutlined,
  UsergroupAddOutlined,
  CalendarOutlined,
  Scissors,
  Tool,
  DollarSign,
  Tag,
};

const menuItems = [
  {
    id: 'group-dashboard',
    title: 'Dashboard',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.THERAPIST, ROLES.SALES],
    children: [
      {
        id: 'dashboard',
        title: 'Dashboard',
        type: 'item',
        url: '/',
        icon: icons.DashboardOutlined,
      },
    ],
  },
  {
    id: 'group-location',
    title: 'Location',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN],
    children: [
      {
        id: 'location',
        title: 'Location',
        type: 'item',
        url: '/locations',
        icon: icons.RoomIcon,
      },
    ],
  },
  {
    id: 'group-services-groups',
    title: 'Services Groups',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN],
    children: [
      {
        id: 'services-groups',
        title: 'Services Groups',
        type: 'item',
        url: '/services-group',
        icon: icons.Scissors,
      },
    ],
  },
  {
    id: 'group-services',
    title: 'Services',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN],
    children: [
      {
        id: 'services',
        title: 'Services',
        type: 'item',
        url: '/services',
        icon: icons.CustomerServiceOutlined,
      },
    ],
  },
  {
    id: 'group-therapists',
    title: 'Therapist',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.SALES],
    children: [
      {
        id: 'therapists',
        title: 'Therapists',
        type: 'item',
        url: '/therapists',
        icon: icons.UsergroupAddOutlined,
      },
    ],
  },
  {
    id: 'group-rosters',
    title: 'Rosters Calendar',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.THERAPIST, ROLES.SALES],
    children: [
      {
        id: 'rosters',
        title: 'Rosters',
        type: 'item',
        url: pathRoutes.staticRoutes.roster.path,
        icon: icons.CalendarOutlined,
      },
    ],
  },
  {
    id: 'group-planner',
    title: 'Planner',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN],
    children: [
      {
        id: 'planner',
        title: 'Planner',
        type: 'item',
        url: '/planner',
        icon: icons.Tool,
      },
    ],
  },
  {
    id: 'group-transaction',
    title: 'Transaction',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.SALES],
    children: [
      {
        id: 'transaction',
        title: 'Transaction',
        type: 'item',
        url: '/transactionManagement',
        icon: icons.DollarSign,
      },
    ],
  },
  {
    id: 'group-MemberRules',
    title: 'MemberRules',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.SALES],
    children: [
      {
        id: 'MemberRules',
        title: 'MemberRules',
        type: 'item',
        url: '/MemberRules',
        icon: icons.DollarSign,
      },
    ],
  },
  {
    id: 'group-BrandManagement',
    title: 'BrandManagement',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.SALES],
    children: [
      {
        id: 'CustomerManagement',
        title: 'CustomerManagement',
        type: 'item',
        url: '/CustomerManagement',
        icon: icons.DollarSign,
      },
    ],
  },
  {
    id: 'group-coupon-management',
    title: 'Coupon Management',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.SALES],
    children: [
      {
        id: 'coupon-management',
        title: 'Coupon Management',
        type: 'item',
        url: pathRoutes.staticRoutes.couponManagement.path,
        icon: icons.Tag,
      },
    ],
  },
  {
    id: 'group-revenue-compass',
    title: 'Revenue Compass',
    type: 'group',
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN],
    children: [
      {
        id: 'revenue-compass',
        title: 'Revenue Compass',
        type: 'item',
        url: '/revenue-compass',
        icon: icons.DollarSign,
      },
    ],
  },
];

export default menuItems;
