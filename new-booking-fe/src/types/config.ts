export interface TenantResult {
  id: number
  name: string
  address: string
  logo: string
  phone_number: string
  email: string
  website: string
  domain: string
  endpoind_admin: string
  endpoind_user: string
  stripekey: string
  fb_page: string
  pac: string
  toc: string
}

export interface Config {
  logo: string
  name: string
  website: string
  stripekey: string
  fb_page: string
  phone: string
  email: string
  address: string
  toc: string
  pac: string
}

export interface RouteConfig {
  path: string
  Component: React.ComponentType
  Layout: React.ComponentType<{ children: React.ReactNode }>
  protected?: boolean
}
