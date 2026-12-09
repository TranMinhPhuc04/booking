import { type TenantResult } from '../types/config'
import { STAGING_HOST } from './host'

export type { TenantResult }

const tenant = () => {
  const result: TenantResult = {
    id: 1,
    name: '',
    address: '123 Main Street, New York, NY 10001',
    logo: '',
    phone_number: '+1-212-555-1234',
    email: 'contact@eyedesignsalon.net',
    website: 'booking-fe',
    domain: 'booking-dev.mykomo.co',
    endpoind_admin: import.meta.env.VITE_DOMAIN_API_BACKEND_ADMIN_PROD,
    endpoind_user: import.meta.env.VITE_DOMAIN_API_BACKEND_USER_PROD,
    stripekey: '',
    fb_page: '',
    pac: '',
    toc: ''
  }

  const host = window.location.host
  // Development
  if (import.meta.env.DEV) {
    return result
  }

  if ((import.meta.env.PROD && host === STAGING_HOST.LOCALHOST) || host === STAGING_HOST.STAGING) {
    return result
  }

  // Production (and other non-DEV builds)
  if (import.meta.env.PROD) {
    return {
      ...result,
      endpoind_admin: import.meta.env.VITE_DOMAIN_API_BACKEND_ADMIN_PROD,
      endpoind_user: import.meta.env.VITE_DOMAIN_API_BACKEND_USER_PROD,
      domain: 'eds.komobook.com'
    }
  }
  return result
}

export const tenantResultDefault: TenantResult = tenant()
