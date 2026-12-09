import { ICommon, AvailabilityTherapist } from './common'

interface IServicesTherapist {
  id: string
  name: string
  price: number
  duration: string
  service_group_id: string
}

interface Service {
  id: string
  name: string
  price: number
  duration: string
  service_group_id: string
}

interface Therapist extends ICommon {
  first_name: string
  last_name: string
  avatar: string
  availability: AvailabilityTherapist[]
  brand_id: string
  specialty: string
  contact: {
    email: string
    phone_number: string
  }
  skills: string[]
  years_of_experience: number
  certification_details: string
  status: 'ACTIVE' | 'INACTIVE'
  services: Service[]
  locations: string[]
  service_bookings: string | null
}

interface SelectedServiceItem {
  therapistId: string
  therapistName: string
  isAnyProfessional?: boolean
  type: 'any' | 'named'

  serviceId: string
  serviceName: string
  servicePrice: number
  serviceDuration: number // Tính bằng phút

  fromTime?: string // "YYYY-MM-DD HH:mm:ss"
  toTime?: string // "YYYY-MM-DD HH:mm:ss"
}

interface DateTimeData {
  date: moment.Moment
  time: string
}

type SelectDateTimeMap = Record<string, DateTimeData>

export type { IServicesTherapist, Therapist, Service, SelectedServiceItem, SelectDateTimeMap }
