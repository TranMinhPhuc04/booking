export type ServiceEntity = {
  id: string
  name: string
  price: number
  duration: string
  visibility: string
  max_discount: number
  is_complementary: number
  service_group_id: string
  beforeTouchUpDate: number
  selectedDate?: string | undefined // Thêm selectedDate cho mỗi service
}

export type GroupEntity = {
  id: string
  tenant_id: string
  name: string
  tag: string[]
  consent_form_id: string
  location_id: string
  location_name: string
}

export interface ServicesState {
  servicesByGroupId: GroupEntity[]
  selectedServices: ServiceEntity[]
  selectedGroupIds: string[]
  summary: {
    totalPrice: number
    totalMinutes: number
    serviceCount: number
  }
  loading: 'idle' | 'pending' | 'succeeded' | 'failed'
  servicesLoading: 'idle' | 'pending' | 'succeeded' | 'failed'
  error: string | null
}

interface TimeAvailability {
  hours: string
  status: 'on' | 'off' | ''
}

interface BusinessHours {
  Monday?: TimeAvailability
  Tuesday?: TimeAvailability
  Wednesday?: TimeAvailability
  Thursday?: TimeAvailability
  Friday?: TimeAvailability
  Saturday?: TimeAvailability
  Sunday?: TimeAvailability
}

interface Location {
  id: string
  name: string
  brand_id: string
  tenant_id: string
  address: AddressLocation
  contact: ContactLocation
  business_hours: BusinessHours
  status: string
  created_by_admin_id: string
  created_at: string
  updated_at: string
}

interface AddressLocation {
  city: string
  country: string
  state: string
  street: string
  postal_code: string
}

interface ContactLocation {
  email: string
  phone_number: string
}

export interface TimeSlot {
  time: string
  available: boolean
  isLimited?: boolean
}

export interface Service {
  id: string
  name: string
  duration: string
  price: number
  therapist: string
  selectedDate: string
  selectedTime: string | null
}

export interface Hour {
  to: string
  from: string
  status: string
}

export interface Availability {
  location_id: string
  location_name: string
  date: string
  hours: Hour[]
}

export interface ServiceBooking {
  therapist_id: string
  service_id: string
  price: number
  from_time: string
  to_time: string
  status_request: string
  isAny: boolean
  therapist_name: string
  service_name: string
  deposit_amount?: number
}

export interface TherapistWithTimeSlots extends Therapist {
  availableTimeSlots: string[]
}

export interface Therapist {
  id: string
  first_name: string
  last_name: string
  avatar: string | null
  name: string
  availabilities: Availability[]
  service_bookings: ServiceBooking[]
}

export interface Voucher {
  voucher_code: string
  value: number
  service_group_id: string
  is_expired: boolean
  phone_used_this_voucher: boolean
  is_in_service_group: boolean
  is_between_start_date_and_end_date: boolean
  can_use: boolean
  reason: string
}

interface Booking {
  first_name: string
  last_name: string
  email: string
  phone: string
  appointment_time: string
  amount: number
  payment_method: string
  payment_status: string
  booking_note: string
  location_id: string
  voucher_code?: string
  voucher_discount?: number
  voucher_value?: number
  agree_terms: boolean
  finalAmount?: number
}

interface BookingState {
  selectedDate: string
  availableSlots: string[]
  selectedSlot: string | null
  listServiceBooking: ServiceBooking[]
  booking: Booking | null
  locations: Location[]
  selectedLocation: Location | null
  isLoadingLocations: boolean
}

export type { Location, AddressLocation, ContactLocation, BusinessHours, TimeAvailability, Booking, BookingState }
