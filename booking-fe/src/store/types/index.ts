import { IBookingDetail } from '../../types/pages/bookingDetails'
import { Location } from '../../types/pages/location'
import { ServiceGroup } from '../../types/pages/service'
import { SelectedServiceItem, Service } from '../../types/pages/therapist'

interface InitialStateLocationType {
  locationSelected: Location | null
  currentLocation: Location[]
}

interface ServiceGroupState {
  servicesSelected: ServiceGroup | null
  currentServices: ServiceGroup[]
}

interface TherapistState {
  selectedServices: SelectedServiceItem[]
  rosterTherapist: []
  therapistTimeSlots: Record<
    string,
    Record<
      string,
      Record<
        string,
        {
          timeSlots: Array<{ time: string; isAvailable: boolean }>
          service: Service
        }
      >
    >
  >
}

interface IBookingDetailState {
  details: IBookingDetail[]
  roster: []
}

export type { InitialStateLocationType, ServiceGroupState, TherapistState, IBookingDetailState }
