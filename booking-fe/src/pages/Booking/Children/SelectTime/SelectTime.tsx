import { FC, JSX, useState, useMemo, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
// import { useNavigate } from 'react-router'
// import { useTitle, useTimeSlots } from '../../../../hooks'
import { useSelectedDate, useTitle } from '../../../../hooks'
// import { Box, Button, Divider, Typography, Grid2 as Grid, Stack, useTheme } from '@mui/material'
import { Box, Typography, useTheme, Button, Skeleton } from '@mui/material'
// import { Box, Button, Typography, Stack, useTheme } from '@mui/material'
import { LocalizationProvider, DateCalendar } from '@mui/x-date-pickers'
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment'
import { get, isEmpty } from 'lodash'
import moment, { Moment } from 'moment'
import { BookingLayout } from '../../../../layouts'
import { commonSettings } from '../../../../utils/settings'
import { RootState } from '../../../../types/store'
import { isDayFullyBooked } from '../../../../helpers/time'
import { getDisabledDatesOnly } from '../../../../helpers/check'
import { therapistServices, serviceGroupBookingServices } from '../../../../services'
import { setTherapistTimeSlots } from '../../../../store/reducers/therapist.reducer'
import { AppDispatch } from '../../../../types/store'
import { ServiceGroup } from '../../../../types/pages/service'
import { Therapist, Service } from '../../../../types/pages/therapist'
import { AvailabilityTherapist } from '../../../../types/pages/common'
import ServicesPage from '../Services'
import { AlertCircle } from 'feather-icons-react'

// Loading Skeleton Component
const LoadingSkeleton = () => (
  <Box sx={{ p: 2 }}>
    <Skeleton variant='rectangular' height={40} sx={{ mb: 2 }} />
    <Skeleton variant='rectangular' height={60} sx={{ mb: 1 }} />
    <Skeleton variant='rectangular' height={60} sx={{ mb: 1 }} />
    <Skeleton variant='rectangular' height={60} />
  </Box>
)

// Main component for selecting date and time for booking
const SelectTime: FC = (): JSX.Element => {
  // Set page title
  useTitle('Date & Time')

  // const navigate = useNavigate()
  const theme = useTheme()
  const locationSelected = commonSettings.getStorageJson('locationSelected')
  const { selectedDate, setSelectedDate } = useSelectedDate()

  // States
  const [serviceGroups, setServiceGroups] = useState<ServiceGroup[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [therapistData, setTherapistData] = useState<Therapist[]>([])

  const dispatch = useDispatch<AppDispatch>()

  // Get business hours from Redux store
  const businessHours = useSelector((state: RootState) =>
    get(state, 'LocationReducer.locationSelected.business_hours', {})
  )

  const dayOff = commonSettings.getStorageJson<string[]>('dayOff')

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

  // Function to calculate time slots for therapist and service
  const calculateTimeSlots = (therapist: Therapist, service: Service, date: string) => {
    const chooseDay = moment(date).format('YYYY-MM-DD')
    const availability = get(therapist, 'availability', [])
    const todayAvailability = availability.find((item: AvailabilityTherapist) => item.date === chooseDay)

    if (!todayAvailability || isEmpty(get(todayAvailability, 'hours'))) {
      return []
    }

    // Lấy service bookings của therapist này
    const serviceBookings = JSON.parse(therapist.service_bookings || '[]')
    // Lọc bookings cho ngày cụ thể
    const dayBookings = serviceBookings.filter(
      (booking: { from_time: string; to_time: string; status_request: string }) =>
        moment(booking.from_time).format('YYYY-MM-DD') === chooseDay &&
        booking.status_request !== 'Rejected' &&
        booking.status_request !== 'Expired'
    )

    // Sắp xếp bookings theo thời gian bắt đầu
    const sortedBookings = dayBookings.sort(
      (a: { from_time: string; to_time: string }, b: { from_time: string; to_time: string }) =>
        moment(a.from_time).diff(moment(b.from_time))
    )

    // Lấy business hours CHUNG của location
    const currentDay = moment(chooseDay).format('dddd')
    const hours = get(locationSelected, 'business_hours', {}) as Record<string, { hours: string }>
    const currentDayHours = hours[currentDay]

    const [fromTime, toTime] = currentDayHours.hours.split(' - ').map((time: string) => time.trim())

    // Thử dùng local timezone thay vì UTC
    const userTz = moment.tz.guess()

    const from = moment.tz(`${fromTime} ${chooseDay}`, 'h:mm A YYYY-MM-DD', userTz)
    const to = moment.tz(`${toTime} ${chooseDay}`, 'h:mm A YYYY-MM-DD', userTz)
    const duration = parseInt(get(service, 'duration', '0'), 10)

    // Handle today's time
    const isToday = moment(chooseDay).isSame(moment(), 'day')
    let startTime = from.clone()

    if (isToday) {
      const now = moment()
      if (now.isAfter(from)) {
        startTime = now
        if (startTime.minutes() % 15 !== 0) {
          startTime.add(15 - (startTime.minutes() % 15), 'minutes')
        }
      }
    }

    // Tìm các khoảng thời gian rãnh từ bookings
    const availableRanges: Array<{ start: moment.Moment; end: moment.Moment }> = []
    let currentTime = startTime.clone()

    // Tìm khoảng rãnh giữa các bookings
    sortedBookings.forEach((booking: { from_time: string; to_time: string }) => {
      const bookingStart = moment(booking.from_time)
      const bookingEnd = moment(booking.to_time)

      // Nếu có khoảng trống trước booking
      if (currentTime.isBefore(bookingStart)) {
        availableRanges.push({
          start: currentTime,
          end: bookingStart
        })
      }

      // Cập nhật currentTime đến thời điểm kết thúc booking
      currentTime = moment.max(currentTime, bookingEnd)
    })

    // Thêm khoảng rãnh cuối cùng (nếu có)
    if (currentTime.isBefore(to)) {
      availableRanges.push({
        start: currentTime,
        end: to
      })
    }

    // Tạo time slots từ các khoảng rãnh
    const timeSlots: Array<{ time: string; isAvailable: boolean }> = []

    availableRanges.forEach((range) => {
      let slotTime = range.start.clone()

      // Tạo slots cứ 15 phút cho đến khi + duration không đụng chạm end
      while (slotTime.clone().add(duration, 'minutes').isSameOrBefore(range.end)) {
        timeSlots.push({
          time: slotTime.format('HH:mm'),
          isAvailable: true
        })

        slotTime = slotTime.add(15, 'minutes')
      }
    })

    // Nếu không có time slot nào thì trả về array rỗng
    if (timeSlots.length === 0) {
      console.log('No time slots available for therapist:', therapist.id, 'service:', service.id)
    }

    return timeSlots
  }

  // Main function to get data and calculate time slots
  const handleGetDataByLocation = async (date: string) => {
    try {
      setLoading(true)
      setError(null)

      const locationId = get(locationSelected, 'id', '')

      // Call both APIs in parallel
      const [therapistResponse, serviceGroupResponse] = await Promise.all([
        therapistServices.getAllTherapist({
          location_id: locationId,
          service_group_id: ''
        }),
        serviceGroupBookingServices.getServiceGroup(locationId)
      ])

      if (isEmpty(serviceGroupResponse)) {
        setServiceGroups([])
      } else {
        setServiceGroups(serviceGroupResponse)
      }

      // Calculate time slots for each therapist and service
      if (!isEmpty(therapistResponse)) {
        setTherapistData(therapistResponse)
        therapistResponse.forEach((therapist: Therapist) => {
          therapist.services.forEach((service: Service) => {
            const timeSlots = calculateTimeSlots(therapist, service, date)

            dispatch(
              setTherapistTimeSlots({
                therapistId: therapist.id,
                date: moment(date).format('YYYY-MM-DD'),
                serviceId: service.id,
                timeSlots,
                service
              })
            )
          })
        })
      }
    } catch (err) {
      console.error('Error fetching data:', err)
      setError('Try again.')
      setServiceGroups([])
    } finally {
      setLoading(false)
    }
  }

  // Fetch service groups when date changes
  const handleDateChange = async (newDate: Moment) => {
    if (!newDate.isValid()) {
      console.error('Invalid date')
      return
    }

    setSelectedDate(newDate)
    await handleGetDataByLocation(newDate.format('YYYY-MM-DD'))
  }

  // Retry mechanism
  const handleRetry = () => {
    handleDateChange(selectedDate)
  }

  /**
   * Calculate disabled dates (fully booked days)
   * This memoized value will be recalculated only when businessHours changes
   */
  const disabledDates = useMemo<Set<string>>(() => {
    // Initialize result set
    const disabledDateSet = new Set<string>()

    // Set start date to today at midnight
    const startOfToday: Moment = moment().startOf('day')

    // Number of days to check for availability (30 days from today)
    const numberOfDaysToCheck = 30

    // Check each day for the next 30 days
    for (let offset = 0; offset <= numberOfDaysToCheck; offset++) {
      // Calculate current date to check
      const currentDate: Moment = startOfToday.clone().add(offset, 'day')

      // Format date as YYYY-MM-DD for comparison
      const formattedKey: string = currentDate.format('YYYY-MM-DD')

      // Check if the day is fully booked
      const fullyBooked: boolean = isDayFullyBooked(
        businessHours, // Business hours from Redux
        currentDate, // Current date being checked
        60 // Time slot interval in minutes
      )

      // Add to disabled set if fully booked
      if (fullyBooked) {
        disabledDateSet.add(formattedKey)
      }
    }

    if (dayOff) {
      dayOff.forEach((date) => {
        disabledDateSet.add(date)
      })
    }

    return disabledDateSet
  }, [businessHours, dayOff])

  useEffect(() => {
    if (locationSelected) {
      handleGetTherapistsByLocation()
      // Call data loading when component mounts
      handleGetDataByLocation(selectedDate.format('YYYY-MM-DD'))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Effect to handle case when selected date becomes fully booked
  useEffect(() => {
    const key = selectedDate.format('YYYY-MM-DD')
    if (disabledDates.has(key)) {
      // Find next available date
      const next = selectedDate.clone().add(1, 'day')
      while (disabledDates.has(next.format('YYYY-MM-DD'))) {
        next.add(1, 'day')
      }
      setSelectedDate(next)
      // setSelectedTime(null)
    }
  }, [disabledDates, selectedDate, setSelectedDate])

  // Navigation handlers
  // const handlePreviousPage = () => navigate(-1)

  // // Save selected date and time to storage and navigate back
  // const handleConfirm = () => {
  //   commonSettings.setStorageJson('selectedDate', selectedDate.format('DD MMM YYYY'))
  //   // commonSettings.setStorageJson('selectedTime', selectedTime)
  //   handlePreviousPage()
  // }

  return (
    <BookingLayout title='Date & Time'>
      <LocalizationProvider dateAdapter={AdapterMoment}>
        <Box>
          {/* Date Selection Section */}
          <Typography variant='title22SemiBold' sx={{ color: theme.palette.customColors.neutralBlack, ml: 2 }}>
            Select Date
          </Typography>

          {/* Calendar Component */}
          <DateCalendar
            value={selectedDate}
            onChange={(newDate) => {
              handleDateChange(moment(newDate))
            }}
            disablePast
            shouldDisableDate={(day: Moment) => disabledDates.has(day.format('YYYY-MM-DD'))}
            sx={{ mx: 2 }}
          />

          {/* Conditional Rendering for Services */}
          {loading ? (
            <LoadingSkeleton />
          ) : error ? (
            <Box
              sx={{
                mt: 3,
                p: 2,
                bgcolor: 'error.light',
                borderRadius: 1,
                textAlign: 'center'
              }}
            >
              <Typography color='error' sx={{ mb: 2 }}>
                {error}
              </Typography>
              <Button
                variant='contained'
                onClick={handleRetry}
                sx={{
                  bgcolor: theme.palette.primary.main,
                  color: 'white',
                  '&:hover': {
                    bgcolor: theme.palette.primary.dark
                  }
                }}
              >
                Thử lại
              </Button>
            </Box>
          ) : !serviceGroups.length ? (
            <Box
              sx={{
                mt: 3,
                p: 2,
                bgcolor: '#ccc',
                borderRadius: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 2
              }}
            >
              <AlertCircle size={20} color='black' />
              <Typography>Please select a date to view the list of services</Typography>
            </Box>
          ) : (
            <ServicesPage
              selectedDate={selectedDate.format('YYYY-MM-DD')}
              serviceGroups={serviceGroups}
              therapistData={therapistData}
            />
          )}
        </Box>
      </LocalizationProvider>
    </BookingLayout>
  )
}

export default SelectTime
