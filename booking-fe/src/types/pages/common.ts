interface ICommon {
  id: string
  name: string
}

interface TimeAvailability {
  hours: string
  status: 'on' | 'off' | ''
}

interface Availability {
  Monday?: TimeAvailability
  Tuesday?: TimeAvailability
  Wednesday?: TimeAvailability
  Thursday?: TimeAvailability
  Friday?: TimeAvailability
  Saturday?: TimeAvailability
  Sunday?: TimeAvailability
}

interface AvailabilityTherapist {
  date: string
  hours: {
    from: string
    to: string
    status: string
  }[]
  location_id: string
  location_name: string
  rate_per_hour?: string
  working_type?: string | null
}

export type { ICommon, Availability, AvailabilityTherapist }
