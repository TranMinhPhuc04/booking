import { get } from 'lodash'
import { httpClientAdmin } from '@/utils'

const servicesService = {
  getServiceGroupByLocationId: async (locationId: string, query: any) => {
    try {
      const response = await httpClientAdmin.get(`/api/getServiceGroupsByLocationId/${locationId}`, {
        params: {
          ...query,
          visibility: 'public'
        }
      })

      return get(response, 'data.data.service_group', [])
    } catch (error) {
      // Handle error silently
    }
  },
  getServicesByServiceGroupId: async (service_group_id: string, location_id: string) => {
    try {
      const response = await httpClientAdmin.get('/api/services', {
        params: {
          service_group_id,
          visibility: 'public',
          location_id
        }
      })
      if (!get(response, 'status')) {
        return []
      }
      return get(response, 'data.data.data.services', [])
    } catch (error) {
      // Handle error silently
    }
  }
}

export default servicesService
