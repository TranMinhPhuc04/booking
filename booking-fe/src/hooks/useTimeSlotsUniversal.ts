import { useMemo } from 'react'
import moment, { Moment } from 'moment'
import { get } from 'lodash'
import { STATUS } from '../helpers/status'
import { Availability } from '../types/pages/common'

type HourRange = {
  from: string
  to: string
  status: 'on' | 'off'
}

type TimeSlot = {
  time: string
  date: string
  datetime: Moment
  isDisabled: boolean
}

type Props = {
  businessHoursByWeekday?: Availability
  businessHoursByDate?: Record<string, { hours: HourRange[] }>
  selectedDate: Moment
  incrementMinutes?: number
}

/**
 * Custom hook that generates a list of time slots for a given date,
 * based on either weekly recurring business hours (by weekday)
 * or specific business hours assigned per date.
 *
 * It returns formatted time slots along with metadata such as the
 * actual date-time and whether each slot is disabled (i.e., in the past if selected date is today).
 *
 * The hook prioritizes `businessHoursByDate` over `businessHoursByWeekday` if both are provided.
 *
 * @param {Object} params - The parameters object.
 * @param {Availability} [params.businessHoursByWeekday] - Weekly recurring business hours in the format:
 * {
 *   Monday: { status: 'on', hours: '9:00 AM - 5:00 PM' },
 *   Tuesday: { status: 'off', hours: '' },
 *   ...
 * }
 *
 * @param {Record<string, { hours: HourRange[] }>} [params.businessHoursByDate] - Specific hours by date (YYYY-MM-DD).
 * Example:
 * {
 *   "2025-03-23": {
 *     hours: [
 *       { from: "9:00 AM", to: "11:30 AM", status: "on" },
 *       { from: "2:00 PM", to: "6:00 PM", status: "on" }
 *     ]
 *   }
 * }
 *
 * @param {Moment} params.selectedDate - The selected date to generate time slots for.
 * @param {number} [params.incrementMinutes=60] - The number of minutes between each time slot. Defaults to 60.
 *
 * @returns {TimeSlot[]} An array of time slot objects:
 * - time: Formatted time string (e.g., "09:00 AM")
 * - date: Formatted date string (e.g., "23 Mar 25")
 * - datetime: Moment object representing the full datetime
 * - isDisabled: Boolean indicating if the slot is in the past (when selected date is today)
 *
 * @example
 * const slots = useTimeSlotsUniversal({
 *   businessHoursByWeekday,
 *   selectedDate: moment('2025-03-24'),
 *   incrementMinutes: 30
 * })
 *
 * @example
 * const slots = useTimeSlotsUniversal({
 *   businessHoursByDate,
 *   selectedDate: moment('2025-03-23')
 * })
 */

const useTimeSlotsUniversal = ({
  businessHoursByWeekday,
  businessHoursByDate,
  selectedDate,
  incrementMinutes = 60
}: Props): TimeSlot[] => {
  return useMemo(() => {
    const slots: TimeSlot[] = []
    const dateStr = selectedDate.format('YYYY-MM-DD')
    const dayOfWeek = selectedDate.format('dddd')

    // Use byDate first if available
    if (businessHoursByDate && businessHoursByDate[dateStr]) {
      const ranges = businessHoursByDate[dateStr].hours
      for (const range of ranges) {
        if (range.status !== 'on') continue

        const start = moment(`${dateStr} ${range.from}`, 'YYYY-MM-DD hh:mm A')
        const end = moment(`${dateStr} ${range.to}`, 'YYYY-MM-DD hh:mm A')

        while (start.isSameOrBefore(end)) {
          slots.push({
            time: start.format('hh:mm A'),
            date: start.format('D MMM YY'),
            datetime: start.clone(),
            isDisabled: selectedDate.isSame(moment(), 'day') && start.isBefore(moment())
          })
          start.add(incrementMinutes, 'minutes')
        }
      }
    } else if (businessHoursByWeekday) {
      const daily = get(businessHoursByWeekday, `${dayOfWeek}`, { status: 'off', hours: '' })
      if (daily.status === STATUS.OFF || !daily.hours) return []

      const start = moment(daily.hours.split('-')[0].trim(), 'hh:mm A')
      const end = moment(daily.hours.split('-')[1].trim(), 'hh:mm A')
      const date = selectedDate.format('YYYY-MM-DD')
      const current = moment(`${date} ${start.format('hh:mm A')}`, 'YYYY-MM-DD hh:mm A')

      while (current.isSameOrBefore(moment(`${date} ${end.format('hh:mm A')}`, 'YYYY-MM-DD hh:mm A'))) {
        slots.push({
          time: current.format('hh:mm A'),
          date: current.format('D MMM YY'),
          datetime: current.clone(),
          isDisabled: selectedDate.isSame(moment(), 'day') && current.isBefore(moment())
        })
        current.add(incrementMinutes, 'minutes')
      }
    }

    return slots
  }, [businessHoursByWeekday, businessHoursByDate, selectedDate, incrementMinutes])
}

export default useTimeSlotsUniversal
