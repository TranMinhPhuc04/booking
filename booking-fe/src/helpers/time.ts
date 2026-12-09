import moment, { Moment } from 'moment'
import { get, isEmpty, every, flow, split, range } from 'lodash'
import { Availability } from '../types/pages/common'
import { STATUS } from './status'

const isTherapistAvailableToday = (availability: Availability) => {
  const day = moment().format('dddd') // Monday, ...
  return get(availability, `${day}.status`) === 'on'
}

/**
 * Convert a hours string like "9:00 AM - 5:00 PM" -> array of time slots
 * by increment (ex: 1 hour)
 */

const generateTimeSlots = (hoursStr: string, incrementMinutes = 60): string[] => {
  return flow([
    // Split and trim the hours string
    (str: string) => split(str, '-').map((s) => s.trim()),
    // Validate and parse times
    ([startStr, endStr]: string[]) => {
      if (!startStr || !endStr) return null
      const startTime = moment(startStr, ['h:mm A'])
      const endTime = moment(endStr, ['h:mm A']).subtract(120, 'minutes')
      return !startTime.isValid() || !endTime.isValid() ? null : { startTime, endTime }
    },
    // Generate time slots
    (times: { startTime: Moment; endTime: Moment } | null) => {
      if (!times) return []
      const { startTime, endTime } = times
      const duration = endTime.diff(startTime, 'minutes')
      const numberOfSlots = Math.floor(duration / incrementMinutes) + 1

      return range(numberOfSlots).map((index) =>
        startTime
          .clone()
          .add(index * incrementMinutes, 'minutes')
          .format('hh:mm A')
      )
    }
  ])(hoursStr)
}

const isDayFullyBooked = (businessHours: Availability, date: Moment, incrementMinutes = 60): boolean => {
  const dayName = date.format('dddd')
  // Lấy config của ngày trong tuần, mặc định OFF nếu không có
  const daily = get(businessHours, dayName, { status: STATUS.OFF, hours: '' })

  // Nếu nghỉ hoặc không có hours → hết slot
  if (daily.status === STATUS.OFF || !daily.hours) {
    return true
  }

  // Sinh ra mảng slot strings
  const slotTimes = generateTimeSlots(daily.hours, incrementMinutes)

  // Nếu mảng slot rỗng → hết slot
  if (isEmpty(slotTimes)) {
    return true
  }

  // Nếu là hôm nay, check xem tất cả slot đã qua chưa
  if (date.isSame(moment(), 'day')) {
    return every(slotTimes, (time) => {
      const dt = moment(`${date.format('YYYY-MM-DD')} ${time}`, 'YYYY-MM-DD hh:mm A')
      return dt.isBefore(moment())
    })
  }

  // Ngày tương lai, có slot và business hours → ít nhất 1 slot còn chọn được
  return false
}

export { isTherapistAvailableToday, generateTimeSlots, isDayFullyBooked }
