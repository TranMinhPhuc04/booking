import { lazy } from 'react';
import { HomeLayout, AuthLayout, AuthLayoutV2, TherapistLayout } from '../layouts';
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute';
import { pathRoutes } from './breadcrumbPaths';
import { TenantProvider } from '../context/TenantContext';
import { LocationProvider } from '../context/LocationContext';
import { PermissionProvider } from '../context/PermissionContext';
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute';
import CalendarV2 from '../pages/CalendarV2/CalendarV2';
const ConsentForm = lazy(() => import('../pages/ConsentForm/ConsentForm'));
const Instructions = lazy(() => import('../pages/Instructions/Instructions'));
const CreateServiceGroup = lazy(() => import('../pages/Category/Children/CreateServiceGroup'));
const EditCustomer = lazy(() => import('../pages/CustomerManagement/Children/EditCustomer'));
const NotFound = lazy(() => import('../pages/NotFound'));
const TherapistBookingList = lazy(
  () => import('../pages/TherapistBookingList/TherapistBookingList')
);
const CustomerManagement = lazy(() => import('../pages/CustomerManagement'));
const MemberRules = lazy(() => import('../pages/MemberRules'));
const KPIDetail = lazy(() => import('../pages/SaleManagement/KPIDetail'));
const ADDKPIV2 = lazy(() => import('../pages/SaleManagement/Children/AddKPIV2'));
const BrandManagement = lazy(() => import('../pages/BrandManagement'));
const SaleManagement = lazy(() => import('../pages/SaleManagement'));
const Timesheet = lazy(() => import('../pages/Attendance/Timesheet'));
const Attendance = lazy(() => import('../pages/Attendance/Attendance'));
const PrivacyAndTerm = lazy(() => import('../pages/PrivacyAndTerm/PrivacyAndTerm'));
const Home = lazy(() => import('../pages/Home'));
const Login = lazy(() => import('../pages/Auth/Login'));
const ForgotPassword = lazy(() => import('../pages/Auth/ForgotPassword'));
const ConfirmForgotPassword = lazy(
  () => import('../components/Auth/ForgotPassword/ConfirmForgotPassword')
);
const ChangePassword = lazy(() => import('../components/Auth/ForgotPassword/ChangePassword'));
const SuccessScreen = lazy(() => import('../components/Auth/ForgotPassword/SuccessScreen'));
const Location = lazy(() => import('../pages/Location/Location'));
const Brands = lazy(() => import('../pages/Brands/Brands'));
const CreateLocation = lazy(() => import('../pages/Location/Children/CreateLocation'));
const DetailLocation = lazy(() => import('../pages/Location/Children/DetailLocation'));
const Services = lazy(() => import('../pages/Services'));
const CreateServices = lazy(() => import('../pages/Services/Children/CreateServices'));
const DetailServices = lazy(() => import('../pages/Services/Children/DetailServices'));
const UpdateServices = lazy(() => import('../pages/Services/Children/UpdateServices'));
const Therapists = lazy(() => import('../pages/Therapists'));
const CreateTherapists = lazy(() => import('../pages/Therapists/Children/CreateTherapists'));
const DetailTherapist = lazy(() => import('../pages/Therapists/Children/DetailTherapist'));
const RosterCalendar = lazy(() => import('../pages/RosterCalendar'));
const RosterMonth = lazy(() => import('../pages/RosterCalendar/RosterMonth'));
const Planning = lazy(() => import('../pages/Planning'));
const TransactionManagement = lazy(() => import('../pages/TransactionManagement'));
const RevenueCompass = lazy(() => import('../pages/RevenueCompass'));
const BookingIdList = lazy(() => import('../pages/BookingIdList'));
const Profile = lazy(() => import('../pages/Profile/Profile'));
const CouponManagement = lazy(() => import('../pages/CouponManagement'));
const DetailBrand = lazy(() => import('./../pages/Brands/Children/DetailBrand'));
const RoleAccess = lazy(() => import('../pages/RoleAccess/RoleAccess'));
const RoleDetail = lazy(() => import('../pages/RoleAccess/Children/RoleDetail'));
const Account = lazy(() => import('../pages/Account/Account'));
const ChangePasswordProfile = lazy(() => import('./../pages/Profile/ChangePassword'));

