import { ICommon, Availability } from './common'
interface Location extends ICommon {
  brand_id: string
  tenant_id: string
  address: AddressLocation
  contact: ContactLocation
  business_hours: Availability
  status: string
  created_by_admin_id: string
  created_at: string
  updated_at: string
}

interface AddressLocation {
  city: string
  country: string
  state: string
  street: string
  postal_code: string
}

interface ContactLocation {
  email: string
  phone_number: string
}

export type { Location }
