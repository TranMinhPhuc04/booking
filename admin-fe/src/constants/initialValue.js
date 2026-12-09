import moment from 'moment';
import { business_hours } from './hours';
// initial value login form
const initialValueLogin = {
  identity: '',
  password: '',
};

// initial value form create location
const initialValueCreateLocation = {
  brand_id: '',
  name: '',
  address: {
    street: '',
    city: '',
    state: '',
    postal_code: '',
    country: '',
  },
  contact: {
    phone_number: '',
    email: '',
  },
  business_hours,
  services: [],
  therapists: [],
};

const initialValueCreateTherapist = {
  id: '',
  last_name: '',
  first_name: '',
  specialty: '',
  gender: 'MALE',
  services: [],
  avatar: null,
  payment_method: 'Stripe',
  account_number: '',
  bank_name: '',
  swift_code: '',
  date_of_birth: moment(), // Use moment object for compatibility with MUI DatePicker
  years_of_experience: 0,
  certification_details: '',
  assigned_location_id: '',
  locations: [],
  contact: {
    phone_number: '',
    email: '',
  },
  availability: {},
  status: 'ACTIVE',
  rate_per_hour: 24.1,
  working_type: 'parttime',
};

//initial value form create service
const initialValueCreateService = {
  name: '',
  description: '',
  category: '',
  duration: '',
  price: 0,
  image_of_service: '',
  tag: [],
  brand_id: '1',
  service_group_id: '',
  service_type: 'treatment',
  visibility: 'public',
  consent_form_link: '',
  beforeTouchUpDate: 0,
  is_complementary: false,
};

const initialValueTenant = {
  id: '',
  name: '',
  address: '',
  logo: '',
  phone_number: '',
  email: '',
  website: '',
  domain: '',
  stripekey: '',
  endpoind_admin: '',
  endpoind_user: '',
};

// Mock data for bookings
const mockBookings = [
  {
    id: '1',
    booking_code: 'BOOK-001ABC',
    status_request: 'Pending',
    booking_note: 'Customer requested evening slot',
    price: 150.0,
    status: 'Waiting',
    from_time: '2024-03-20 14:00:00',
    service_id: '9f0e2ae7-4e84-4468-8674-98d5376b27b9',
  },
  {
    id: '2',
    booking_code: 'BOOK-002DEF',
    status_request: 'Approved',
    booking_note: null,
    price: 200.0,
    status: 'Confirmed',
    from_time: '2024-03-21 10:30:00',
    service_id: '9f0e2ae7-4e84-4468-8674-98d5376b27b9',
  },
  {
    id: '3',
    booking_code: 'BOOK-003GHI',
    status_request: 'Rejected',
    booking_note: 'Cancelled due to schedule conflict',
    price: 180.0,
    status: 'Cancelled',
    from_time: '2024-03-22 16:00:00',
    service_id: '9f0e2ae7-4e84-4468-8674-98d5376b27b9',
  },
  {
    id: '4',
    booking_code: 'BOOK-004JKL',
    status_request: 'AnyTherapist',
    booking_note: 'Flexible with any available therapist',
    price: 120.0,
    status: 'Waiting',
    from_time: '2024-03-23 09:00:00',
    service_id: '9f0e2ae7-4e84-4468-8674-98d5376b27b9',
  },
  {
    id: '5',
    booking_code: 'BOOK-005MNO',
    status_request: 'Done',
    booking_note: 'Service completed successfully',
    price: 250.0,
    status: 'Completed',
    from_time: '2024-03-24 15:30:00',
    service_id: '9f0e2ae7-4e84-4468-8674-98d5376b27b9',
  },
  {
    id: '6',
    booking_code: 'BOOK-006PQR',
    status_request: 'WaitingPayment',
    booking_note: 'Waiting for payment confirmation',
    price: 175.0,
    status: 'Pending',
    from_time: '2024-03-25 11:00:00',
    service_id: '9f0e2ae7-4e84-4468-8674-98d5376b27b9',
  },
  {
    id: '7',
    booking_code: 'BOOK-007STU',
    status_request: 'InService',
    booking_note: 'Treatment in progress',
    price: 300.0,
    status: 'In Progress',
    from_time: '2024-03-26 13:45:00',
    service_id: '9f0e2ae7-4e84-4468-8674-98d5376b27b9',
  },
  {
    id: '8',
    booking_code: 'BOOK-008VWX',
    status_request: 'Completed',
    booking_note: 'All services completed',
    price: 225.0,
    status: 'Completed',
    from_time: '2024-03-27 16:15:00',
    service_id: '9f0e2ae7-4e84-4468-8674-98d5376b27b9',
  },
  {
    id: '9',
    booking_code: 'BOOK-009YZA',
    status_request: 'Undentified',
    booking_note: 'Pending schedule confirmation',
    price: 160.0,
    status: 'Pending',
    from_time: '2024-03-28 10:00:00',
    service_id: '9f0e2ae7-4e84-4468-8674-98d5376b27b9',
  },
];

export {
  initialValueLogin,
  initialValueCreateLocation,
  initialValueCreateTherapist,
  initialValueCreateService,
  initialValueTenant,
  mockBookings,
};
