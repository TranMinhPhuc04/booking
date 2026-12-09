import _ from 'lodash'
import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import type { BusinessHours, Therapist, ServiceBooking } from '../types'

// Bật plugin customParseFormat
dayjs.extend(customParseFormat)

// Lấy business hours theo ngày trong tuần
export function getBusinessHoursForDate(businessHours: BusinessHours, selectedDate: string): string {
  const date = dayjs(selectedDate)
  const dayName = date.format('dddd') // "Monday", "Tuesday", etc.

  const dayAvailability = businessHours[dayName as keyof BusinessHours]

  // Check nếu ngày đó có availability và status = 'on'
  if (dayAvailability && dayAvailability.status === 'on') {
    return dayAvailability.hours // "09:00-18:00"
  }

  // Không trả fallback mặc định, để UI hiển thị empty state
  return ''
}

// Generate time slots từ business hours string
export function generateTimeSlots(
  businessHours: string,
  interval: number = 15,
  selectedDate?: string,
  serviceDurationMinutes?: number
): string[] {
  // Nếu businessHours không hợp lệ, trả về mảng rỗng
  if (!businessHours || !businessHours.includes('-')) {
    return []
  }
  // Parse business hours - có thể là "09:00-18:00" hoặc "08:00 AM - 11:00 PM"
  let startTime, endTime

  if (businessHours.includes('AM') || businessHours.includes('PM')) {
    // Format: "08:00 AM - 11:00 PM"
    const parts = businessHours.split(' - ')
    if (parts.length !== 2) {
      return []
    }
    const startParsed = dayjs(parts[0].trim(), 'h:mm A')
    const endParsed = dayjs(parts[1].trim(), 'h:mm A')
    startTime = startParsed.format('HH:mm')
    endTime = endParsed.format('HH:mm')
  } else {
    // Format: "09:00-18:00"
    const parts = businessHours.split('-')
    if (parts.length !== 2) {
      return []
    }
    startTime = parts[0].trim()
    endTime = parts[1].trim()
  }

  const timeSlots: string[] = []
  let currentTime = dayjs(`2000-01-01 ${startTime}`)
  const endMoment = dayjs(`2000-01-01 ${endTime}`)

  while (currentTime.isBefore(endMoment)) {
    if (serviceDurationMinutes && serviceDurationMinutes > 0) {
      const potentialEnd = currentTime.add(serviceDurationMinutes, 'minutes')
      if (potentialEnd.isAfter(endMoment)) {
        break
      }
    }
    timeSlots.push(currentTime.format('HH:mm'))
    currentTime = currentTime.add(interval, 'minutes')
  }

  // Filter past time slots if selectedDate is today
  if (selectedDate) {
    const today = dayjs().format('YYYY-MM-DD')
    const selectedDateFormatted = dayjs(selectedDate).format('YYYY-MM-DD')

    if (selectedDateFormatted === today) {
      const currentHour = dayjs().hour()
      const currentMinute = dayjs().minute()
      const currentTimeInMinutes = currentHour * 60 + currentMinute

      return timeSlots.filter((slot) => {
        const [slotHour, slotMinute] = slot.split(':').map(Number)
        const slotTimeInMinutes = slotHour * 60 + slotMinute
        return slotTimeInMinutes >= currentTimeInMinutes
      })
    }
  }

  return timeSlots
}

// Check conflict giữa time slot và booking
export function hasConflict(
  timeSlot: string,
  duration: number,
  booking: ServiceBooking,
  selectedDate: string
): boolean {
  // Parse time slot với selected date
  const timeSlotStart = dayjs(`${selectedDate} ${timeSlot}`)
  const timeSlotEnd = timeSlotStart.add(duration, 'minutes')

  // Parse booking với date từ booking (để đảm bảo consistency)
  const bookingStart = dayjs(booking.from_time)
  const bookingEnd = dayjs(booking.to_time)

  const isConflict = timeSlotStart.isBefore(bookingEnd) && timeSlotEnd.isAfter(bookingStart)

  return isConflict
}

// Filter valid bookings (bỏ Rejected, Expired)
export function filterValidBookings(bookings: ServiceBooking[]): ServiceBooking[] {
  return _.filter(bookings, (booking) => !_.includes(['Rejected', 'Expired'], booking.status_request))
}

// Tính available time slots cho 1 therapist
export function calculateTherapistTimeSlots(
  therapist: Therapist,
  businessHours: BusinessHours,
  selectedDate: string,
  serviceDuration: number,
  listServiceBooking: ServiceBooking[] = [],
  serviceId?: string
): string[] {
  // Check availability
  if (_.isEmpty(therapist.availabilities[0].hours)) {
    return []
  }

  // Lấy business hours cho ngày cụ thể
  const dayBusinessHours = getBusinessHoursForDate(businessHours, selectedDate)

  // Filter valid bookings từ therapist service_bookings
  const validTherapistBookings = filterValidBookings(therapist.service_bookings)

  // Filter bookings từ listServiceBooking có cùng therapist_id
  // BỎ QUA toàn bộ booking CÙNG SERVICE trong cùng ngày (không check conflict cùng service)
  const userSelectedBookings = listServiceBooking.filter(
    (booking) =>
      booking.therapist_id === therapist.id &&
      !(booking.service_id === serviceId && dayjs(booking.from_time).isSame(selectedDate, 'day'))
  )

  // Combine tất cả bookings cần check conflict
  const allBookingsToCheck = [...validTherapistBookings, ...userSelectedBookings]

  // Generate time slots với filter thời gian hiện tại nếu cần
  const timeSlots = generateTimeSlots(dayBusinessHours, 15, selectedDate, serviceDuration)

  // Filter không conflict với tất cả bookings
  const availableSlots = _.filter(
    timeSlots,
    (timeSlot) =>
      !_.some(allBookingsToCheck, (booking) => hasConflict(timeSlot, serviceDuration, booking, selectedDate))
  )

  return availableSlots
}

