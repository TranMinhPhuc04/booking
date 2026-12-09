import { map, reduce } from 'lodash';
import moment from 'moment';

const formatServiceTime = (appointments) => {
  if (!appointments || appointments.length === 0) return '';
  // Convert time strings to moment objects
  const times = map(appointments, (appt) => ({
    from: moment(appt.from_time),
    to: moment(appt.to_time),
    duration: Number.parseInt(appt.service.duration, 10),
  }));
  // Find earliest start time and latest end time
  const startTime = moment.min(times.map((t) => t.from));
  const endTime = moment.max(times.map((t) => t.to));
  // tính giúp thêm hết tổng bao nhiêu phút vd: 45 phút
  const totalMinutes = times.reduce((acc, t) => acc + t.duration, 0);
  return `${startTime.format('hh:mma')} - ${endTime.format('hh:mma')} ${totalMinutes}m`;
};
const calculateSum = (listService) => {
  return reduce(
    listService,
    (acc, service) => {
      const price = Number.parseFloat(service.price) || 0;
      const deposit = Number.parseFloat(service.deposit_amount) || 0;
      const discount = service.discount_code ? price * 0.1 : 0; // Assuming 10% discount if a discount code exists

      acc.total += price;
      acc.discount += discount;
      acc.deposit += deposit;

      return acc;
    },
    { total: 0, discount: 0, deposit: 0 }
  );
};

const calculateSummary = (listService) => {
  const summary = calculateSum(listService);
  const formatToDollar = (value = 0) => {
    return `$${Number(value)
      .toFixed(2)
      .replace(/\d(?=(\d{3})+\.)/g, '$&,')}`;
  };
  return {
    total: summary.total ? formatToDollar(summary.total) : '$0.00',
    discount: summary.discount ? formatToDollar(summary.discount) : '$0.00',
    deposit: summary.deposit ? formatToDollar(summary.deposit) : '$0.00',
  };
};

const defaultBookingData = {
  booking: {
    id: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    appointment_time: '',
    status: '',
    payment_status: '',
    payment_method: '',
    discount_code: null,
    booking_note: null,
    status_request: '',
    location_id: '',
    cancel_reason: null,
    comments: null,
    deposit_amount: '0.00',
    service_bookings: [],
  },
  location: {
    id: '',
    name: '',
    brand_id: '',
    tenant_id: '',
    address: {},
    contact: {},
    business_hours: {},
    status: '',
    created_by_admin_id: '',
    created_at: '',
    updated_at: '',
  },
  service_details: [],
};

export { defaultBookingData, formatServiceTime, calculateSummary };
