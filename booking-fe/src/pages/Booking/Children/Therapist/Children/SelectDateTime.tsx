import { FC, JSX, useState, useMemo, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useTimeSlots } from '../../../../../hooks'
import { Button, Divider, Typography, Grid2 as Grid, useTheme, Box, Paper, Stack, IconButton } from '@mui/material'
import { LocalizationProvider, DateCalendar } from '@mui/x-date-pickers'
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment'
import { XCircle } from 'feather-icons-react'
import { get, map } from 'lodash'
import moment, { Moment } from 'moment'
import { ISelectDateTime } from '../../../../../types/Components/SelectDateTime'
import { RootState } from '../../../../../types/store'
import { isDayFullyBooked } from '../../../../../helpers/time'
import ChatIcon from '../../../../../components/Icons/ChatIcon'
import { useConfig } from '../../../../../components/ConfigProvider/ConfigProvider'
import { commonSettings } from '../../../../../utils/settings'

// Component for selecting date and time in a modal/dialog context
const SelectDateTime: FC<ISelectDateTime> = ({ onClose, onDone }): JSX.Element => {
  const theme = useTheme()
  const config = useConfig()
  // Get business hours from Redux store
  const businessHours = useSelector((state: RootState) =>
    get(state, 'LocationReducer.locationSelected.business_hours', {})
  )

  // Component state for selected date and time
  const [selectedDate, setSelectedDate] = useState<Moment>(() => {
    const savedDate = commonSettings.getStorageJson('selectedDate')
    return savedDate ? moment(savedDate) : moment()
  })

  const [selectedTime, setSelectedTime] = useState<string | null>(() => {
    return commonSettings.getStorageJson('selectedTime') || null
  })

  // Save to localStorage when selectedDate changes
  useEffect(() => {
    commonSettings.setStorageJson('selectedDate', selectedDate.format('D MMM YYYY'))
  }, [selectedDate])

  // Save to localStorage when selectedTime changes
  useEffect(() => {
    if (selectedTime) {
      commonSettings.setStorageJson('selectedTime', selectedTime)
    }
  }, [selectedTime])

  // Generate time slots based on business hours and selected date
  const timeSlots = useTimeSlots(businessHours, selectedDate, 60)

  // Calculate disabled dates (fully booked days) for the next 30 days
  const disabledDates: Set<string> = useMemo(() => {
    const disabledDateSet = new Set<string>()
    const startOfToday: Moment = moment().startOf('day')
    const daysToLookAhead = 30

    // Check each day for the next 30 days
    for (let dayOffset = 0; dayOffset <= daysToLookAhead; dayOffset++) {
      const currentDate: Moment = startOfToday.clone().add(dayOffset, 'day')
      const formattedDateKey: string = currentDate.format('YYYY-MM-DD')

      // Check if the day is fully booked
      const fullyBooked: boolean = isDayFullyBooked(businessHours, currentDate, 60)

      if (fullyBooked) {
        disabledDateSet.add(formattedDateKey)
      }
    }
    return disabledDateSet
  }, [businessHours])

  // Effect to handle case when selected date becomes fully booked
  useEffect(() => {
    const currentKey = selectedDate.format('YYYY-MM-DD')
    if (disabledDates.has(currentKey)) {
      // Find next available date
      let nextDateCandidate = selectedDate.clone().add(1, 'day')
      while (disabledDates.has(nextDateCandidate.format('YYYY-MM-DD'))) {
        nextDateCandidate = nextDateCandidate.add(1, 'day')
      }
      setSelectedDate(nextDateCandidate)
      setSelectedTime(null)
    }
  }, [disabledDates, selectedDate])

  return (
    <Box sx={{ width: '100%', maxWidth: 500 }}>
      {/* Modal/Dialog Paper Container */}
      <Paper sx={{ p: 2, borderRadius: '10px', minHeight: '100vh' }}>
        {/* Header with Close and Done buttons */}
        <Stack justifyContent={'space-between'} flexDirection={'row'}>
          <IconButton onClick={onClose}>
            <XCircle size={30} />
          </IconButton>

          <IconButton
            onClick={() => {
              if (selectedTime) {
                onDone(selectedDate, selectedTime)
                onClose()
              }
            }}
          >
            <Typography variant='heading16SemiBold' sx={{ color: theme.palette.primary.dark }}>
              Done
            </Typography>
          </IconButton>
        </Stack>

        <Divider sx={{ my: 2 }} />

        {/* Date Selection Section */}
        <LocalizationProvider dateAdapter={AdapterMoment}>
          <Typography variant='title22SemiBold' sx={{ color: theme.palette.customColors.neutralBlack, ml: 2 }}>
            Select Date
          </Typography>

          {/* Calendar Component */}
          <DateCalendar
            value={selectedDate}
            onChange={(newDate) => {
              setSelectedDate(moment(newDate))
              setSelectedTime(null)
            }}
            disablePast
            // Disable dates that are fully booked
            shouldDisableDate={(day: Moment) => disabledDates.has(day.format('YYYY-MM-DD'))}
            sx={{ mx: 2 }}
          />

          <Divider sx={{ my: 2 }} />

          {/* Time Selection Section */}
          <Typography variant='title22SemiBold' sx={{ color: theme.palette.customColors.neutralBlack, ml: 2 }}>
            Select Time
          </Typography>

          {/* Time Slot Grid */}
          <Grid container spacing={1} justifyContent='center' sx={{ mt: 1 }}>
            {map(timeSlots, ({ time, isDisabled }) => (
              <Grid key={time}>
                <Button
                  variant='outlined'
                  onClick={() => setSelectedTime(time)}
                  disabled={isDisabled}
                  sx={{
                    minWidth: 80,
                    borderRadius: 2,
                    textTransform: 'none',
                    border: selectedTime === time ? `2px solid ${theme.palette.primary.main}` : '1px solid #ccc',
                    color: isDisabled ? '#999' : theme.palette.customColors.neutralBlack,
                    '&:hover': {
                      bgcolor: isDisabled ? 'inherit' : theme.palette.secondary.contrastText,
                      color: isDisabled ? '#999' : theme.palette.customColors.neutralBlack
                    }
                  }}
                >
                  {time}
                </Button>
              </Grid>
            ))}
          </Grid>

          <Divider sx={{ my: 2 }} />
        </LocalizationProvider>
        <Box display={'flex'} justifyContent={'center'} flexDirection={'column'} alignItems={'center'}>
          <Typography fontSize={16} fontWeight={500} lineHeight={'24px'} marginBottom={2}>
            No suitable time?
          </Typography>
          <a
            href={config.fb_page}
            target='_blank'
            rel='noopener noreferrer'
            style={{
              backgroundColor: '#F36F40',
              padding: '16px',
              borderRadius: '100px',
              color: 'white',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: 'max-content'
            }}
          >
            <ChatIcon />
            Chat with us
          </a>
        </Box>
      </Paper>
    </Box>
  )
}

export default SelectDateTime
