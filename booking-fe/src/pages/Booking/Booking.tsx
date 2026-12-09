import { FC, JSX, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useTitle } from '../../hooks'
import {
  Box,
  TextField,
  Typography,
  Button,
  InputAdornment,
  Stack,
  useTheme,
  Grid2 as Grid,
  Snackbar,
  Alert,
  IconButton
} from '@mui/material'
import { CalendarToday, ExpandMore } from '@mui/icons-material'
import { get, isEmpty, filter } from 'lodash'
import { commonSettings } from '../../utils/settings'
import { useConfig } from '../../components/ConfigProvider/ConfigProvider'
import { MapPin, X } from 'feather-icons-react'
import { therapistServices, locationServices } from '../../services'
import { getDisabledDatesOnly } from '../../helpers/check'
import { TherapistService } from '../Booking/Children/PaymentSuccessful/PaymentSuccessful'

interface ILocationSelected {
  id: string
  name: string
  brand_id: string
  address: {
    city: string
    state: string
    street: string
    country: string
    postal_code: string
  }
  contact: {
    email: string
    phone_number: string
  }
  business_hours: {
    Friday: {
      hours: string
      status: string
    }
    Monday: {
      hours: string
      status: string
    }
    Sunday: {
      hours: null
      status: 'off'
    }
    Tuesday: {
      hours: string
      status: string
    }
    Saturday: {
      hours: string
      status: string
    }
    Thursday: {
      hours: string
      status: string
    }
    Wednesday: {
      hours: string
      status: string
    }
  }
  status: string
  created_at: string
  updated_at: string
  services: []
  therapists: {
    id: string
    first_name: string
    last_name: string
    date_of_birth: string
    gender: string
    avatar: string | null
    payment_method: string
    account_number: string
    bank_name: string
    swift_code: string
    is_verified: boolean
    specialty: string
    contact: {
      email: string
      phone_number: string
    }
    skills: null
    years_of_experience: 0
    certification_details: string
    status: string
    availability: []
    rate_per_hour: number
    working_type: string
    color: string
    username: string | null
    password: string
    hash: string
    email: string
    name: string
    pivot: {
      location_id: string
      therapist_id: string
    }
  }[]
}

