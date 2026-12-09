/* eslint-disable @typescript-eslint/no-explicit-any */
import { get } from 'lodash'
import { ACCESS_TOKEN, commonSettings, httpClient, httpClientAdmin } from '../utils/settings'
import axios from 'axios'
import { STAGING_HOST } from '../constants/host'

interface ConsentFormSubmitData {
  consentformlink: string[]
}

const bookingServices = {
  createBooking: async (values: any) => {
    try {
      const token = commonSettings.getStorage(ACCESS_TOKEN)
      const response = await httpClient.post('/api/bookings', values, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        timeout: 10000
      })
      if (get(response, 'data.message') === 'booking_create_success') {
        return 'booking_create_success'
      }
    } catch (error: unknown) {
      console.log(error)
      return []
    }
  },

  consentBooking: async () => {
    try {
      const host = window.location.host
      const checkDevEnv = import.meta.env.DEV || host === STAGING_HOST.STAGING ? import.meta.env.VITE_DOMAIN_API_BACKEND_ADMIN_DEV : import.meta.env.VITE_DOMAIN_API_BACKEND_ADMIN_PROD
      const response = await axios.get(`${checkDevEnv}/api/consent-forms`, {
        headers: {
          'X-Tenant-Id': '1',
          'Client-App': 'booking-fe'
        },
        timeout: 10000
      })
      return response.data
    } catch (error: unknown) {
      console.log(error)
      return []
    }
  },

  getListRoster: async (locationId: string, date: string) => {
    try {
      const response = await httpClientAdmin.get('/api/rosters', {
        params: { location_id: locationId, date }
      })

      const status = get(response, 'status')
      const data = get(response, 'data.data', [])

      return status === 200 ? data : []
    } catch (error) {
      console.error('Error fetching roster:', error)
      return [] // fallback an toàn nếu lỗi
    }
  },

  submitConsentForm: async (data: ConsentFormSubmitData, bookingId: string) => {
    const tenantId = JSON.parse(localStorage.getItem('tenant_id') || '{}')
    try {
      const host = window.location.host
      const checkDevEnv = import.meta.env.DEV || host === STAGING_HOST.STAGING ? import.meta.env.VITE_DOMAIN_API_BACKEND_ADMIN_DEV : import.meta.env.VITE_DOMAIN_API_BACKEND_ADMIN_PROD
      const response = await axios.put(
        `${checkDevEnv}/api/bookings/${bookingId}`,
        data,
        {
          headers: {
            'X-Tenant-Id': tenantId ? tenantId.value : null,
            'Client-App': 'booking-fe'
          }
        }
      )
      return response.data
    } catch (error) {
      console.error('Error submitting consent form:', error)
      throw error
    }
  },
  getDetailBooking: async (bookingId: string) => {
    try {
      const response = await httpClientAdmin.get(`/api/bookings/${bookingId}`);
      if (get(response, 'status') !== 200) {
        return null;
      }

      return get(response, 'data.data', []);
    } catch (error) {
      console.log(error);
    }
  },
}

export default bookingServices