const routes = [
  {
    path: '/',
    element: (
      <TenantProvider>
        <LocationProvider>
          <PermissionProvider>
            <HomeLayout />
          </PermissionProvider>
        </LocationProvider>
      </TenantProvider>
    ),
    children: [
      {
        path: pathRoutes.staticRoutes.profile.path,
        element: <Profile />,
      },
      {
        path: pathRoutes.staticRoutes.editPassword.path,
        element: <ChangePasswordProfile />,
      },
      {
        index: true,
        element: <Home />,
      },
      {
        path: pathRoutes.staticRoutes.locations.path,
        element: (
          <ProtectedRoute moduleName="locations" viewName="location-page">
            <Location />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.brands.path,
        element: <Brands />,
      },
      {
        path: pathRoutes.staticRoutes.createLocations.path,
        element: (
          <ProtectedRoute moduleName="locations" manageName="create">
            <CreateLocation />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.dynamicRoutes['locations/:id'].path,
        element: (
          <ProtectedRoute moduleName="locations" viewName="detail-page">
            <DetailLocation />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.services.path,
        element: (
          <ProtectedRoute moduleName="services" viewName="services-page">
            <Services />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.servicesGroup.path,
        element: (
          <ProtectedRoute moduleName="service_groups" viewName="service-group-page">
            <Services />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.createServicesGroup.path,
        element: (
          <ProtectedRoute moduleName="service_groups" manageName="create">
            <CreateServiceGroup />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.dynamicRoutes['services-group/:id'].path,
        element: (
          <ProtectedRoute moduleName="service_groups" viewName="detail-service-groups">
            <CreateServiceGroup />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.createServices.path,
        element: (
          <ProtectedRoute moduleName="services" manageName="create">
            <CreateServices />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.dynamicRoutes['services/:id'].path,
        element: (
          <ProtectedRoute moduleName="services" viewName="detail-page">
            <DetailServices />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.dynamicRoutes['services/edit/:id'].path,
        element: (
          <ProtectedRoute moduleName="services" manageName="edit">
            <UpdateServices />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.kpiDashboard.path,
        element: <SaleManagement />,
      },
      {
        path: pathRoutes.staticRoutes.therapists.path,
        element: (
          <ProtectedRoute moduleName="therapists" viewName="therapist-page">
            <Therapists />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.createTherapists.path,
        element: (
          <ProtectedRoute moduleName="therapists" manageName="create">
            <CreateTherapists />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.createSaleManagement.path,
        element: <ADDKPIV2 />,
      },
      {
        path: pathRoutes.dynamicRoutes['customer-management/:id'].path,
        element: <EditCustomer />,
      },
      {
        path: pathRoutes.dynamicRoutes['therapists/:id'].path,
        element: <DetailTherapist />,
      },
      {
        path: pathRoutes.staticRoutes.roster.path,
        element: (
          <ProtectedRoute moduleName="booking" viewName="view_booking_page">
            <RosterCalendar />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.rosterMonth.path,
        element: <RosterMonth />,
      },
      {
        path: pathRoutes.staticRoutes.revenueCompass.path,
        element: <RevenueCompass />,
      },
      {
        path: pathRoutes.staticRoutes.planner.path,
        element: (
          <ProtectedRoute moduleName="roster" viewName="roster-page">
            <Planning />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.customerManagement.path,
        element: <CustomerManagement />,
      },
      {
        path: pathRoutes.staticRoutes.memberRules.path,
        element: <MemberRules />,
      },
      {
        path: pathRoutes.staticRoutes.couponManagement.path,
        element: <CouponManagement />,
      },
      {
        path: pathRoutes.staticRoutes.couponStats.path,
        element: <CouponManagement />,
      },
      {
        path: pathRoutes.staticRoutes.brandManagement.path,
        element: <BrandManagement />,
      },
      {
        path: pathRoutes.staticRoutes.privacyAndTerm.path,
        element: <PrivacyAndTerm />,
      },
      {
        path: pathRoutes.staticRoutes.transactionManagement.path,
        element: (
          <ProtectedRoute moduleName="transactions">
            <TransactionManagement />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.timesheet.path,
        element: (
          <ProtectedRoute moduleName="timesheet" viewName="all">
            <Timesheet />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.attendance.path,
        element: <Attendance />,
      },
      {
        path: pathRoutes.staticRoutes.bookingIdList.path,
        element: <BookingIdList />,
      },
      {
        path: pathRoutes.staticRoutes.consentForm.path,
        element: <ConsentForm />,
      },
      {
        path: pathRoutes.staticRoutes.instructions.path,
        element: (
          <ProtectedRoute moduleName="instructions" viewName="all">
            <Instructions />
          </ProtectedRoute>
        ),
      },
      {
        path: pathRoutes.staticRoutes.roleAccess.path,
        element: <RoleAccess />,
      },
      {
        path: pathRoutes.dynamicRoutes['role-access/:id'].path,
        element: <RoleDetail />,
      },
      {
        path: pathRoutes.dynamicRoutes['brands/:id'].path,
        element: <DetailBrand />,
      },
      {
        path: pathRoutes.dynamicRoutes['account/:userId'].path,
        element: <Account />,
      },
      {
        path: pathRoutes.staticRoutes.account.path,
        element: <Account />,
      },
      {
        path: "calendar",
        element: (

          <CalendarV2 />
        ),
      },
    ],
  },
  {
    path: '/login',
    element: (
      <AuthLayoutV2 showBackButton={false}>
        <Login />
      </AuthLayoutV2>
    ),
  },
  {
    path: '/forgot-password',
    element: <ForgotPassword />,
  },
  {
    path: '/forgot-password/confirm',
    element: <ConfirmForgotPassword />,
  },
  {
    path: '/forgot-password/change-password',
    element: <ChangePassword />,
  },
  {
    path: '/forgot-password/success',
    element: <SuccessScreen />,
  },
  {
    path: '/therapist',
    element: (
      <TenantProvider>
        <TherapistLayout />
      </TenantProvider>
    ),
    children: [
      {
        path: 'booking-list',
        element: <TherapistBookingList />,
      },
    ],
  },
  // Route for not found
  {
    path: '*',
    element: <NotFound />,
  },
];

export default routes;
