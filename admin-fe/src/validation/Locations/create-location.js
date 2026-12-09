import * as Yup from 'yup';
import { reduce } from 'lodash';
import { phoneValidationSchema } from '../bookingValidation';

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
// Regex khớp dải giờ "hh:mm AM/PM - hh:mm AM/PM"
const timeRangeRegex =
  /^(?:0?[1-9]|1[0-2]):[0-5][0-9]\s(?:AM|PM)\s*-\s*(?:0?[1-9]|1[0-2]):[0-5][0-9]\s(?:AM|PM)$/;

const buildBusinessHoursSchema = t =>
  reduce(
    daysOfWeek,
    (acc, day) => {
      const dayLabel = t(`location.common.days.${day.toLowerCase()}`) || day;
      acc[day] = Yup.object().shape({
        status: Yup.string()
          .oneOf(['on', 'off'], t('location.validation.businessHours.statusInvalid', { day: dayLabel }))
          .required(t('location.validation.businessHours.statusRequired', { day: dayLabel })),

        hours: Yup.string().when('status', {
          is: 'on',
          // biome-ignore lint/suspicious/noThenProperty: <explanation>
          then: schema =>
            schema
              .required(t('location.validation.businessHours.hoursRequired', { day: dayLabel }))
              .matches(timeRangeRegex, t('location.validation.businessHours.hoursFormat', { day: dayLabel })),
          otherwise: schema => schema.notRequired(),
        }),
      });
      return acc;
    },
    {}
  );

export const buildCreateLocationSchema = t =>
  Yup.object().shape({
    name: Yup.string().required(t('location.validation.nameRequired')),
    address: Yup.object().shape({
      street: Yup.string().required(t('location.validation.address.streetRequired')),
      city: Yup.string().required(t('location.validation.address.cityRequired')),
      state: Yup.string().required(t('location.validation.address.stateRequired')),
      postal_code: Yup.string().required(t('location.validation.address.postalCodeRequired')),
      country: Yup.string().required(t('location.validation.address.countryRequired')),
    }),
    contact: Yup.object().shape({
      phone_number: phoneValidationSchema(t('location.validation.contact.phoneRequired')),
      email: Yup.string()
        .email(t('location.validation.contact.emailInvalid'))
        .required(t('location.validation.contact.emailRequired')),
    }),
    business_hours: Yup.object().shape(buildBusinessHoursSchema(t)),
    services: Yup.array().of(Yup.string().notRequired()).notRequired(),
  });

export default buildCreateLocationSchema;
