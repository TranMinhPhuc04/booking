import { useMemo } from 'react'
import moment, { Moment } from 'moment'
import { get, map } from 'lodash'
import { STATUS } from '../helpers/status'
import { generateTimeSlots } from '../helpers/time'
import { Availability } from '../types/pages/common'

type TimeSlot = {
  time: string
  isDisabled: boolean
}

/**
 * Custom hook that generates a list of available time slots based on business hours
 * and disables the ones that have already passed (if the selected date is today).
 *
 * @param {Availability} businessHours - An object representing the business hours for each day of the week.
 * Example:
 * {
 *   Monday: { status: 'on', hours: '09:00 AM - 05:00 PM' },
 *   Tuesday: { status: 'off', hours: '' },
 *   ...
 * }
 *
 * @param {Moment} selectedDate - The selected date to generate time slots for.
 * @param {number} [incrementMinutes=60] - Time interval between slots in minutes. Default is 60 minutes.
 *
 * @returns {TimeSlot[]} An array of time slot objects, each containing:
 * - time: a formatted time string (e.g., '01:00 PM')
 * - isDisabled: a boolean indicating whether the time slot is disabled (true if in the past)
 *
 * @example
 * const timeSlots = useTimeSlots(businessHours, moment('2025-03-24'), 60)
 * // Returns:
 * // [
 * //   { time: '09:00 AM', isDisabled: true },
 * //   { time: '10:00 AM', isDisabled: false },
 * //   ...
 * // ]
 */

const useTimeSlots = (businessHours: Availability, selectedDate: Moment, incrementMinutes = 60): TimeSlot[] => {
  return useMemo(() => {
    const day = selectedDate.format('dddd')
    const daily = get(businessHours, `${day}`, { status: 'off', hours: '' })

    if (get(daily, 'status') === STATUS.OFF || !get(daily, 'hours')) {
      return []
    }
    const [, endStr] = daily.hours.split(' - ')
    const endTime = moment(`${selectedDate.format('YYYY-MM-DD')} ${endStr}`, 'YYYY-MM-DD hh:mm A')
    const maxEndTime = endTime.clone().subtract(120, 'minutes') // 2 hours before the end time

    const slots = generateTimeSlots(get(daily, 'hours'), incrementMinutes)

    const isToday = selectedDate.isSame(moment(), 'day')

    return map(slots, (time) => {
      const slotDateTime = moment(`${selectedDate.format('YYYY-MM-DD')} ${time}`, 'YYYY-MM-DD hh:mm A')
      const isDisabled = slotDateTime.isAfter(maxEndTime) || (isToday && slotDateTime.isBefore(moment()))

      return { time, isDisabled }
    })
  }, [businessHours, selectedDate, incrementMinutes])
}

export default useTimeSlots
