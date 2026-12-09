import { lazy } from 'react'
import BookingLayout from '@/layout/BookingLayout'
import { type RouteConfig } from '@/types'
import ConsentLayout from '@/layout/ConsentLayout'

// Lazy load components
const Location = lazy(() => import('../pages/location/Location'))
const Services = lazy(() => import('../pages/services/Services'))
const Therapists = lazy(() => import('../pages/therapists/Therapists'))
const Information = lazy(() => import('../pages/information/Information'))
const Terms = lazy(() => import('../pages/term/Term'))
const Privacy = lazy(() => import('../pages/privacy/Privacy'))
const Summary = lazy(() => import('../pages/summary/Summary'))
const Checkout = lazy(() => import('../pages/checkout/Checkout'))
const Success = lazy(() => import('../pages/success/Success'))
const ConsentForm = lazy(() => import('../pages/consentForm'))

const routes: RouteConfig[] = [
  {
    path: '/',
    Component: Location,
    Layout: BookingLayout
  },
  {
    path: '/services',
    Component: Services,
    Layout: BookingLayout,
    protected: true
  },
  {
    path: '/therapists',
    Component: Therapists,
    Layout: BookingLayout,
    protected: true
  },
  {
    path: '/information',
    Component: Information,
    Layout: BookingLayout,
    protected: true
  },
  {
    path: '/privacy',
    Component: Privacy,
    Layout: BookingLayout,
    protected: true
  },
  {
    path: '/terms',
    Component: Terms,
    Layout: BookingLayout,
    protected: true
  },
  {
    path: '/summary',
    Component: Summary,
    Layout: BookingLayout,
    protected: true
  },
  {
    path: '/checkout',
    Component: Checkout,
    Layout: BookingLayout,
    protected: true
  },
  {
    path: '/success',
    Component: Success,
    Layout: BookingLayout
  },
  {
    path: '/consent-form/:bookingId',
    Component: ConsentForm,
    Layout: ConsentLayout
  }
]

export default routes
