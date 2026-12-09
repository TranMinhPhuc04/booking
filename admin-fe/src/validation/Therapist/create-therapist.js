import * as Yup from 'yup';
import { phoneValidationSchema } from '../bookingValidation';
// Note: schema should be built at runtime with current t
// import { reduce } from 'lodash';

// const daysOfWeek = [
//   'Monday',
//   'Tuesday',
//   'Wednesday',
//   'Thursday',
//   'Friday',
//   'Saturday',
//   'Sunday',
// ];

// const businessHoursSchema = reduce(
//   daysOfWeek,
//   (acc, day) => {
//     acc[day] = Yup.object().shape({
//       status: Yup.string()
//         .oneOf(['on', 'off'], `${day} status must be either "on" or "off"`)
//         .required(`${day} status is required`),
//       hours: Yup.string().when('status', {
//         is: 'on',
//         then: (schema) => schema.required(`${day} hours is required`),
//         otherwise: (schema) => schema.notRequired(),
//       }),
//       break_time: Yup.string().when('status', {
//         is: 'on',
//         then: (schema) => schema.notRequired(),
//         otherwise: (schema) => schema.notRequired(),
//       }),
//       vacation: Yup.string().notRequired(),
//     });
//     return acc;
//   },
//   {},
// );

export const getTherapistValidationSchema = (t) =>
  Yup.object().shape({
    first_name: Yup.string()
      .trim(t('therapist.validation.fullNameRequired'))
      .required(t('therapist.validation.fullNameRequired')),
  // last_name: Yup.string().trim('Last name is required'),
  // working_type: Yup.string().required('Working type is required'),
  // rate_per_hour: Yup.number()
  //   .typeError('Rate per hour must be a number')
  //   .min(0, 'Rate per hour must be greater than or equal to 0')
  //   .required('Rate per hour is required'),
  // years_of_experience: Yup.number()
  //   .typeError('Years of experience must be a number')
  //   .required('Years of experience is required'),
    services: Yup.array()
      .min(1, t('therapist.validation.selectOneService'))
      .required(t('therapist.validation.servicesRequired')),
    locations: Yup.array()
      .min(1, t('therapist.validation.selectOneLocation'))
      .required(t('therapist.validation.locationsRequired')),
    contact: Yup.object().shape({
      phone_number: phoneValidationSchema(t('therapist.validation.phoneRequired')),
      email: Yup.string()
        .email(t('therapist.validation.emailInvalid'))
        .required(t('therapist.validation.emailRequired')),
    }),
  // account_number: Yup.string()
  //   .matches(/^\d+$/, 'Account number must contain only numbers')
  //   .required('Account number is required'),
  // bank_name: Yup.string().trim('Bank name is required').required('Bank name is required'),
  // swift_code: Yup.string()
  //   .trim('SWIFT/BIC code is required')
  //   .required('SWIFT/BIC code is required'),
  // specialty: Yup.string().trim('Specialty is required').required('Specialty is required'),
  // certification_details: Yup.string()
  //   .trim('Certification/Licenses is required')
  //   .required('Certification/Licenses is required'),
  });

export default getTherapistValidationSchema;