import { useState, useEffect } from 'react'
import moment from 'moment'
import { get, isEmpty, map, clamp } from 'lodash'

const useTimeSlots = ({ selectedDate, listAvailableHours, slotInterval = 60 }) => {
  const [timeSlots, setTimeSlots] = useState([])

  useEffect(() => {
    if (!selectedDate || isEmpty(listAvailableHours)) return

    const dateStr = moment(selectedDate).format('YYYY-MM-DD')
    const dayData = get(listAvailableHours, dateStr, null)

    if (!dayData || isEmpty(dayData.hours)) {
      setTimeSlots([])
      return
    }

    const slots = generateTimeSlots(dayData.hours, slotInterval)
    setTimeSlots(slots)
  }, [selectedDate, listAvailableHours, slotInterval])

  return timeSlots
}

const generateTimeSlots = (hoursArray, intervalMinutes) => {
  const result = []

  map(hoursArray, ({ from, to, status }) => {
    if (status !== 'on') return

    const start = moment(from)
    const end = moment(to)

    let current = start.clone()

    while (current.isBefore(end)) {
      const next = current.clone().add(clamp(intervalMinutes, 15, 180), 'minutes')
      if (next.isAfter(end)) break

      result.push({
        from: current.format('HH:mm A'),
        to: next.format('HH:mm A'),
      })

      current = next
    }
  })

  return result
}

export default useTimeSlots
