import React from 'react'
import { useFormik } from 'formik'
import * as Yup from 'yup'
import { HeaderBack, Input, Button, PhoneNumberField } from '@/components'
import { Link, useNavigate } from 'react-router-dom'
import { updateBooking } from '@/store/slice'
import { useAppSelector, useAppDispatch } from '@/store'
import { Checkbox } from '@mui/material'
import { bookingValidationSchema } from '@/validation'

const phoneRegex = /^\+[1-9]\d{1,14}$/

const validationSchema = Yup.object({
  firstName: Yup.string().trim().required('First name is required'),
  email: Yup.string().trim().email('Invalid email').required('Email is required'),
  phone: Yup.string().matches(phoneRegex, 'Enter valid phone number').required('Phone is required'),
  agree: Yup.boolean()
})

const Information: React.FC = () => {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { booking } = useAppSelector((state) => state.booking)

  const formik = useFormik({
    initialValues: {
      firstName: booking?.first_name || '',
      lastName: booking?.last_name || '',
      email: booking?.email || '',
      phoneNumber: booking?.phone || '',
      agreeTerms: booking?.agree_terms || false
    },
    validationSchema: bookingValidationSchema,
    enableReinitialize: true,
    onSubmit: async (values) => {
      // Dispatch booking info to Redux
      dispatch(
        updateBooking({
          first_name: values.firstName,
          email: values.email,
          phone: values.phoneNumber,
          location_id: booking?.location_id || '',
          agree_terms: values.agreeTerms
        })
      )

      // Navigate to summary page
      navigate('/summary')
    }
  })

  const { values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting, isValid } = formik

  return (
    <div className='h-full bg-white flex flex-col w-full pt-4'>
      <div className='flex-1 overflow-hidden px-4'>
        <HeaderBack title='Booking details' closeTo='/' />

        <form onSubmit={handleSubmit} className='flex flex-col gap-4 mt-6'>
          <div>
            <div className='text-sm text-black mb-1 text-left'>FullName</div>
            <Input
              name='firstName'
              placeholder='Enter your name'
              value={values.firstName}
              onChange={handleChange}
              onBlur={handleBlur}
              errorMessage={touched.firstName ? errors.firstName : ''}
              fullWidth
            />
          </div>

          <div>
            <div className='text-sm text-black mb-1 text-left'>Email address</div>
            <Input
              name='email'
              type='email'
              placeholder='Enter email'
              value={values.email}
              onChange={handleChange}
              onBlur={handleBlur}
              errorMessage={touched.email ? errors.email : ''}
              fullWidth
            />
          </div>

          <div>
            <div className='text-sm text-black mb-1 text-left'>Phone number</div>
            <PhoneNumberField name='phoneNumber' formik={formik} />
          </div>

          <label className='flex items-start gap-2 mt-1'>
            <Checkbox
              checked={values.agreeTerms}
              onChange={handleChange}
              onBlur={handleBlur}
              name='agreeTerms'
              sx={{
                color: '#d1d5db',
                width: '20px',
                height: '20px',
                borderRadius: '6px',
                '&.Mui-checked': {
                  color: '#f97316'
                }
              }}
            />
            <span className='text-sm text-gray-700'>
              I agree to the{' '}
              <Link to='/terms' className='text-orange-500 hover:underline'>
                Terms of service
              </Link>{' '}
              &{' '}
              <Link to='/privacy' className='text-orange-500 hover:underline'>
                Privacy policy
              </Link>
            </span>
          </label>
          {touched.agreeTerms && errors.agreeTerms && <div className='text-sm text-red-500'>{errors.agreeTerms}</div>}
        </form>
      </div>

      {/* Fixed button at bottom */}
      <div className='fixed bottom-0 left-0 right-0 bg-white p-4'>
        <Button
          type='submit'
          variant='primary'
          className='w-full'
          disabled={!isValid || isSubmitting || !values.agreeTerms}
          isLoading={isSubmitting}
          onClick={handleSubmit}
        >
          Confirm
        </Button>
      </div>
    </div>
  )
}

export default Information
