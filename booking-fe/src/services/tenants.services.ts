import { get } from 'lodash'
import { commonSettings, httpClient } from '../utils/settings'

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
}

const tenantServices = {
  getTenant: async () => {
    try {
      const response = await httpClient.get('/api/tenant-by-domain')
      // const response = await axios.get('/api/tenant-by-domain') // TODO
      if (get(response, 'status') !== 200) {
        return []
      }
      const result = get(response, 'data.data', [])
      commonSettings.setStorage('endpoind_admin', result.endpoind_admin)
      commonSettings.setStorage('endpoind_user', result.endpoind_user)
      commonSettings.setStorage('privacy_policy', result.pac)
      commonSettings.setStorage('terms_of_service', result.toc)
      commonSettings.setStorage('tenant_id', result.id)
      // commonSettings.setStorage('tenant_id', 9)
      commonSettings.setStorage('client_app', result.website)
      return result
    } catch (error: unknown) {
      console.error('Error in tenantServices', error)
      return []
    }
  }
}

export default tenantServices
