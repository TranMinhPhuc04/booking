import { get } from 'lodash'
import { httpClientAdmin } from '../utils/settings'

const serviceGroupBookingServices = {
  getServiceGroup: async (values: string) => {
    try {
      const response = await httpClientAdmin.get(`/api/getServiceGroupsByLocationId/${values}`)

      if (get(response, 'status') !== 200) {
        return []
      }

      return get(response, 'data.data.service_group', [])
    } catch (error: unknown) {
      console.log(error)
      return []
    }
  },
  getLocationsWithService: async (name: string) => {
    try {
      // Nếu bạn chắc chắn tên không có ký tự nguy hiểm như '/', '?', '#'

      const response = await httpClientAdmin.get(`/api/service-groups/locations/${name.trim()}`)

      return get(response, 'data.data.location_orders', [])
    } catch (e) {
      console.error('Error getLocationsWithService', e)
      return []
    }
  }
}

export default serviceGroupBookingServices
