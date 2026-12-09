import { useState, useEffect } from 'react'
import moment, { Moment } from 'moment'
import { commonSettings } from '../utils/settings'

const useSelectedDate = () => {
  const [selectedDate, setSelectedDate] = useState<Moment>(() => {
    const saved = commonSettings.getStorageJson('selectedDate')
    return saved ? moment(saved) : moment()
  })

  useEffect(() => {
    commonSettings.setStorageJson('selectedDate', selectedDate.format('YYYY-MM-DD'))
  }, [selectedDate])

  return {
    selectedDate,
    setSelectedDate
  }
}

export default useSelectedDate
