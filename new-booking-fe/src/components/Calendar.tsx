import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar'
import { Modal, Box } from '@mui/material'
import Button from '@/components/Button'
import { useAppSelector, useAppDispatch, type RootState } from '@/store'
import { setSelectedDate, updateServiceDate } from '@/store/slice'
import { dayjsWithTz } from '@/utils'
import type { Dayjs } from 'dayjs'
import { useState } from 'react'
import { type CalendarProps } from '@/types'

const Calendar = ({ open, serviceId, onClose, onConfirm }: CalendarProps) => {
  const dispatch = useAppDispatch()
  const { selectedLocation } = useAppSelector((state: RootState) => state.booking)
  const selectedDate = useAppSelector((state: RootState) => state.booking.selectedDate)

  // Local state để chỉ dispatch khi nhấn Xác nhận (chặn ngày hiện tại → mặc định chọn ngày mai)
  const initialDate =
    selectedDate && !dayjsWithTz(selectedDate).isSame(dayjsWithTz(), 'day')
      ? dayjsWithTz(selectedDate)
      : dayjsWithTz().add(1, 'day')
  const [pendingDate, setPendingDate] = useState<Dayjs>(initialDate)

  // Hàm kiểm tra ngày có bị disable không
  const shouldDisableDate = (date: Dayjs) => {
    if (!selectedLocation?.business_hours) return false

    const dayName = date.format('dddd') // Monday, Tuesday, etc.
    const businessDay = selectedLocation.business_hours[dayName as keyof typeof selectedLocation.business_hours]

    // Chặn ngày hôm nay và những ngày có status off
    if (date.isSame(dayjsWithTz(), 'day')) return true
    return businessDay?.status === 'off'
  }

  const handleDateChange = (newDate: Dayjs | null) => {
    if (newDate) setPendingDate(newDate)
  }

  const handleConfirm = () => {
    const dateString = (pendingDate || dayjsWithTz()).format('YYYY-MM-DD')

    if (serviceId) {
      // Nếu có serviceId, update selectedDate cho service cụ thể
      dispatch(updateServiceDate({ serviceId, selectedDate: dateString }))
    } else {
      // Fallback về global selectedDate nếu không có serviceId
      dispatch(setSelectedDate(dateString))
    }

    onConfirm?.()
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby='calendar-modal-title'
      aria-describedby='calendar-modal-description'
    >
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 350,
          bgcolor: 'background.paper',
          borderRadius: 2,
          boxShadow: 24,
          p: 0,
          maxHeight: '90dvh',
          overflow: 'hidden'
        }}
      >
        {/* Calendar Content */}
        <Box sx={{ p: 3 }}>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DateCalendar
              value={pendingDate}
              onChange={handleDateChange}
              disablePast
              shouldDisableDate={shouldDisableDate}
              sx={{
                '& .MuiPickersDay-root': {
                  borderRadius: 2,
                  '&:hover': {
                    backgroundColor: 'primary.light',
                    color: 'white'
                  }
                },
                '& .Mui-selected': {
                  backgroundColor: 'primary.main',
                  '&:hover': {
                    backgroundColor: 'primary.dark'
                  }
                },
                '& .MuiPickersCalendarHeader-root': {
                  paddingLeft: 1,
                  paddingRight: 1,
                  minHeight: 40
                }
              }}
            />
          </LocalizationProvider>
        </Box>

        {/* Footer */}
        <Box sx={{ p: 3, borderTop: 1, borderColor: 'divider', display: 'flex', gap: 2 }}>
          <Button variant='outline' onClick={onClose} className='flex-1'>
            Cancel
          </Button>
          <Button variant='primary' onClick={handleConfirm} className='flex-1'>
            Confirm
          </Button>
        </Box>
      </Box>
    </Modal>
  )
}

export default Calendar