const BookingPage: FC = (): JSX.Element => {
  const tenant = useConfig()
  console.log('🔍 Tenant:', tenant)

  useTitle(`${tenant.name} Booking`)
  const theme = useTheme()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [showLocationAlert, setShowLocationAlert] = useState(false)
  const [therapistSelect, setTherapistSelect] = useState<TherapistService[]>(
    (commonSettings.getStorageJson('therapistSelected') as TherapistService[]) || []
  )
  const [locationData, setLocationData] = useState<ILocationSelected | undefined>(
    commonSettings.getStorageJson('locationSelected') as ILocationSelected | undefined
  )

  const renderTherapistValue = get(therapistSelect, '[0].therapistName', '')

  //Lấy location từ state
  const locationSelected = locationData
  // Navigation handlers
  const handleNavigateHome = () => navigate('/')
  const handleNavigateLocationPage = () => navigate('/locations')
  // const handleNavigateServicesPage = () => {
  //   if (isEmpty(commonSettings.getStorageJson('locationSelected'))) {
  //     setShowLocationAlert(true)
  //     return
  //   }
  //   navigate('/services')
  // }
  const handleNavigateSelectTimePage = () => {
    if (isEmpty(commonSettings.getStorageJson('locationSelected'))) {
      setShowLocationAlert(true)
      return
    }
    navigate('/date-time-booking')
  }
  // const handleNavigateTherapistsPage = () => {
  //   if (isEmpty(commonSettings.getStorageJson('locationSelected'))) {
  //     setShowLocationAlert(true)
  //     return
  //   }
  //   navigate('/therapists')
  // }
  const handleNavigateDetail = () => {
    if (therapistSelect) {
      navigate('/details')
    } else {
      navigate('/therapists')
    }
  }

  const handleRemoveService = (serviceToRemove: TherapistService) => {
    const updatedServices = filter(
      therapistSelect,
      (service) =>
        !(
          service.serviceId === serviceToRemove.serviceId &&
          service.therapistId === serviceToRemove.therapistId &&
          service.fromTime === serviceToRemove.fromTime
        )
    )
    setTherapistSelect(updatedServices)
    commonSettings.setStorageJson('therapistSelected', updatedServices)
  }

  useEffect(() => {
    if (locationSelected) {
      handleGetTherapistsByLocation()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (locationSelected) {
      handleGetTherapistsByLocation()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationSelected])

  useEffect(() => {
    const locationId = searchParams.get('location')
    if (locationId) {
      handleGetLocationDetail(locationId)
    }
  }, [searchParams, tenant])

  // Đồng bộ locationData với localStorage khi có thay đổi từ bên ngoài
  useEffect(() => {
    const handleLocationStorageChange = () => {
      const updatedLocation = commonSettings.getStorageJson('locationSelected') as ILocationSelected | undefined
      setLocationData(updatedLocation)
    }

    // Listen for storage changes
    window.addEventListener('storage', handleLocationStorageChange)

    // Also check periodically in case changes come from same tab
    const interval = setInterval(() => {
      const currentLocation = commonSettings.getStorageJson('locationSelected') as ILocationSelected | undefined
      if (JSON.stringify(currentLocation) !== JSON.stringify(locationData)) {
        setLocationData(currentLocation)
      }
    }, 1000)

    return () => {
      window.removeEventListener('storage', handleLocationStorageChange)
      clearInterval(interval)
    }
  }, [locationData])

  // Đồng bộ therapistSelect với localStorage khi có thay đổi từ bên ngoài
  useEffect(() => {
    const handleStorageChange = () => {
      const updatedServices = (commonSettings.getStorageJson('therapistSelected') as TherapistService[]) || []
      setTherapistSelect(updatedServices)
    }

    // Listen for storage changes
    window.addEventListener('storage', handleStorageChange)

    // Also check periodically in case changes come from same tab
    const interval = setInterval(() => {
      const currentServices = (commonSettings.getStorageJson('therapistSelected') as TherapistService[]) || []
      if (JSON.stringify(currentServices) !== JSON.stringify(therapistSelect)) {
        setTherapistSelect(currentServices)
      }
    }, 1000)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(interval)
    }
  }, [therapistSelect])

  const handleGetTherapistsByLocation = async () => {
    const response = await therapistServices.getAllTherapist({
      location_id: get(locationSelected, 'id', ''),
      service_group_id: ''
    })
    if (response.length > 0) {
      const dayOff = getDisabledDatesOnly(response)
      commonSettings.setStorageJson('dayOff', dayOff)
    }
  }

  const handleGetLocationDetail = async (locationId: string) => {
    try {
      const response = await locationServices.getDetailLocation(locationId)
      if (response) {
        commonSettings.setStorageJson('locationSelected', response)
        setLocationData(response) // Cập nhật state để trigger re-render
      }
    } catch (error) {
      console.error('Error fetching location details:', error)
      setShowLocationAlert(true)
    }
  }

  const addressLocation = get(locationData, 'address', {})
  const renderValueLocation = !isEmpty(addressLocation)
    ? `${get(addressLocation, 'street', '')}, ${get(addressLocation, 'city', '')}, ${get(addressLocation, 'state', '')}, ${get(addressLocation, 'city', '')}`
    : ''

  const renderServices = get(commonSettings.getStorageJson('servicesSelected'), 'name', '')
  const selectedDate = commonSettings.getStorageJson('selectedDate')
  // const selectedTime = commonSettings.getStorageJson('selectedTime')

  // Check if location is selected
  const isLocationSelected = !isEmpty(locationData)

  return (
    <Box sx={{ width: '100%', maxWidth: 400 }}>
      {/* Location selection alert */}
      <Snackbar
        open={showLocationAlert}
        autoHideDuration={6000}
        onClose={() => setShowLocationAlert(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity='warning' onClose={() => setShowLocationAlert(false)}>
          Please select a location first before choosing other options.
        </Alert>
      </Snackbar>

      <Stack flexDirection={'row'} alignItems={'center'}>
        <Button onClick={handleNavigateHome} sx={{ mt: 2 }}>
          {isEmpty(get(tenant, 'logo')) ? '' : <img src={get(tenant, 'logo')} width={80} alt={'logo'} loading='lazy' />}
        </Button>
      </Stack>

      {/* Title section */}
      {/* <Typography variant='masteryKingdom' fontWeight='400' sx={{ fontSize: '24px', lineHeight: '47px' }}>
        Welcome to
      </Typography>
      <Typography
        variant='masteryKingdom'
        fontWeight='400'
        component={'span'}
        sx={{ fontSize: '40px', lineHeight: '47px' }}
      >
        {tenant.name as string}
      </Typography> */}
      {/* <Typography
        variant='masteryKingdom'
        fontWeight='400'
        component={'span'}
        sx={{ fontSize: '24px', lineHeight: '47px' }}
      >
        {' '}
        booking
      </Typography> */}

      <Typography variant='body14Regular' sx={{ mt: 1, mb: 3, color: theme.palette.customColors.neutralMain }}>
        Pick a location, choose a time, confirm your booking, and receive instant confirmation.
      </Typography>

      {/* Location */}
      <Typography variant='subheadline14SemiBold' sx={{ mb: 1 }}>
        Location
      </Typography>
      <TextField
        fullWidth
        placeholder='Enter a new location'
        onFocus={handleNavigateLocationPage}
        sx={{ mb: 2, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
        value={renderValueLocation}
        InputProps={{
          startAdornment: (
            <InputAdornment position='start'>
              <MapPin size={20} />
            </InputAdornment>
          )
        }}
      />

      {/* Date & Time - Disabled if no location */}
      <Typography variant='subheadline14SemiBold' sx={{ mb: 1 }}>
        Preferred time slots
      </Typography>
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12 }}>
          <TextField
            fullWidth
            placeholder='Any day'
            onFocus={handleNavigateSelectTimePage}
            sx={{
              '& .MuiOutlinedInput-root': { borderRadius: 2 },
              '& .Mui-disabled': { cursor: 'not-allowed' }
            }}
            value={selectedDate}
            disabled={!isLocationSelected}
            InputProps={{
              startAdornment: (
                <InputAdornment position='start'>
                  <CalendarToday color={isLocationSelected ? 'disabled' : 'action'} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position='end'>
                  <ExpandMore color={isLocationSelected ? 'disabled' : 'action'} />
                </InputAdornment>
              )
            }}
          />
        </Grid>
        {/* <Grid size={{ xs: 6 }}>
          <TextField
            fullWidth
            placeholder='Any time'
            onFocus={handleNavigateSelectTimePage}
            sx={{
              '& .MuiOutlinedInput-root': { borderRadius: 2 },
              '& .Mui-disabled': { cursor: 'not-allowed' }
            }}
            value={selectedTime}
            disabled={!isLocationSelected}
            InputProps={{
              startAdornment: (
                <InputAdornment position='start'>
                  <WatchLater color={isLocationSelected ? 'disabled' : 'action'} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position='end'>
                  <ExpandMore color={isLocationSelected ? 'disabled' : 'action'} />
                </InputAdornment>
              )
            }}
          />
        </Grid> */}
      </Grid>

      {/* Render Selected Services */}
      {therapistSelect.length > 0 && (
        <Box sx={{ mb: 2, mt: 1 }}>
          <Typography variant='subheadline14SemiBold' sx={{ mb: 1 }}>
            Selected Services
          </Typography>
          {therapistSelect.map((service, index) => (
            <Box
              key={`${service.serviceId}-${service.therapistId}-${service.fromTime}-${index}`}
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                py: 1,
                px: 2,
                mb: 1,
                borderRadius: 2,
                backgroundColor: theme.palette.grey[50],
                border: '1px solid',
                borderColor: theme.palette.grey[200]
              }}
            >
              <Box sx={{ flex: 1 }}>
                <Typography variant='body14SemiBold'>{service.serviceName}</Typography>
                <Typography variant='caption' color='text.secondary'>
                  with {service.therapistName || 'Any professional'}
                </Typography>
                {service.fromTime && (
                  <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
                    {new Date(service.fromTime).toLocaleDateString()} at{' '}
                    {new Date(service.fromTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Typography>
                )}
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant='body14SemiBold' color='primary.main'>
                  ${service.servicePrice.toFixed(2)}
                </Typography>
                <IconButton
                  size='small'
                  onClick={() => handleRemoveService(service)}
                  sx={{
                    color: 'error.main',
                    '&:hover': {
                      backgroundColor: 'error.light',
                      color: 'error.dark'
                    }
                  }}
                >
                  <X size={16} />
                </IconButton>
              </Box>
            </Box>
          ))}
        </Box>
      )}

      {/* Services - Disabled if no location */}
      {/* <Typography variant='subheadline14SemiBold' sx={{ mb: 1 }}>
        Services
      </Typography>
      <TextField
        fullWidth
        placeholder='Please choose your service'
        value={'Select service'}
        onFocus={handleNavigateServicesPage}
        sx={{
          mb: 2,
          '& .MuiOutlinedInput-root': { borderRadius: 2 },
          '& .Mui-disabled': { cursor: 'not-allowed' }
        }}
        disabled={!selectedDate}
        InputProps={{
          startAdornment: (
            <InputAdornment position='start'>
              <Search size={20} />
            </InputAdornment>
          )
        }}
      /> */}

      {/* Therapist - Disabled if no location */}
      {/* <Typography variant='subheadline14SemiBold' sx={{ mb: 1 }}>
        Therapist
      </Typography>
      <TextField
        fullWidth
        placeholder='Best Available Therapist'
        value={renderTherapistValue}
        onFocus={handleNavigateTherapistsPage}
        sx={{
          mb: 3,
          '& .MuiOutlinedInput-root': { borderRadius: 2 },
          '& .Mui-disabled': { cursor: 'not-allowed' }
        }}
        disabled={!renderServices}
        InputProps={{
          startAdornment: (
            <InputAdornment position='start'>
              <User size={20} />
            </InputAdornment>
          )
        }}
      /> */}

      {/* Continue Button */}
      <Button
        fullWidth
        variant='contained'
        sx={{
          color: '#fff',
          height: 50,
          margin: '16px 0',
          fontSize: '16px',
          fontWeight: 'bold',
          borderRadius: 2,
          textTransform: 'none',
          '&:hover': { bgcolor: '#4D4D4D' }
        }}
        disabled={
          isEmpty(addressLocation) ||
          isEmpty(renderServices) ||
          isEmpty(selectedDate) ||
          // isEmpty(selectedTime) ||
          isEmpty(renderTherapistValue)
        }
        onClick={handleNavigateDetail}
      >
        Continue
      </Button>
    </Box>
  )
}

export default BookingPage
