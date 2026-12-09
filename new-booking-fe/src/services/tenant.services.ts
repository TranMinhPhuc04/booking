import { get } from 'lodash'
import { commonSettings, httpClient } from '@/utils'

const tenantServices = {
  getTenant: async () => {
    try {
      const response = await httpClient.get('/api/tenant-by-domain')
      if (get(response, 'status') !== 200) {
        return []
      }
      const result = get(response, 'data.data', [])
      commonSettings.setStorage('tenant', result)
      return result
    } catch (error: unknown) {
      console.error('Error in tenantServices', error)
      return []
    }
  }
}

export default tenantServices
