import { get } from 'lodash'
import { commonSettings, httpClient, httpClientAdmin } from '@/utils'
import axios from 'axios'
import type { TenantResult } from '@/constants/tenant'
import { tenantResultDefault } from '@/constants/tenant'

interface ConsentFormSubmitData {
  consentformlink: string[]
}

const getTenant = (): TenantResult => {
  const storedTenant = commonSettings.getStorage('tenant') as TenantResult
  // Nếu không có tenant trong localStorage, sử dụng default tenant có sẵn
  return storedTenant || tenantResultDefault
}

const bookingServices = {
  // voucher_price
  checkVoucher: async (params: { voucher_code: string; customer_phone: string; service_group_id: string[] }) => {
    try {
      const data = {
        voucher_codes: [params.voucher_code],
        service_group_ids: params.service_group_id,
        customer_phone: params.customer_phone
      }
      // Truyền payload do bạn cung cấp vào body
      const response = await httpClientAdmin.post(`/api/vouchers/get-request`, { ...data })
      return get(response, 'data.data.data', {})
    } catch (error) {
      console.log(error)
      throw error
    }
  },
  applyVoucher: async (params: { voucher_code: string; customer_phone: string; booking_id: string }) => {
    try {
      const response = await httpClientAdmin.post(`/api/vouchers/apply`, {
        booking_id: params.booking_id,
        customer_phone: params.customer_phone,
        voucher_codes: [params.voucher_code]
      })
      return get(response, 'data.data.data', {})
    } catch (error) {
      console.log(error)
      throw error
    }
  },
  createBooking: async (values: any) => {
    try {
      const token = commonSettings.getStorage('access_token')
      const response = await httpClient.post('/api/bookings', values, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 10000
      })
      return (
        (get(response, 'data', null) as {
          message?: string
          status_code?: number
          data?: { booking?: { id?: string } }
        }) || null
      )
    } catch (error) {
      console.log(error)
      return null
    }
  },
  consentBooking: async () => {
    try {
      const tenant = getTenant()
      const response = await httpClientAdmin.get(`/api/consent-forms`, {
        headers: { 'X-Tenant-Id': tenant.id, 'Client-App': 'booking-fe' }
      })
      return response.data
    } catch (error: unknown) {
      console.log(error)
      return []
    }
  },
  submitConsentForm: async (data: ConsentFormSubmitData, bookingId: string) => {
    try {
      const tenant = getTenant()
      const response = await httpClientAdmin.put(`/api/bookings/${bookingId}`, data, {
        headers: {
          'X-Tenant-Id': tenant.id,
          'Client-App': 'booking-fe'
        }
      })
      return response.data
    } catch (error) {
      console.error('Error submitting consent form:', error)
      throw error
    }
  },
  getDetailBooking: async (bookingId: string) => {
    try {
      const response = await httpClientAdmin.get(`/api/bookings/${bookingId}`, {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        }
      })
      if (get(response, 'status') !== 200) {
        return null
      }

      return get(response, 'data.data', [])
    } catch (error) {
      console.log('Error in getDetailBooking:', error)
      return null
    }
  }
}

export default bookingServices
