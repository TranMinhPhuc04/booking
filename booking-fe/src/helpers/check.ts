import _, { find, get } from 'lodash'
import { SelectedServiceItem, Therapist } from '../types/pages/therapist'
import moment from 'moment'

export const isServiceChecked = (therapistId: string, serviceId: string, selectedServices: SelectedServiceItem[]) =>
  !!find(
    selectedServices,
    (item) =>
      get(item, 'therapistId', '') === therapistId &&
      get(item, 'serviceId', '') === serviceId &&
      moment(get(item, 'fromTime')).isSame(moment(), 'day')
  )

const getDisabledDatesOnly = (therapists: Therapist[]) => {
  // Chuyển đổi object therapists thành array
  const therapistArray = Object.values(therapists)
  // Lấy ngày đầu tiên và cuối cùng từ availability của tất cả therapist
  const allDates = _.chain(therapistArray)
    .flatMap((t) => t.availability)
    .map('date')
    .value()
  const startDate = moment(_.min(allDates))
  const endDate = moment(_.max(allDates))

  // Tạo mảng tất cả các ngày từ startDate đến endDate
  const dateRange = []
  // eslint-disable-next-line prefer-const
  let currentDate = startDate.clone()
  while (currentDate <= endDate) {
    const dateStr = currentDate.format('YYYY-MM-DD')

    // Check xem ngày này có therapist nào available không
    const availableTherapists = therapistArray.filter((t) => {
      const avai = _.find(t.availability, { date: dateStr })
      return avai && Array.isArray(avai.hours) && avai.hours.length > 0 && avai.hours.some((h) => h.status === 'on')
    })

    const hasAvailableSlot = availableTherapists.length > 0

    // Nếu không có therapist nào available -> disable ngày đó
    if (!hasAvailableSlot) {
      dateRange.push(dateStr)
    }

    currentDate.add(1, 'days')
  }
  return dateRange
}

export { getDisabledDatesOnly }
