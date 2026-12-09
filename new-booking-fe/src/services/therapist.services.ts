import { get } from 'lodash'
import { httpClientAdmin } from '@/utils'

const therapistServices = {
  getListTherapist: async (location_id = '', service_id = '', date = '') => {
    try {
      const response = await httpClientAdmin.get('/api/get-therapists', {
        params: {
          filter_by_service_date: true,
          location_id,
          service_id,
          date
        }
      })
      if (get(response, 'status') !== 200) {
        return []
      }

      return get(response, 'data.data', [])
    } catch (error) {
      // Handle error silently
    }
  },

  getTherapistWithLocationAndService: async (
    location_id = '9f1c8b78-f255-4d95-b33a-d75944e2407c',
    service_id = '9f1ca5ea-b9df-4da4-a518-d97e77668fce'
  ) => {
    try {
      const response = await httpClientAdmin.get('/api/get-therapists', {
        params: {
          location_id,
          service_id,
          only_public_services: false
        }
      })
      return get(response, 'data.data', [])
    } catch (error) {
      // Handle error silently
    }
  },

  getServiceBookingForTherapist: async (location_id: string, date: string, service_id: string) => {
    try {
      const response = await httpClientAdmin.get('/api/therapistsBookings', {
        params: { location_id, date, service_id }
      })
      return get(response, 'data.data.data.data', [])
    } catch (error) {
      // Handle error silently
    }
  },

  getDetailTherapist: async (id = 'a905340e-79b4-4ee6-bfa6-b0f2bc3367ce') => {
    try {
      const response = await httpClientAdmin.get(`/api/therapists/${id}`)

      if (get(response, 'status') !== 200) {
        return {}
      }

      return get(response, 'data.data.therapist')
    } catch (error) {
      // Handle error silently
    }
  }
}

export default therapistServices
