import { FC, JSX, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router'
import { useTitle } from '../../../../hooks'
import { useFormik } from 'formik'
import { Box, Button, Checkbox, FormControlLabel, TextField, Typography, useTheme } from '@mui/material'
import { BookingLayout } from '../../../../layouts'
import PhoneNumberField from './PhoneNumberField'
import type { AppDispatch } from '../../../../types/store'
import { bookingValidationSchema } from '../../../../validation/booking'
import { initialValueBookingDetail } from '../../../../constants/initialValue'
import type { IBookingDetail } from '../../../../types/pages/bookingDetails'
import { setBookingDetails } from '../../../../store/reducers/bookingDetail.reducer'
import { commonSettings } from '../../../../utils/settings'
import { useConfig } from '../../../../components/ConfigProvider/ConfigProvider'

const DetailsBookingPage: FC = (): JSX.Element => {
  useTitle('Booking Details')
  const navigate = useNavigate()
  const theme = useTheme()
  const dispatch = useDispatch<AppDispatch>()
  const bookingDetail = commonSettings.getStorageJson('bookingDetail')
  const { name: nameBrand } = useConfig()
  const handleSubmitInfoDetail = (values: IBookingDetail) => {
    commonSettings.setStorageJson('bookingDetail', values)
    dispatch(setBookingDetails(values))
    navigate('/summary-booking')
  }

  const formikBag = useFormik<IBookingDetail>({
    initialValues: initialValueBookingDetail,
    validationSchema: bookingValidationSchema,
    onSubmit: handleSubmitInfoDetail
  })

  const { values, errors, touched, isValid, handleChange, handleSubmit, handleBlur, setValues } = formikBag
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (bookingDetail) {
      setValues(bookingDetail as IBookingDetail)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <BookingLayout title='Booking details'>
      <Box component={'form'} onSubmit={handleSubmit} sx={{ py: 3 }}>
        {/* Firstname */}
        <Typography variant='subheadline14SemiBold' sx={{ mb: 1 }}>
          Firstname{' '}
          <Typography component='span' sx={{ color: 'red' }}>
            *
          </Typography>
        </Typography>
        <TextField
          fullWidth
          name='firstName'
          placeholder='Enter First Name'
          value={values.firstName}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.firstName && Boolean(errors.firstName)}
          helperText={touched.firstName && errors.firstName}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 3,
              bgcolor: 'neutralLightest'
            },
            mb: 1
          }}
        />

        {/* Lastname */}
        <Typography variant='subheadline14SemiBold' sx={{ mb: 1 }}>
          Lastname{' '}
          <Typography component='span' sx={{ color: 'red' }}>
            *
          </Typography>
        </Typography>
        <TextField
          fullWidth
          name='lastName'
          placeholder='Enter Last Name'
          value={values.lastName}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.lastName && Boolean(errors.lastName)}
          helperText={touched.lastName && errors.lastName}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 3,
              bgcolor: 'neutralLightest'
            },
            mb: 1
          }}
        />

        {/* Email */}
        <Typography variant='subheadline14SemiBold' sx={{ mb: 1 }}>
          Email Address{' '}
          <Typography component='span' sx={{ color: 'red' }}>
            *
          </Typography>
        </Typography>
        <TextField
          fullWidth
          name='email'
          placeholder='Enter Email'
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.email && Boolean(errors.email)}
          helperText={touched.email && errors.email}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 3,
              bgcolor: 'neutralLightest'
            },
            mb: 1
          }}
        />

        {/* Phone number */}
        <Typography variant='subheadline14SemiBold' sx={{ mb: 1 }}>
          Phone Number{' '}
          <Typography component='span' sx={{ color: 'red' }}>
            *
          </Typography>
        </Typography>
        <PhoneNumberField name='phoneNumber' formik={formikBag} />

        {/* Terms & Conditions */}
        <FormControlLabel
          control={<Checkbox name='agreeTerms' checked={values.agreeTerms} onChange={handleChange} />}
          label={
            <Typography variant='body14Regular' sx={{ color: theme.palette.customColors.neutralMain }}>
              I agree to {nameBrand}{' '}
              <Link
                to='/terms-of-service'
                target='_blank'
                style={{
                  textDecoration: 'none'
                }}
              >
                <Typography variant='body14SemiBold' component='span' sx={{ color: theme.palette.primary.main }}>
                  Terms of Service
                </Typography>
              </Link>{' '}
              and{' '}
              <Link
                to='/privacy-policy'
                target='_blank'
                style={{
                  textDecoration: 'none'
                }}
              >
                <Typography variant='body14SemiBold' component='span' sx={{ color: theme.palette.primary.main }}>
                  Privacy Policy
                </Typography>
              </Link>
            </Typography>
          }
          sx={{ mt: 3, mb: 1 }}
        />
        {touched.agreeTerms && errors.agreeTerms && (
          <Typography sx={{ color: 'red', fontSize: 12, mt: 1 }}>{errors.agreeTerms}</Typography>
        )}

        {/* Next Button */}
        <Button
          type='submit'
          variant='contained'
          fullWidth
          sx={{
            mt: 2,
            bgcolor: isValid ? theme.palette.customColors.primaryDark : theme.palette.customColors.neutralMain,
            color: '#fff',
            height: 50,
            fontSize: '16px',
            borderRadius: 2,
            textTransform: 'none',
            '&:hover': {
              bgcolor: '#D9431F'
            }
          }}
          disabled={!isValid}
        >
          <Typography variant='heading16Medium'>Next</Typography>
        </Button>
      </Box>
    </BookingLayout>
  )
}

export default DetailsBookingPage
