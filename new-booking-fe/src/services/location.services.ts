import { get } from 'lodash'
import { httpClientAdmin } from '@/utils'
import type { Location } from '@/types'

const locationServices = {
  getAllLocations: async (): Promise<Location[]> => {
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

  getLocationById: async (id: string): Promise<Location | null> => {
    try {
      const response = await httpClientAdmin.get(`/api/getlocation/${id}`)
      if (get(response, 'status') !== 200) {
        return null
      }

      return get(response, 'data.data.data', null)
    } catch (error: unknown) {
      console.error('Error in locationServices.getLocationById', error)
      return null
    }
  }
}

export default locationServices
