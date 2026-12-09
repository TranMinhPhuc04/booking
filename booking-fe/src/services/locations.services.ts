import { get } from 'lodash'
import { httpClientAdmin } from '../utils/settings'

const locationServices = {
  getAllLocations: async () => {
    try {
      const response = await httpClientAdmin.get('/api/getlocation?is_booking=true&status=ACTIVE')
      if (get(response, 'status') !== 200) {
        return []
      }

      return get(response, 'data.data.data.locations', [])
    } catch (error: unknown) {
      console.error('Error in locationServices.getAllLocations', error)
      return []
    }
  },
  getDetailLocation: async (id = '') => {
    try {
      const response = await httpClientAdmin.get(`/api/locations/${id}`)

      if (get(response, 'status') !== 200) {
        return {}
      }

      return get(response, 'data.data.data')
    } catch (error) {
      console.log(error)
    }
  }
}

export default locationServices
