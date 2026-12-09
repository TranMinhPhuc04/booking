import { lazy } from 'react'
import { IRoute } from '../types/routes'
import { MainLayout } from '../layouts'
import ConsentLayout from '../layouts/ConsentLayout'
const routes: IRoute[] = [
  {
    path: '/',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Booking'))
  },
  {
    path: '/test-design',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Home'))
  },
  {
    path: '/login',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Auth/Login'))
  },
  {
    path: '/register',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Auth/Register'))
  },
  {
    path: '/forgot-password',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Auth/ForgotPinCode'))
  },
  {
    path: '/reset-pincode-success',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Auth/ForgotPinCode/Children/ResetPincodeSuccess'))
  },
  {
    path: '/booking',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Booking'))
  },
  {
    path: '/locations',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Booking/Children/Location'))
  },
  // {
  //   path: '/services',
  //   Layout: MainLayout,
  //   Component: lazy(() => import('../pages/Booking/Children/Services'))
  // },
  {
    path: '/date-time-booking',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Booking/Children/SelectTime'))
  },
  {
    path: '/details',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Booking/Children/Details'))
  },
  {
    path: '/summary-booking',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Booking/Children/Summary'))
  },
  {
    path: '/checkout',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Booking/Children/Checkout'))
  },
  {
    path: '/successful',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/Booking/Children/PaymentSuccessful'))
  },
  {
    path: '/privacy-policy',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/PrivacyPolicy/PrivacyPolicy'))
  },
  {
    path: '/terms-of-service',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/TermsOfService/TermsOfService'))
  },
  {
    path: '/payment-booking-success',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/PaymentBookingSuccess/PaymentBookingSuccess'))
  },
  {
    path: '/payment-booking-unsuccess',
    Layout: MainLayout,
    Component: lazy(() => import('../pages/PaymentBookingUnsuccess/PaymentBookingUnsuccess'))
  },
  {
    path: '/consent-form/:bookingId',
    Layout: ConsentLayout,
    Component: lazy(() => import('../pages/ConsentForm'))
  },
  {
    path: '/?location=:location',
    Layout: ConsentLayout,
    Component: lazy(() => import('../pages/Booking'))
  }
  // {
  //   path: '/consent-form-result/:bookingId',
  //   Layout: ConsentLayout,
  //   Component: lazy(() => import('../pages/ConsentForm/ResultConsentForm'))
  // },
]

export default routes
