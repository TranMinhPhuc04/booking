import * as Yup from 'yup';
import { phoneValidationSchema } from '../bookingValidation';

const currentYear = new Date().getFullYear();

export const createCustomerSchema = Yup.object().shape({
  first_name: Yup.string()
    .required('First name is required')
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must not exceed 50 characters'),

  last_name: Yup.string()
    .required('Last name is required')
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must not exceed 50 characters'),

  email: Yup.string().email('Invalid email format').required('Email is required'),

  phone_number: phoneValidationSchema('Phone number is required'),

  other_contact: Yup.string().nullable(),

  location_id: Yup.string().required('Location is required'),

  service_source: Yup.string().nullable(),

  classification: Yup.string().nullable(),

  preferred_services: Yup.string().nullable(),

  medical_notes: Yup.array().of(Yup.string()).nullable(),

  start_year: Yup.number()
    .required('Year is required')
    .min(1900, 'Year must be after 1900')
    .max(currentYear, `Year must not exceed ${currentYear}`),

  start_month: Yup.number()
    .required('Month is required')
    .min(1, 'Month must be between 1-12')
    .max(12, 'Month must be between 1-12')
    .test('valid-month', 'Invalid month for selected year', function (value) {
      const { start_year } = this.parent;
      if (start_year === currentYear) {
        const currentMonth = new Date().getMonth() + 1; // getMonth() returns 0-11
        return value <= currentMonth;
      }
      return true;
    }),

  start_day: Yup.number()
    .required('Day is required')
    .min(1, 'Day must be between 1-31')
    .max(31, 'Day must be between 1-31')
    .test('valid-day', 'Invalid day for selected month', function (value) {
      const { start_year, start_month } = this.parent;

      // Kiểm tra nếu là ngày hiện tại
      if (start_year === currentYear && start_month === new Date().getMonth() + 1) {
        const currentDay = new Date().getDate();
        if (value > currentDay) {
          return this.createError({
            message: `Day cannot exceed current day (${currentDay})`,
          });
        }
      }

      // Kiểm tra số ngày trong tháng
      const daysInMonth = new Date(start_year, start_month, 0).getDate();
      if (value > daysInMonth) {
        return this.createError({
          message: `Selected month has only ${daysInMonth} days`,
        });
      }

      return true;
    }),
});