// Type cho time slot với therapist IDs
export type TimeSlotWithTherapists = {
  time: string
  therapistIds: string[]
}

// Type cho availability của time slot
export type TimeSlotAvailability = {
  time: string
  availableTherapists: string[]
  totalTherapists: number
  isLimited: boolean
}

// Tính time slots cho Any Therapist
export function calculateAnyTherapistTimeSlots(
  therapists: Therapist[],
  businessHours: BusinessHours,
  selectedDate: string,
  serviceDuration: number,
  listServiceBooking: ServiceBooking[] = [],
  serviceId?: string
): string[] {
  // Tính time slots cho từng therapist
  const allTimeSlots = _.flatMap(therapists, (therapist) =>
    calculateTherapistTimeSlots(therapist, businessHours, selectedDate, serviceDuration, listServiceBooking, serviceId)
  )

  // Loại bỏ trùng lặp và sort
  const uniqueTimeSlots = _.chain(allTimeSlots).uniq().sortBy().value()

  return uniqueTimeSlots
}

// Tính time slots cho Any Therapist với therapist IDs
export function calculateAnyTherapistTimeSlotsWithIds(
  therapists: Therapist[],
  businessHours: BusinessHours,
  selectedDate: string,
  serviceDuration: number,
  listServiceBooking: ServiceBooking[] = [],
  serviceId?: string
): TimeSlotWithTherapists[] {
  // Tạo map để track therapist IDs cho mỗi time slot
  const timeSlotMap = new Map<string, string[]>()

  // Tính time slots cho từng therapist và map với therapist ID
  therapists.forEach((therapist) => {
    const therapistTimeSlots = calculateTherapistTimeSlots(
      therapist,
      businessHours,
      selectedDate,
      serviceDuration,
      listServiceBooking,
      serviceId
    )
    therapistTimeSlots.forEach((timeSlot) => {
      if (!timeSlotMap.has(timeSlot)) {
        timeSlotMap.set(timeSlot, [])
      }
      timeSlotMap.get(timeSlot)!.push(therapist.id)
    })
  })

  // Convert map to array và sort theo time
  const result: TimeSlotWithTherapists[] = Array.from(timeSlotMap.entries())
    .map(([time, therapistIds]) => ({
      time,
      therapistIds
    }))
    .sort((a, b) => a.time.localeCompare(b.time))

  return result
}

// Tính availability cho Any Therapist (check conflict xong merge)
export function calculateAnyTherapistAvailability(
  therapists: Therapist[],
  businessHours: BusinessHours,
  selectedDate: string,
  serviceDuration: number,
  listServiceBooking: ServiceBooking[] = [],
  serviceId?: string
): TimeSlotAvailability[] {
  // Tạo map để track therapist IDs cho mỗi time slot
  const timeSlotMap = new Map<string, string[]>()

  // Tính time slots cho từng therapist (đã check conflict)
  therapists.forEach((therapist) => {
    const therapistTimeSlots = calculateTherapistTimeSlots(
      therapist,
      businessHours,
      selectedDate,
      serviceDuration,
      listServiceBooking,
      serviceId
    )
    therapistTimeSlots.forEach((timeSlot) => {
      if (!timeSlotMap.has(timeSlot)) {
        timeSlotMap.set(timeSlot, [])
      }
      timeSlotMap.get(timeSlot)!.push(therapist.id)
    })
  })

  // Convert to TimeSlotAvailability và sort theo time
  const result: TimeSlotAvailability[] = Array.from(timeSlotMap.entries())
    .map(([time, therapistIds]) => ({
      time,
      availableTherapists: therapistIds,
      totalTherapists: therapists.length,
      isLimited: therapistIds.length < therapists.length
    }))
    .sort((a, b) => a.time.localeCompare(b.time))

  return result
}

// Helper function để format time
export function formatTime(time: string): string {
  return dayjs(`2000-01-01 ${time}`).format('h:mm A')
}

// Helper function để get day name
export function getDayName(date: string): string {
  return dayjs(date).format('dddd')
}

// Helper function để check if date is today
export function isToday(date: string): boolean {
  return dayjs(date).isSame(dayjs(), 'day')
}

// Helper function để check if date is in the past
export function isPastDate(date: string): boolean {
  return dayjs(date).isBefore(dayjs(), 'day')
}
