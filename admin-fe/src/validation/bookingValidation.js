import * as Yup from 'yup';

// Sắp xếp VN trước để ưu tiên check VN
export const phoneRegexByCountry = {
  VN: /^\+84\d{9,10}$/,
  AU: /^\+61\d{9}$/,
  US: /^\+1\d{10}$/,
  GB: /^\+44\d{10}$/,
  CA: /^\+1\d{10}$/,
};

export const getPhoneErrorMessage = countryCode => {
  switch (countryCode) {
    case 'AU':
      return 'Australian phone number must start with +61 followed by 9 digits';
    case 'US':
      return 'US phone number must start with +1 followed by 10 digits';
    case 'GB':
      return 'UK phone number must start with +44 followed by 10 digits';
    case 'CA':
      return 'Canadian phone number must start with +1 followed by 10 digits';
    case 'VN':
      return 'Vietnamese phone number must start with +84 followed by 9-10 digits';
    default:
      return 'Invalid phone number format';
  }
};

/**
 * Helper function để tạo Yup validation schema cho phone number
 * Tái sử dụng cho tất cả các form, sử dụng logic chuẩn từ phoneRegexByCountry và getPhoneErrorMessage
 *
 * @param {string} requiredMessage - Message khi phone number là required (optional)
 * @returns {Yup.StringSchema} - Yup schema đã được config sẵn
 */
export const phoneValidationSchema = (requiredMessage = 'Phone number is required') => {
  return Yup.string()
    .required(requiredMessage)
    .test('phone', 'Invalid phone number', function (value) {
      if (!value) return false;

      // Extract country code from phone number
      // Object.keys sẽ check theo thứ tự trong object, VN đã được đặt đầu nên sẽ được check trước
      const countryCode = Object.keys(phoneRegexByCountry).find(code =>
        value.startsWith(
          `+${
            code === 'VN'
              ? '84'
              : code === 'AU'
                ? '61'
                : code === 'US' || code === 'CA'
                  ? '1'
                  : code === 'GB'
                    ? '44'
                    : ''
          }`
        )
      );

      if (!countryCode) return false;

      const isValid = phoneRegexByCountry[countryCode].test(value);
      if (!isValid) {
        return this.createError({
          message: getPhoneErrorMessage(countryCode),
        });
      }

      return true;
    });
};

export const bookingValidationSchema = Yup.object().shape({
  services: Yup.array()
    .of(
      Yup.object().shape({
        id: Yup.string().required('Service ID is required'),
        name: Yup.string().required('Service name is required'),
        duration: Yup.string().required('Service duration is required'),
        price: Yup.string().required('Service price is required'),
      })
    )
    .min(1, 'Please select at least one service'),
  first_name: Yup.string().required('First name is required'),
  last_name: Yup.string().required('Last name is required'),
  phone: phoneValidationSchema('Phone number is required'),
  timeSlot: Yup.string().required('Please select a time slot'),
  saveContact: Yup.boolean(),
  notes: Yup.string(),
  paymentMethod: Yup.array()
    .of(Yup.string())
    .min(1, 'Please select at least one payment method')
    .required('Please select a payment method'),
  paymentAmounts: Yup.object().shape({
    cash: Yup.string(),
    card: Yup.string(),
    bankTransfer: Yup.string(),
    payID: Yup.string(),
    stripe: Yup.string(),
  }),
});

export const bookingAddLaterValidationSchema = Yup.object().shape({
  first_name: Yup.string()
    .required('First name is required')
    .min(2, 'First name must be at least 2 characters'),

  last_name: Yup.string()
    .required('Last name is required')
    .min(2, 'Last name must be at least 2 characters'),

  phone: phoneValidationSchema('Phone number is required'),
  booking_note: Yup.string().max(500, 'Booking note must not exceed 500 characters'),

  paymentAmounts: Yup.object().shape({
    cash: Yup.string().matches(/^[0-9]*$/, 'Cash amount must contain only digits'),

    card: Yup.string().matches(/^[0-9]*$/, 'Card amount must contain only digits'),

    bankTransfer: Yup.string().matches(/^[0-9]*$/, 'Bank transfer amount must contain only digits'),

    payID: Yup.string().matches(/^[0-9]*$/, 'PayID amount must contain only digits'),

    stripe: Yup.string().matches(/^[0-9]*$/, 'Stripe amount must contain only digits'),
  }),
  paymentMethod: Yup.array().of(Yup.string()).min(1, 'Please select at least one payment method'),
});
