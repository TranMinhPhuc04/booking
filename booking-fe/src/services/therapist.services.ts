import { get } from 'lodash'
import { httpClientAdmin } from '../utils/settings'

interface IValuesGetTherapist {
  service_group_id: string
  location_id: string
}
const therapistServices = {
  getAllTherapist: async (values: IValuesGetTherapist) => {
    try {
      const response = await httpClientAdmin.get('/api/get-therapists', {
        params: { ...values, only_public_services: true }
      })
      if (get(response, 'status') !== 200) {
        return []
      }
      return get(response, 'data.data', [])
    } catch (error: unknown) {
      console.log(error)
      return []
    }
  },

}

export default therapistServices
