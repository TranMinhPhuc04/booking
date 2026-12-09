/* eslint-disable @typescript-eslint/no-explicit-any */
import { get } from 'lodash'
import { httpClient } from '@/utils'

interface StripeResponse {
  success: boolean
  clientSecret: string
  transaction_id: string
}

const stripeServices = {
  getStripe: async (values: any): Promise<StripeResponse> => {
    try {
      const response = await httpClient.post<StripeResponse>('/api/stripe/payment', values)
      return get(response, 'data', {}) as StripeResponse // Ensure you're returning `data`, not the entire response
    } catch (error: unknown) {
      console.error(error)
      throw new Error('Failed to fetch clientSecret') // Throw an error instead of returning an array
    }
  }
}

export default stripeServices
