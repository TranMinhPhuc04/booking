import commonSettings from './settings'
import { httpClient, httpClientAdmin } from './http'
import { formatDuration, formatPrice, formatCurrency, formatPhoneNumber } from './format'
import { dayjsWithTz, getUserTimezone, formatTimeWithTz, dayjs } from './dayjs'
import {
  formatTime,
  getBusinessHoursForDate,
  generateTimeSlots,
  hasConflict,
  filterValidBookings,
  calculateTherapistTimeSlots,
  calculateAnyTherapistTimeSlots,
  calculateAnyTherapistTimeSlotsWithIds,
  calculateAnyTherapistAvailability,
  getDayName,
  isToday,
  isPastDate,
  type TimeSlotAvailability
} from './timeSlots'
import { displayConsoleArt } from './console-art'

export {
  commonSettings,
  httpClient,
  httpClientAdmin,
  formatDuration,
  formatPrice,
  formatCurrency,
  formatPhoneNumber,
  dayjsWithTz,
  getUserTimezone,
  formatTimeWithTz,
  dayjs,
  formatTime,
  getBusinessHoursForDate,
  generateTimeSlots,
  hasConflict,
  filterValidBookings,
  calculateTherapistTimeSlots,
  calculateAnyTherapistTimeSlots,
  calculateAnyTherapistTimeSlotsWithIds,
  calculateAnyTherapistAvailability,
  getDayName,
  isToday,
  isPastDate,
  displayConsoleArt,
  type TimeSlotAvailability
}
