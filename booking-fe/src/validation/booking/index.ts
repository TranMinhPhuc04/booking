import * as Yup from 'yup'

type CountryCode = 'AU' | 'US' | 'GB' | 'CA' | 'FR' | 'DE'

const phoneRegexByCountry: Record<CountryCode, RegExp> = {
  AU: /^\+61\d{9}$/,
  US: /^\+1\d{10}$/,
  GB: /^\+44\d{10}$/,
  CA: /^\+1\d{10}$/,
  FR: /^\+33\d{9}$/,
  DE: /^\+49\d{10,11}$/
}

const getPhoneErrorMessage = (countryCode: CountryCode): string => {
  switch (countryCode) {
    case 'AU':
      return 'Australian phone number must start with +61 followed by 9 digits'
    case 'US':
      return 'US phone number must start with +1 followed by 10 digits'
    case 'GB':
      return 'UK phone number must start with +44 followed by 10 digits'
    case 'CA':
      return 'Canadian phone number must start with +1 followed by 10 digits'
    case 'FR':
      return 'French phone number must start with +33 followed by 9 digits'
    case 'DE':
      return 'German phone number must start with +49 followed by 10-11 digits'
    default:
      return 'Invalid phone number format'
  }
}

const bookingValidationSchema = Yup.object({
  firstName: Yup.string()
    .matches(/^[\p{L}\s]+$/u, 'First Name must contain only letters and spaces')
    .min(2, 'First Name must be at least 2 characters')
    .max(50, 'First Name must not exceed 50 characters')
    .required('First Name is required'),
  lastName: Yup.string()
    .matches(/^[\p{L}\s]+$/u, 'Last Name must contain only letters and spaces')
    .min(2, 'Last Name must be at least 2 characters')
    .max(50, 'Last Name must not exceed 50 characters')
    .required('Last Name is required'),
  email: Yup.string()
    .matches(/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/, 'Invalid email format')
    .required('Email is required'),
  phoneNumber: Yup.string()
    .required('Phone number is required')
    .test('phone', 'Invalid phone number', function (value) {
      if (!value) return false

      // Extract country code from phone number
      const countryCode = Object.keys(phoneRegexByCountry).find((code) =>
        value.startsWith(
          `+${
            code === 'AU'
              ? '61'
              : code === 'US' || code === 'CA'
                ? '1'
                : code === 'GB'
                  ? '44'
                  : code === 'FR'
                    ? '33'
                    : code === 'DE'
                      ? '49'
                      : ''
          }`
        )
      ) as CountryCode | undefined

      if (!countryCode) return false

      const isValid = phoneRegexByCountry[countryCode].test(value)
      if (!isValid) {
        return this.createError({
          message: getPhoneErrorMessage(countryCode)
        })
      }

      return true
    }),
  agreeTerms: Yup.boolean().oneOf([true], 'You must agree to the Terms of Service')
})

export { bookingValidationSchema }
