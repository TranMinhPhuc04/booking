import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit'
import { dayjs, dayjsWithTz } from '@/utils'
import type { Location, ServiceBooking, BookingState, Booking } from '@/types'
import { locationServices } from '@/services'

// Async thunk để fetch locations
export const fetchLocations = createAsyncThunk('booking/fetchLocations', async () => {
  const locations = await locationServices.getAllLocations()
  return locations
})

const initialState: BookingState = {
  selectedDate: dayjsWithTz().format('YYYY-MM-DD'),
  availableSlots: [],
  selectedSlot: null,
  listServiceBooking: [],
  booking: null,
  locations: [],
  selectedLocation: null,
  isLoadingLocations: false
}

const bookingSlice = createSlice({
  name: 'booking',
  initialState,
  reducers: {
    setSelectedDate: (state, action: PayloadAction<string>) => {
      state.selectedDate = action.payload
      // Reset selected slot khi chọn ngày mới
      state.selectedSlot = null
    },

    setSelectedLocation: (state, action: PayloadAction<Location | null>) => {
      state.selectedLocation = action.payload
    },

    removeServiceBooking: (
      state,
      action: PayloadAction<{
        serviceId: string
        fromTime: string
        toTime: string
      }>
    ) => {
      const { serviceId, fromTime, toTime } = action.payload
      state.listServiceBooking = state.listServiceBooking.filter(
        (booking) => !(booking.service_id === serviceId && booking.from_time === fromTime && booking.to_time === toTime)
      )
    },

    clearAllBookingData: (state) => {
      // Reset toàn bộ booking data về initial state
      state.selectedDate = dayjsWithTz().format('YYYY-MM-DD')
      state.availableSlots = []
      state.selectedSlot = null
      state.listServiceBooking = []
      state.booking = null
      state.locations = []
      state.selectedLocation = null
      state.isLoadingLocations = false
    },

    toggleTimeSlot: (
      state,
      action: PayloadAction<{
        serviceId: string
        selectedDate: string // Thêm selectedDate parameter
        therapistId: string | 'any'
        availableTherapists: string[]
        price: number
        timeSlot: string
        duration: number
        isAny: boolean
        serviceName: string
        therapistName: string
        deposit_amount?: number
      }>
    ) => {
      const {
        serviceId,
        selectedDate, // Dùng selectedDate từ parameter thay vì state
        therapistId,
        availableTherapists,
        price,
        timeSlot,
        duration,
        isAny,
        serviceName,
        therapistName
      } = action.payload

      // Format time slots thành datetime format - dùng selectedDate từ parameter

      // Parse từ display format "5:30 PM" về 24h format
      const time24h = dayjs(timeSlot, 'h:mm A').format('HH:mm')
      const fromDateTime = dayjsWithTz(`${selectedDate} ${time24h}:00`)
      const toDateTime = fromDateTime.add(duration, 'minutes')

      const from_time = fromDateTime.format('YYYY-MM-DD HH:mm:ss')
      const to_time = toDateTime.format('YYYY-MM-DD HH:mm:ss')

      // Tìm ServiceBooking đã tồn tại với time slot này
      // Phân biệt theo therapist_id hoặc isAny để cho phép nhiều booking cùng time slot
      let existingIndex = -1

      if (isAny) {
        // Tìm booking "Any" (isAny = true)
        existingIndex = state.listServiceBooking.findIndex(
          (booking) =>
            booking.service_id === serviceId &&
            booking.from_time === from_time &&
            booking.to_time === to_time &&
            booking.isAny === true
        )
      } else {
        // Tìm booking của therapist cụ thể
        existingIndex = state.listServiceBooking.findIndex(
          (booking) =>
            booking.service_id === serviceId &&
            booking.from_time === from_time &&
            booking.to_time === to_time &&
            booking.therapist_id === therapistId &&
            booking.isAny === false
        )
      }

      if (existingIndex > -1) {
        // Nếu đã chọn time slot này rồi thì xóa (deselect)
        state.listServiceBooking.splice(existingIndex, 1)
      } else {
        // Nếu chưa chọn thì:
        // 1. Xóa tất cả booking khác của cùng service + therapist
        let finalTherapistId = therapistId

        // Nếu therapist là 'any' thì random từ danh sách available therapists
        if (therapistId === 'any' && availableTherapists.length > 0) {
          const randomIndex = Math.floor(Math.random() * availableTherapists.length)
          finalTherapistId = availableTherapists[randomIndex]
        }

        // Xóa tất cả booking của cùng service, therapist và ngày
        if (isAny) {
          // Xóa tất cả booking "Any" của cùng service và ngày
          state.listServiceBooking = state.listServiceBooking.filter(
            (booking) =>
              !(
                booking.service_id === serviceId &&
                booking.from_time.startsWith(selectedDate) &&
                booking.isAny === true
              )
          )

          // Đảm bảo therapist được random không có 2 time slots trong cùng service/ngày:
          // Xóa mọi booking của therapist đó trong cùng service/ngày (kể cả isAny=false)
          state.listServiceBooking = state.listServiceBooking.filter(
            (booking) =>
              !(
                booking.service_id === serviceId &&
                booking.therapist_id === finalTherapistId &&
                booking.from_time.startsWith(selectedDate)
              )
          )
        } else {
          // Xóa tất cả booking của therapist cụ thể cùng service và ngày (bất kể time slot nào)
          state.listServiceBooking = state.listServiceBooking.filter(
            (booking) =>
              !(
                booking.service_id === serviceId &&
                booking.therapist_id === finalTherapistId &&
                booking.from_time.startsWith(selectedDate) &&
                booking.isAny === false
              )
          )

          // Xóa booking "Any" của cùng service khi chuyển sang therapist cụ thể
          state.listServiceBooking = state.listServiceBooking.filter(
            (booking) =>
              !(
                booking.service_id === serviceId &&
                booking.from_time.startsWith(selectedDate) &&
                booking.isAny === true
              )
          )
        }

        // 2. Thêm booking mới
        const newBooking: ServiceBooking = {
          therapist_id: finalTherapistId,
          service_id: serviceId,
          price,
          from_time,
          to_time,
          status_request: isAny ? 'AnyTherapist' : 'Pending',
          isAny,
          therapist_name: therapistName,
          service_name: serviceName
        }

        state.listServiceBooking.push(newBooking)
      }
    },
    updateBooking: (state, action: PayloadAction<Partial<Booking> | null>) => {
      if (action.payload === null) {
        // Clear booking state
        state.booking = null
        return
      }

      if (!state.booking) {
        state.booking = {
          first_name: '',
          last_name: '',
          email: '',
          phone: '',
          appointment_time: '',
          amount: 0,
          payment_method: '',
          payment_status: '',
          booking_note: '',
          location_id: '',
          agree_terms: false
        }
      }

      // Update từng field từ payload
      Object.assign(state.booking, action.payload)
    },

    updateListServiceBooking: (state, action: PayloadAction<ServiceBooking[]>) => {
      state.listServiceBooking = action.payload
    }
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchLocations.pending, (state) => {
        state.isLoadingLocations = true
      })
      .addCase(fetchLocations.fulfilled, (state, action) => {
        state.isLoadingLocations = false
        state.locations = action.payload
      })
      .addCase(fetchLocations.rejected, (state) => {
        state.isLoadingLocations = false
        state.locations = []
      })
  }
})

export const {
  setSelectedDate,
  toggleTimeSlot,
  updateBooking,
  setSelectedLocation,
  removeServiceBooking,
  clearAllBookingData,
  updateListServiceBooking
} = bookingSlice.actions

export default bookingSlice.reducer
