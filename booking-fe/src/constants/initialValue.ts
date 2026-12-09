import { ILogin, IRegister } from '../types/pages/auth'
import { Location } from '../types/pages/location'
import { IBookingDetail } from '../types/pages/bookingDetails'
// import { IConsentForm } from '../types/pages/consents-form'

const initialValuesLogin: ILogin = {
  account: '',
  password: ''
}

const intialValuesRegister: IRegister = {
  username: '',
  email: '',
  password: '',
  terms: false
}

const initialStateLocation: Location = {
  id: '',
  name: '',
  brand_id: '',
  tenant_id: '',
  contact: {
    email: '',
    phone_number: ''
  },
  address: {
    city: '',
    country: '',
    state: '',
    street: '',
    postal_code: ''
  },
  business_hours: {
    Friday: {
      hours: '',
      status: ''
    },
    Monday: {
      hours: '',
      status: ''
    },
    Sunday: {
      hours: '',
      status: ''
    },
    Tuesday: {
      hours: '',
      status: ''
    },
    Saturday: {
      hours: '',
      status: ''
    },
    Thursday: {
      hours: '',
      status: ''
    },
    Wednesday: {
      hours: '',
      status: ''
    }
  },
  status: '',
  created_by_admin_id: '',
  created_at: '',
  updated_at: ''
}

const initialValueBookingDetail: IBookingDetail = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  agreeTerms: false
}

export { initialValuesLogin, intialValuesRegister, initialStateLocation, initialValueBookingDetail }
