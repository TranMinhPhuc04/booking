import type React from 'react'
import { createContext, useContext, useState, useEffect } from 'react'
import tenantServices, { type TenantResult } from '../../services/tenants.services'
import { isEmpty } from 'lodash'
import { STAGING_HOST } from '../../constants/host'

export interface Config {
  logo: string
  name: string
  website: string
  stripekey: string
  fb_page: string
}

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
    endpoind_admin: import.meta.env.VITE_DOMAIN_API_BACKEND_ADMIN_DEV,
    endpoind_user: import.meta.env.VITE_DOMAIN_API_BACKEND_USER_DEV,
    stripekey: '',
    fb_page: ''
  }

  const host = window.location.host

  if (import.meta.env.DEV) {
    console.log('Running in development mode')
    return result
  }

  if ((import.meta.env.PROD && host === STAGING_HOST.LOCALHOST) || host === STAGING_HOST.STAGING) {
    console.log('Running in staging mode')
    return result
  }

  if (import.meta.env.PROD) {
    console.log('Running in production mode')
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

const ConfigContext = createContext<Config | undefined>(undefined)

const globalConfig: Config = {
  logo: tenantResultDefault.logo,
  name: tenantResultDefault.name,
  website: tenantResultDefault.website,
  stripekey: tenantResultDefault.stripekey,
  fb_page: tenantResultDefault.fb_page
}
export const ConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<Config>(globalConfig)
  useEffect(() => {
    handleGetTenant()
  }, [])

  const handleGetTenant = async () => {
    try {
      const response = await tenantServices.getTenant()

      if (isEmpty(response) || Array.isArray(response)) {
        return
      }
      const newConfig: Config = {
        logo: response.logo,
        name: response.name,
        website: response.website,
        stripekey: response.stripekey,
        fb_page: response.fb_page
      }

      // response = tenantResultDefault
      setConfig(newConfig)
    } catch (error: unknown) {
      console.log(error)
    }
  }
  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>
}

export const useConfig = () => {
  const context = useContext(ConfigContext)
  if (!context) throw new Error('useConfig must be used within a ConfigProvider')
  return context
}

export const getConfig = () => globalConfig
