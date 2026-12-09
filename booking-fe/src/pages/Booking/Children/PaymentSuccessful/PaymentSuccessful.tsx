import { useEffect, useState } from 'react'
import { Box, Button, Divider, Stack, Typography } from '@mui/material'
import { useNavigate } from 'react-router'
import { styled, useTheme } from '@mui/material/styles'
import MuiCard from '@mui/material/Card'
import FeatherIcon from 'feather-icons-react'
import { get, isEmpty, isNil } from 'lodash'
import { commonSettings } from '../../../../utils/settings'
import { useWindowSize } from 'react-use'
import Confetti from 'react-confetti'
import { bookingServices } from '../../../../services'
import { Location } from '../../../../types/pages/location'
import moment from 'moment'
import { clearAllStore } from '../../../../store'
import { RedirectHomePage } from '../../../../components/NotFound'
const SignUpContainer = styled(Stack)(({ theme }) => ({
  height: 'calc((1 - var(--template-frame-height, 0)) * 100dvh)',
  minHeight: '100%',
  padding: theme.spacing(2),
  [theme.breakpoints.up('sm')]: {
    padding: theme.spacing(4)
  }
}))

const Card = styled(MuiCard)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignSelf: 'center',
  width: '100%',
  padding: theme.spacing(1),
  gap: theme.spacing(2),
  margin: 'auto',
  boxShadow: 'none',
  [theme.breakpoints.up('sm')]: {
    width: '500px'
  },
  paddingBottom: theme.spacing(10)
  // border: '1px solid black'
}))
export interface TherapistService {
  therapistId: string
  therapistName: string
  serviceId: string
  serviceName: string
  serviceDuration: number
  servicePrice: number
  fromTime: string
  toTime: string
}
const PaymentSuccessfulPage = () => {
  const { width, height } = useWindowSize()
  const theme = useTheme()
  const locationStorage = commonSettings.getStorageJson('currentLocation')
  const locationSelected = locationStorage && (locationStorage as Location[])[0]
  const navigate = useNavigate()
  const selectedDate = commonSettings.getStorageJson('selectedDate')
  const selectedDateString = String(selectedDate || 'Saturday 22 February')
  const payload = commonSettings.getStorageJson('payload')
  const paymentIntentId = commonSettings.getStorage('payment_intent_id')
  const [paymentSuccess, setPaymentSuccess] = useState<boolean>(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    // if (!paymentSuccess) {
    //   navigate('/checkout')
    // } else {
    // get data of count_create_booking from local storage and if it is 1 then navigate to homePage and clear the local storage
    const countCreateBooking = commonSettings.getStorage('count_create_booking')
    if (countCreateBooking === 1) {
      handleBackHome()
      // clear the local storage
    } else {
      const paymentSuccess = localStorage.getItem('paymentSuccess')
      if (paymentSuccess) {
        handleCreateBooking()
      }
    }
    // }

    // const handleBeforeUnload = () => {
    //   const updatedCountCreateBooking = commonSettings.getStorage('count_create_booking')

    //   if (isNil(updatedCountCreateBooking)) {
    //     commonSettings.clearStorageItem('count_create_booking')
    //   } else {
    //     commonSettings.clearStorageItem('payload')
    //     commonSettings.clearStorageItem('payment_intent_id')
    //   }
    // }

    // window.addEventListener('beforeunload', handleBeforeUnload)

    // return () => {
    //   window.removeEventListener('beforeunload', handleBeforeUnload)
    // }
  }, [])

  const therapistSelected: TherapistService[] = commonSettings.getStorageJson('therapistSelected') ?? []

  const sortedServices =
    therapistSelected.length > 0 ? therapistSelected.sort((a, b) => moment(a.fromTime).diff(moment(b.fromTime))) : []

  const startTime = sortedServices.length > 0 ? moment(sortedServices[0].fromTime).format('hh:mm A') : '--:--'

  const endTime =
    sortedServices.length > 0 ? moment(sortedServices[sortedServices.length - 1].toTime).format('hh:mm A') : '--:--'

  const handleCreateBooking = async () => {
    try {
      const response = await bookingServices.createBooking({ ...(payload || {}), payment_intent_id: paymentIntentId })
      if (response === 'booking_create_success') {
        setPaymentSuccess(true)
        commonSettings.setStorage('count_create_booking', 1)
        // clear payment success from local storage to prevent multiple booking
        commonSettings.clearStorageItem('paymentSuccess')
      }
    } catch (error: unknown) {
      console.log(error)
    }
  }
  const handleBackHome = () => {
    commonSettings.clearStorageItem('depositAmount')
    commonSettings.clearStorageItem('bookingDetail')
    commonSettings.clearStorageItem('payload')
    commonSettings.clearStorageItem('paymentSuccess')
    commonSettings.clearStorageItem('currentLocation')
    commonSettings.clearStorageItem('locationSelected')
    commonSettings.clearStorageItem('anyProfessionalTherapist')
    commonSettings.clearStorageItem('therapistSelected')
    commonSettings.clearStorageItem('servicesSelected')
    commonSettings.clearStorageItem('selectedTime')
    commonSettings.clearStorageItem('selectedDate')
    commonSettings.clearStorageItem('count_create_booking')
    clearAllStore()
    navigate('/')
  }
  if (isNil(payload)) {
    return <RedirectHomePage />
  }

  return (
    paymentSuccess && (
      <SignUpContainer direction='column' justifyContent='space-between'>
        <Confetti width={width} height={height} tweenDuration={5000} />
        <Card variant='elevation'>
          <Typography variant='masteryKingdom' textAlign={'center'}>
            Payment successful
          </Typography>
          <Box textAlign={'center'}>
            <Typography variant='title20SemiBold'>Thank you! Your booking has been confirmed.</Typography>
            <Typography variant='callout12Medium' color='customColors.neutralMain'>
              Please check your email for receipt and booking details
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <img
              src={
                'https://images.unsplash.com/photo-1583417267826-aebc4d1542e1?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
              }
              alt='Salon'
              width={60}
              height={60}
              style={{ borderRadius: '8px' }}
            />
            <Box>
              <Typography variant='heading16Medium'>{get(locationSelected, 'name') || 'Hair Avenue'}</Typography>
              <Stack direction={'row'} justifyContent={'center'} alignItems={'center'} gap={0.5}>
                <FeatherIcon
                  size={theme.typography.h5.fontSize}
                  icon='map-pin'
                  color={theme.palette.customColors.neutralMain}
                />
                <Typography variant='subheadline14Medium' color='customColors.neutralMain'>
                  {!isEmpty(locationSelected)
                    ? `${get(locationSelected, 'address.street')}, ${get(locationSelected, 'address.state')}, ${get(locationSelected, 'address.city')}, ${get(locationSelected, 'address.country')}`
                    : 'Moratuwa, Colombo'}
                </Typography>
              </Stack>
            </Box>
          </Box>
          <Divider />
          <Box justifyContent={'start'}>
            <Stack direction={'row'} alignItems={'center'} gap={1} mb={1}>
              <FeatherIcon size={theme.typography.body1.fontSize} icon='calendar' />
              <Typography variant='body14SemiBold'>{selectedDateString || 'Saturday 22 February'}</Typography>
            </Stack>
            <Stack direction={'row'} alignItems={'center'} gap={1}>
              <FeatherIcon size={theme.typography.body1.fontSize} icon='clock' />
              <Typography variant='body14SemiBold'>{`${startTime} - ${endTime}`}</Typography>
            </Stack>
          </Box>
        </Card>
        <Box display={'flex'} flexDirection={'column'} width={'100%'} padding={2} gap={1}>
          {/* <Button
            variant='contained'
            startIcon={<FeatherIcon size={theme.typography.body1.fontSize} icon='plus-circle' />}
            sx={{ textTransform: 'none' }}
          >
            Add to calendar
          </Button> */}
          <Button variant='outlined' sx={{ textTransform: 'none', width: '100%' }} onClick={handleBackHome}>
            Back to Home
          </Button>
        </Box>
      </SignUpContainer>
    )
  )
}

export default PaymentSuccessfulPage
