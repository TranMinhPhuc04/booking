import * as Yup from 'yup';
import { reduce } from 'lodash';
import { phoneValidationSchema } from '../bookingValidation';

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const buildBusinessHoursSchema = t =>
  reduce(
    daysOfWeek,
    (acc, day) => {
      const dayLabel = t(`location.common.days.${day.toLowerCase()}`) || day;

      acc[day] = Yup.object().shape({
        status: Yup.string()
          .oneOf(['on', 'off'], t('location.validation.businessHours.statusInvalid', { day: dayLabel }))
          .required(t('location.validation.businessHours.statusRequired', { day: dayLabel })),

        from: Yup.mixed().when('status', {
          is: 'on',
          then: schema => schema.required(t('location.validation.businessHours.hoursRequired', { day: dayLabel })),
          otherwise: schema => schema.nullable(),
        }),

        to: Yup.mixed()
          .when('status', {
            is: 'on',
            then: schema => schema.required(t('location.validation.businessHours.hoursRequired', { day: dayLabel })),
            otherwise: schema => schema.nullable(),
          })
          .when(['status', 'from'], {
            is: (status, from) => status === 'on' && from,
            then: schema =>
              schema.test({
                name: 'is-after-start',
                message: t('location.validation.businessHours.endAfterStart', { day: dayLabel }),
                test: function (value) {
                  const { from } = this.parent;
                  if (!from || !value) return true;
                  return !value.isSameOrBefore(from);
                },
              }),
            otherwise: schema => schema,
          }),
      });
      return acc;
    },
    {}
  );

const buildUpdateLocationSchema = t =>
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
  });

export default buildUpdateLocationSchema;
