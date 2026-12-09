import type React from 'react'
import { createContext, useContext, useState, useEffect } from 'react'
import { tenantServices } from '@/services'
import { isEmpty } from 'lodash'
import { tenantResultDefault } from '@/constants/tenant'
import { type Config } from '@/types'
import { ModalProvider } from './ModalContext'

const ConfigContext = createContext<Config | undefined>(undefined)

const globalConfig: Config = {
  logo: tenantResultDefault.logo,
  name: tenantResultDefault.name,
  website: tenantResultDefault.website,
  stripekey: tenantResultDefault.stripekey,
  fb_page: tenantResultDefault.fb_page,
  pac: tenantResultDefault.pac,
  toc: tenantResultDefault.toc,
  address: tenantResultDefault.address,
  phone: tenantResultDefault.phone_number,
  email: tenantResultDefault.email
}
export const ConfigProvider = ({ children }: { children: React.ReactNode }) => {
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
        fb_page: response.fb_page,
        pac: response.pac,
        toc: response.toc,
        address: response.address,
        phone: response.phone_number,
        email: response.email
      }

      // response = tenantResultDefault
      setConfig(newConfig)
    } catch (error: unknown) {
      console.log(error)
    }
  }
  return (
    <ConfigContext.Provider value={config}>
      <ModalProvider>{children}</ModalProvider>
    </ConfigContext.Provider>
  )
}

export const useConfig = () => {
  const context = useContext(ConfigContext)
  if (!context) throw new Error('useConfig must be used within a ConfigProvider')
  return context
}

export const getConfig = () => globalConfig
