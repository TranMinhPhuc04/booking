import * as Yup from 'yup'

const validationSchemaLogin = Yup.object({
  account: Yup.string()
    .test('is-email-or-username', 'Must be a valid email or username', (value) => {
      if (!value) return false

      // ✅ Check if it's a valid email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (emailRegex.test(value)) return true

      // ✅ Check if it's a valid username (at least 3 characters, no spaces)
      return value.length >= 3 && !/\s/.test(value)
    })
    .required('Account is required'),

  password: Yup.string().min(4, 'Pincode must be at least 4 characters').required('Pincode is required')
})

const validationSchemaRegister = Yup.object({
  username: Yup.string().min(3, 'Username must be at least 3 characters').required('Username is required'),
  email: Yup.string().email('Invalid email format').required('Email is required'),
  password: Yup.string().min(4, 'password must be at least 4 characters').required('Pincode is required'),
  terms: Yup.boolean().oneOf([true], 'You must accept Terms & Conditions')
})

export { validationSchemaLogin, validationSchemaRegister }
