/* eslint-disable @typescript-eslint/no-explicit-any */
import { FC, JSX, useState, useEffect } from 'react'
// import { useNavigate } from 'react-router'
import { useDispatch, useSelector } from 'react-redux'
import {
  Avatar,
  Box,
  Card,
  CardContent,
  Checkbox,
  // Drawer,
  Stack,
  Typography,
  useTheme,
  CircularProgress
} from '@mui/material'
import { ChevronDown, ChevronUp } from 'feather-icons-react'
// import { SelectDateTime } from './Children'
import { compact, filter, find, flatten, get, isArray, isEmpty, map, some, uniqBy } from 'lodash'
import { AppDispatch, RootState } from '../../../../types/store'
import { IServicesTherapist, Therapist } from '../../../../types/pages/therapist'
import { therapistServices } from '../../../../services'
import { commonSettings } from '../../../../utils/settings'
import { formatDuration, formatPrice } from '../../../../helpers/format'
import moment from 'moment-timezone'
// import { isServiceChecked } from '../../../../helpers/check'
import { setSelectedServices, toggleServiceItem } from '../../../../store/reducers/therapist.reducer'

import { ANY_PROFESSIONAL } from '../../../../helpers/status'
import { AvailabilityTherapist } from '../../../../types/pages/common'

// Add ServiceBooking interface
interface ServiceBooking {
  id: string
  from_time: string
  to_time: string
  service_id: string
  service_name: string
  status_request: string
}

interface ServiceTimeSlots {
  service_id: string
  service_name: string
  time_slots: string[] // Format "HH:mm"
}

interface TherapistPageProps {
  serviceGroupId: string
  therapistData?: any[] // Will be passed from Services
}

interface TimeSlot {
  time: string
  moment: moment.Moment
  isDisabled: boolean
  conflictInfo?: {
    reason: 'BOOKING' | 'SERVICE_CONFLICT'
    conflictWith: ServiceBooking
  }
}

const checkTimeSlotConflict = (
  slotMoment: moment.Moment,
  slotEnd: moment.Moment,
  bookingStart: moment.Moment,
  bookingEnd: moment.Moment,
  chooseDay: string
) => {
  // Chỉ check conflict nếu cùng ngày
  if (moment(bookingStart).format('YYYY-MM-DD') !== chooseDay) return false

  // Case 1: Slot bắt đầu trong khoảng booking
  const slotStartInBooking = slotMoment.isAfter(bookingStart) && slotMoment.isBefore(bookingEnd)

  // Case 2: Slot kết thúc trong khoảng booking
  const slotEndInBooking = slotEnd.isAfter(bookingStart) && slotEnd.isBefore(bookingEnd)

  // Case 3: Slot bao trọn booking
  const slotContainsBooking = slotMoment.isSameOrBefore(bookingStart) && slotEnd.isSameOrAfter(bookingEnd)

  // Case 4: Slot nằm trong booking
  const slotWithinBooking = slotMoment.isSameOrAfter(bookingStart) && slotEnd.isSameOrBefore(bookingEnd)

  // Case 5: Slot trùng hoàn toàn với booking (thêm case này)
  const exactMatch = slotMoment.isSame(bookingStart, 'minute') && slotEnd.isSame(bookingEnd, 'minute')

  // Slot bị conflict nếu thỏa mãn bất kỳ case nào
  return slotStartInBooking || slotEndInBooking || slotContainsBooking || slotWithinBooking || exactMatch
}

// Function để tìm các khoảng thời gian rãnh
const findAvailableTimeRanges = (
  therapists: Therapist[],
  workStart: moment.Moment,
  workEnd: moment.Moment,
  chooseDay: string
) => {
  // Logic mới: Tìm khoảng thời gian mà ít nhất một therapist có sẵn
  // Thay vì tìm khoảng thời gian mà tất cả therapists đều rảnh

  // Tạo timeline từ workStart đến workEnd với interval 15 phút
  const timeline: moment.Moment[] = []
  let currentTime = workStart.clone()

  while (currentTime.isBefore(workEnd)) {
    timeline.push(currentTime.clone())
    currentTime = currentTime.add(15, 'minutes')
  }

  // Với mỗi thời điểm, kiểm tra xem có ít nhất một therapist rảnh không
  const availableTimePoints: moment.Moment[] = []

  timeline.forEach((timePoint, index) => {
    // Kiểm tra xem có ít nhất một therapist rảnh tại thời điểm này không
    const hasAvailableTherapist = therapists.some((therapist) => {
      try {
        const serviceBookings = JSON.parse(therapist.service_bookings || '[]')
        const bookingsForDay = serviceBookings.filter(
          (booking: ServiceBooking) => moment(booking.from_time).format('YYYY-MM-DD') === chooseDay
        )

        // Kiểm tra xem therapist có bận tại thời điểm này không
        const isBusy = bookingsForDay.some((booking: ServiceBooking) => {
          const bookingStart = moment(booking.from_time)
          const bookingEnd = moment(booking.to_time)
          return timePoint.isBetween(bookingStart, bookingEnd, null, '[]') // inclusive
        })

        return !isBusy // Therapist rảnh nếu không bận
      } catch (error) {
        console.warn('Failed to parse service_bookings for therapist:', therapist.id, error)
        return true // Nếu lỗi parse, coi như therapist rảnh
      }
    })

    if (hasAvailableTherapist) {
      availableTimePoints.push(timePoint)
    }

    // Debug log cho một số điểm đầu tiên
    if (index < 5) {
      console.log(`    - Time ${timePoint.format('HH:mm')}: ${hasAvailableTherapist ? 'Available' : 'Not available'}`)
    }
  })

  // Chuyển đổi các time points thành ranges
  const availableRanges: Array<{ start: moment.Moment; end: moment.Moment }> = []

  if (availableTimePoints.length === 0) {
    return availableRanges
  }

  let rangeStart = availableTimePoints[0]
  let rangeEnd = rangeStart.clone()

  for (let i = 1; i < availableTimePoints.length; i++) {
    const currentPoint = availableTimePoints[i]
    const expectedNextPoint = rangeEnd.clone().add(15, 'minutes')

    if (currentPoint.isSame(expectedNextPoint)) {
      // Liên tục, mở rộng range
      rangeEnd = currentPoint
    } else {
      // Không liên tục, lưu range hiện tại và bắt đầu range mới
      availableRanges.push({
        start: rangeStart,
        end: rangeEnd.clone().add(15, 'minutes') // Thêm 15 phút để bao gồm slot cuối
      })
      rangeStart = currentPoint
      rangeEnd = currentPoint
    }
  }

  // Thêm range cuối cùng
  availableRanges.push({
    start: rangeStart,
    end: rangeEnd.clone().add(15, 'minutes')
  })

  return availableRanges
}

const TherapistPage: FC<TherapistPageProps> = ({ serviceGroupId, therapistData }): JSX.Element => {
  //theme from mui
  const theme = useTheme()

  //navigate
  // const navigate = useNavigate()

  const dispatch = useDispatch<AppDispatch>()

  //timezone
  const userTz = moment.tz.guess()

  //get data from local storage
  const locationSelected = commonSettings.getStorageJson('locationSelected') || {}

  // Khởi tạo selectedDate khi component mount
  useEffect(() => {
    const savedDate = commonSettings.getStorageJson<string>('selectedDate')
    if (!savedDate) {
      const today = moment().format('YYYY-MM-DD')
      commonSettings.setStorageJson('selectedDate', today)
    }
  }, [])

  // Lấy selectedDate từ localStorage hoặc dùng ngày hiện tại
  const selectedDate = moment(commonSettings.getStorageJson<string>('selectedDate') || moment().format('YYYY-MM-DD'))

  //state from redux store
  const selectedServices = useSelector((state: RootState) => get(state, 'TherapistReducer.selectedServices', []))

  const therapistTimeSlots = useSelector((state: RootState) =>
    get(state, 'TherapistReducer.therapistTimeSlots', {})
  ) as Record<
    string,
    Record<string, Record<string, { timeSlots: { time: string; isAvailable: boolean }[]; service: any }>>
  >
  // const businessHours = useSelector((state: RootState) => get(state, 'TherapistReducer.businessHours', {}))

  //state component
  const [listTherapist, setListTherapist] = useState<Therapist[]>([])
  const [anyProfessionalServices, setAnyProfessionalServices] = useState<IServicesTherapist[]>([])
  const [anyProfessionalTimeSlots, setAnyProfessionalTimeSlots] = useState<ServiceTimeSlots[]>([])
  //eslint-disable-next-line @typescript-eslint/no-unused-vars
  // const [anyProfessionalSelected, setAnyProfessionalSelected] = useState<{
  //   serviceId: string
  //   fromTime: string
  // } | null>(null)
  const [expanded, setExpanded] = useState<string | null>('any')
  // const [openCalendar, setOpenCalendar] = useState(false)
  // const [currentTherapistId, setCurrentTherapistId] = useState<string | null>(null)
  // const [currentServiceId, setCurrentServiceId] = useState<string | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [anyProfessionalTherapist, setAnyProfessionalTherapist] = useState<Therapist | null>(null)
  // State để quản lý expand/collapse time slots cho Any Professional
  const [expandedTimeSlots, setExpandedTimeSlots] = useState<Record<string, boolean>>({})

  // Tổng số services đã chọn

  // Helper function để toggle expand time slots
  const toggleExpandTimeSlots = (serviceId: string) => {
    setExpandedTimeSlots((prev) => ({
      ...prev,
      [serviceId]: !prev[serviceId]
    }))
  }

  // Helper function để check xem time slots có expanded không
  const isTimeSlotsExpanded = (serviceId: string) => {
    return expandedTimeSlots[serviceId] || false
  }

  useEffect(() => {
    // Sync Redux store với localStorage khi component mount
    const localStorageServices = commonSettings.getStorageJson('therapistSelected') || []
    if (Array.isArray(localStorageServices)) {
      // Luôn sync để đảm bảo data consistency
      const stringifyLocal = JSON.stringify(localStorageServices)
      const stringifyStore = JSON.stringify(selectedServices)
      if (stringifyLocal !== stringifyStore) {
        dispatch(setSelectedServices(localStorageServices))
      }
    }

    // Use therapistData from props if available, otherwise call API
    if (therapistData && therapistData.length > 0) {
      const chooseDay = moment(selectedDate).format('YYYY-MM-DD')
      const filterListTherapist = filter(therapistData, (therapist) => {
        // Check 1: Có availability cho ngày đó
        const availability = get(therapist, 'availability', [])
        const hasAvailabilityForDay = some(availability, (item) => {
          const hours = get(item, 'hours', [])
          const isCancel = get(hours[0], 'status', '') === 'cancel'
          return get(item, 'date', '') === chooseDay && isArray(hours) && !isEmpty(hours) && !isCancel
        })

        // Check 2: Có services thuộc serviceGroupId
        const services = get(therapist, 'services', [])
        const hasServicesInGroup = some(services, (service) => service.service_group_id === serviceGroupId)

        return moment(chooseDay).isValid() && hasAvailabilityForDay && hasServicesInGroup
      })

      const finalTherapists = filterTherapistsByHours(filterListTherapist)
      setListTherapist(finalTherapists)

      // Bổ sung logic set Any Professional khi dùng therapistData từ props
      const serviceTimeSlotsMap = new Map<string, ServiceTimeSlots>()
      const currentDay = moment(chooseDay).format('dddd')
      const hours = get(locationSelected, 'business_hours', {}) as Record<string, any>
      const currentDayHours = hours[currentDay] || { hours: '09:00 AM - 06:00 PM' }
      const [fromTime, toTime] = currentDayHours.hours.split(' - ').map((time: string) => time.trim())
      const from = moment.tz(`${fromTime} ${chooseDay}`, 'h:mm A YYYY-MM-DD', userTz)
      const to = moment.tz(`${toTime} ${chooseDay}`, 'h:mm A YYYY-MM-DD', userTz)

      const allServices = uniqBy(
        flatten(map(finalTherapists, 'services')).filter((service) => service.service_group_id === serviceGroupId),
        'id'
      )

      allServices.forEach((service) => {
        const duration = parseInt(get(service, 'duration', '0'), 10)
        const slotSet = new Set<string>()
        // Xác định thời gian bắt đầu
        const isToday = moment(chooseDay).isSame(moment(), 'day')
        let startTime = from.clone()
        if (isToday) {
          const now = moment()
          if (now.isAfter(from)) {
            startTime = now
            if (startTime.minutes() % 15 !== 0) {
              startTime = startTime.add(15 - (startTime.minutes() % 15), 'minutes')
            }
          }
        }
        // Tìm các khoảng thời gian rãnh cho tất cả therapists có service này
        const therapistsWithService = finalTherapists.filter((therapist) =>
          therapist.services.some((s) => s.id === service.id)
        )
        if (therapistsWithService.length > 0) {
          const availableTimeRanges = findAvailableTimeRanges(therapistsWithService, startTime, to, chooseDay)
          availableTimeRanges.forEach((range) => {
            let currentSlotTime = range.start.clone()
            while (currentSlotTime.clone().add(duration, 'minutes').isSameOrBefore(range.end)) {
              slotSet.add(currentSlotTime.format('HH:mm'))
              currentSlotTime = currentSlotTime.add(15, 'minutes')
            }
          })
        }
        serviceTimeSlotsMap.set(service.id, {
          service_id: service.id,
          service_name: service.name,
          time_slots: Array.from(slotSet).sort()
        })
      })

      setAnyProfessionalTimeSlots(Array.from(serviceTimeSlotsMap.values()))
      setAnyProfessionalServices(allServices)
    } else {
      getAllTherapist()
    }

    // Đọc service group ID từ storage và tự động expand
    const expandedServiceGroupId = commonSettings.getStorageJson('expandedServiceGroupId')
    if (expandedServiceGroupId && typeof expandedServiceGroupId === 'string' && expandedServiceGroupId.length > 0) {
      setExpanded(expandedServiceGroupId)
      // Xóa ID sau khi đã expand để tránh expand lại khi refresh
      commonSettings.clearStorageItem('expandedServiceGroupId')
    }
    if (!isEmpty(listTherapist) && !anyProfessionalTherapist) {
      const random = listTherapist[Math.floor(Math.random() * listTherapist.length)]
      setAnyProfessionalTherapist(random)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceGroupId, selectedDate, therapistData])

  // const getAnyProfessionalTherapist = (): Therapist | null => {
  //   return anyProfessionalTherapist
  // }

  // const isTherapistValid = (obj: any): obj is Therapist => {
  //   return (
  //     obj &&
  //     typeof obj === 'object' &&
  //     typeof obj.id === 'string' &&
  //     typeof obj.name === 'string' &&
  //     Array.isArray(obj.availability)
  //   )
  // }

  // const handleCloseCanlendar = () => {
  //   setOpenCalendar(false)
  //   setCurrentTherapistId(null)
  //   setCurrentServiceId(null)
  // }

  const getAllTherapist = async () => {
    try {
      setLoading(true)
      const response = await therapistServices.getAllTherapist({
        location_id: get(locationSelected, 'id', ''),
        service_group_id: serviceGroupId
      })

      if (isEmpty(response)) {
        setListTherapist([])
        setAnyProfessionalServices([])
        setAnyProfessionalTimeSlots([])
        return
      }

      const chooseDay = moment(selectedDate).format('YYYY-MM-DD')
      const filterListTherapist = filter(response, (therapist) => {
        // Check 1: Có availability cho ngày đó
        const availability = get(therapist, 'availability', [])
        const hasAvailabilityForDay = some(availability, (item) => {
          const hours = get(item, 'hours', [])
          const isCancel = get(hours[0], 'status', '') === 'cancel'
          return get(item, 'date', '') === chooseDay && isArray(hours) && !isEmpty(hours) && !isCancel
        })

        // Check 2: Có services thuộc serviceGroupId
        const services = get(therapist, 'services', [])
        const hasServicesInGroup = some(services, (service) => service.service_group_id === serviceGroupId)

        return moment(chooseDay).isValid() && hasAvailabilityForDay && hasServicesInGroup
      })

      const finalTherapists = filterTherapistsByHours(filterListTherapist)
      setListTherapist(finalTherapists)

      // Sửa lại logic Any Professional
      const serviceTimeSlotsMap = new Map<string, ServiceTimeSlots>()
      const currentDay = moment(chooseDay).format('dddd')
      const hours = get(locationSelected, 'business_hours', {}) as Record<string, any>
      const currentDayHours = hours[currentDay] || { hours: '09:00 AM - 06:00 PM' }
      const [fromTime, toTime] = currentDayHours.hours.split(' - ').map((time: string) => time.trim())
      const from = moment.tz(`${fromTime} ${chooseDay}`, 'h:mm A YYYY-MM-DD', userTz)
      const to = moment.tz(`${toTime} ${chooseDay}`, 'h:mm A YYYY-MM-DD', userTz)

      // Lấy tất cả services unique từ các therapists, chỉ lấy services thuộc service group được chọn
      const allServices = uniqBy(
        flatten(map(finalTherapists, 'services')).filter((service) => service.service_group_id === serviceGroupId),
        'id'
      )

      // Tính toán time slots cho mỗi service
      allServices.forEach((service) => {
        const duration = parseInt(get(service, 'duration', '0'), 10)
        const slotSet = new Set<string>()

        // Xác định thời gian bắt đầu
        const isToday = moment(chooseDay).isSame(moment(), 'day')
        let startTime = from.clone()

        if (isToday) {
          const now = moment()
          if (now.isAfter(from)) {
            startTime = now
            // Round up to next 15 mins
            if (startTime.minutes() % 15 !== 0) {
              startTime = startTime.add(15 - (startTime.minutes() % 15), 'minutes')
            }
          }
        }

        // Tìm các khoảng thời gian rãnh cho tất cả therapists có service này
        const therapistsWithService = finalTherapists.filter((therapist) =>
          therapist.services.some((s) => s.id === service.id)
        )

        if (therapistsWithService.length > 0) {
          // Tìm khoảng thời gian rãnh chung
          const availableTimeRanges = findAvailableTimeRanges(therapistsWithService, startTime, to, chooseDay)

          // Tạo time slots từ các khoảng rãnh
          availableTimeRanges.forEach((range) => {
            let currentSlotTime = range.start.clone()

            while (currentSlotTime.clone().add(duration, 'minutes').isSameOrBefore(range.end)) {
              slotSet.add(currentSlotTime.format('HH:mm'))
              currentSlotTime = currentSlotTime.add(15, 'minutes')
            }
          })
        }

        // Lưu time slots của service vào map
        serviceTimeSlotsMap.set(service.id, {
          service_id: service.id,
          service_name: service.name,
          time_slots: Array.from(slotSet).sort()
        })
      })

      setAnyProfessionalTimeSlots(Array.from(serviceTimeSlotsMap.values()))
      setAnyProfessionalServices(allServices)
    } catch (error) {
      console.error(error)
      setListTherapist([])
      setAnyProfessionalServices([])
      setAnyProfessionalTimeSlots([])
    } finally {
      setLoading(false)
    }
  }

  const filterTherapistsByHours = (therapists: Therapist[]): Therapist[] =>
    compact(
      map(therapists, (therapist) => {
        const rawAvailability = get(therapist, 'availability', []) as unknown as AvailabilityTherapist[]
        const filteredAvailability = filter(rawAvailability, (item) => {
          const hours = get(item, 'hours', [])
          return isArray(hours) && !isEmpty(hours)
        })

        if (isEmpty(filteredAvailability)) return null

        return {
          ...therapist,
          availability: filteredAvailability
        } as Therapist
      })
    )

  // const handlePreviousPage = () => navigate('/details')

  // const handleSelectTime = (therapistId: string, serviceId: string, timeStr: string) => {
  //   // "09:00 AM 25 Mar 2025" => parse
  //   const m = moment(`${timeStr} 2025`, 'hh:mm A D MMM YYYY')
  //   const fromTime = m.format('YYYY-MM-DD HH:mm:ss')
  //   commonSettings.setStorageJson('selectedTime', m.format('hh:mm A'))
  //   dispatch(setServiceTime({ therapistId, serviceId, fromTime }))
  // }

  /**
   * Handle selecting service in Any Professional section
   * Logic:
   * - REPLACE nếu cùng service + cùng ngày (bất kể time slot nào)
   * - ADD NEW nếu khác service hoặc khác ngày
   * - Random select available therapist cho time slot được chọn
   */
  const handleSelectServiceAny = (service: IServicesTherapist, label: string) => {
    const timeSlot = moment(label, 'hh:mm A D MMM YYYY')

    // Check xem service này đã được chọn trong cùng ngày chưa (CHỈ TRONG ANY PROFESSIONAL)
    const existingServiceSameDay = selectedServices.find(
      (selected) =>
        selected.serviceId === service.id &&
        selected.type === 'any' &&
        moment(selected.fromTime).isSame(timeSlot, 'day')
    )

    // Check xem slot này đã được selected chưa
    const existingSelected = selectedServices.find(
      (selected) =>
        selected.serviceId === service.id &&
        selected.type === 'any' &&
        moment(selected.fromTime).isSame(timeSlot, 'minute')
    )

    // Case 1: Nếu đã selected exact slot này thì unselect
    if (existingSelected) {
      dispatch(
        toggleServiceItem({
          therapistId: existingSelected.therapistId,
          therapistName: existingSelected.therapistName,
          status: 'Any Therapist',
          isAnyProfessional: true,
          type: 'any',
          serviceId: get(service, 'id', ''),
          serviceName: get(service, 'name', ''),
          servicePrice: get(service, 'price', 0),
          serviceDuration: Number(get(service, 'duration', 0)),
          label
        })
      )
      return
    }

    // Case 2: Nếu service này đã được chọn trong cùng ngày thì REPLACE
    if (existingServiceSameDay) {
      // Xóa booking cũ
      dispatch(
        toggleServiceItem({
          therapistId: existingServiceSameDay.therapistId,
          therapistName: existingServiceSameDay.therapistName,
          status: 'Any Therapist',
          isAnyProfessional: true,
          type: 'any',
          serviceId: existingServiceSameDay.serviceId,
          serviceName: existingServiceSameDay.serviceName,
          servicePrice: existingServiceSameDay.servicePrice,
          serviceDuration: existingServiceSameDay.serviceDuration,
          label: moment(existingServiceSameDay.fromTime).format('hh:mm A D MMM YYYY')
        })
      )
    }

    // Đã loại bỏ kiểm tra giới hạn 3 services

    // Nếu chưa selected thì tìm therapist available để random
    const availableTherapists = listTherapist.filter((therapist) => {
      // Check có service không
      const hasService = therapist.services.some((s) => s.id === service.id)
      if (!hasService) return false

      // Check có booking conflict từ DB không
      const bookings = JSON.parse(therapist.service_bookings || '[]')
      const bookingsForDay = bookings.filter(
        (booking: ServiceBooking) =>
          moment(booking.from_time).format('YYYY-MM-DD') === moment(timeSlot).format('YYYY-MM-DD')
      )

      const hasConflict = bookingsForDay.some((booking: ServiceBooking) => {
        const bookingStart = moment(booking.from_time)
        const bookingEnd = moment(booking.to_time)
        return checkTimeSlotConflict(
          timeSlot,
          timeSlot.clone().add(service.duration, 'minutes'),
          bookingStart,
          bookingEnd,
          moment(timeSlot).format('YYYY-MM-DD')
        )
      })

      // Check xem therapist này đã có booking tại exact time slot này chưa với service CÙNG SERVICE GROUP
      const hasSelectedBooking = selectedServices.some((selected) => {
        if (selected.therapistId !== therapist.id) return false

        // Tìm service được chọn để check service group
        const selectedServiceInfo = listTherapist.flatMap((t) => t.services).find((s) => s.id === selected.serviceId)

        // Chỉ check conflict nếu service được chọn cùng service group với service hiện tại
        if (selectedServiceInfo && selectedServiceInfo.service_group_id === service.service_group_id) {
          const selectedTime = moment(selected.fromTime)
          // Check conflict chỉ khi CÙNG NGÀY và CÙNG GIỜ
          return selectedTime.isSame(timeSlot, 'day') && selectedTime.isSame(timeSlot, 'minute')
        }
        return false
      })

      // Check xem therapist này đã được chọn cho service này trong cùng ngày chưa
      const hasSelectedService = selectedServices.some((selected) => {
        return (
          selected.therapistId === therapist.id &&
          selected.serviceId === service.id &&
          moment(selected.fromTime).isSame(timeSlot, 'day')
        )
      })

      // Check conflict với selected services của TẤT CẢ service groups (bất kể therapist nào)
      const hasTimeSlotConflict = selectedServices.some((selected) => {
        const selectedTime = moment(selected.fromTime)
        const selectedEndTime = selectedTime.clone().add(selected.serviceDuration, 'minutes')
        const currentEndTime = timeSlot.clone().add(service.duration, 'minutes')

        // Check conflict khi CÙNG NGÀY và có overlap về thời gian (bất kể service group nào)
        return (
          selectedTime.isSame(timeSlot, 'day') &&
          checkTimeSlotConflict(
            timeSlot,
            currentEndTime,
            selectedTime,
            selectedEndTime,
            moment(timeSlot).format('YYYY-MM-DD')
          )
        )
      })

      return !hasConflict && !hasSelectedBooking && !hasSelectedService && !hasTimeSlotConflict
    })

    // Nếu không có therapist available thì không làm gì
    if (availableTherapists.length === 0) return

    // Random 1 therapist từ danh sách available
    const randomIndex = Math.floor(Math.random() * availableTherapists.length)
    const selectedTherapist = availableTherapists[randomIndex]

    dispatch(
      toggleServiceItem({
        therapistId: selectedTherapist.id,
        therapistName: selectedTherapist.name,
        status: 'Any Therapist',
        isAnyProfessional: true,
        type: 'any',
        serviceId: get(service, 'id', ''),
        serviceName: get(service, 'name', ''),
        servicePrice: get(service, 'price', 0),
        serviceDuration: Number(get(service, 'duration', 0)),
        label
      })
    )
  }

  /**
   * Handle selecting service for a specific therapist (Named Professional)
   * Logic:
   * - REPLACE nếu cùng service + cùng ngày + cùng therapist (bất kể time slot nào)
   * - ADD NEW nếu khác service hoặc khác ngày hoặc khác therapist
   * - Replace Any Professional booking nếu cùng service + cùng ngày
   */
  const handleSelectServiceNamed = (therapist: Therapist, service: IServicesTherapist, label: string) => {
    const timeSlot = moment(label, 'hh:mm A D MMM YYYY')

    // Check xem có Any Professional booking của service này trong cùng ngày không
    const existingAnyProfessionalService = selectedServices.find(
      (selected) =>
        selected.serviceId === service.id &&
        selected.type === 'any' &&
        moment(selected.fromTime).isSame(timeSlot, 'day')
    )

    // Check xem service này đã được chọn cho therapist này trong cùng ngày chưa
    const existingServiceSameDay = selectedServices.find(
      (selected) =>
        selected.serviceId === service.id &&
        selected.therapistId === therapist.id &&
        selected.type === 'named' &&
        moment(selected.fromTime).isSame(timeSlot, 'day')
    )

    // Check xem exact slot này đã được selected chưa
    const existingSelected = selectedServices.find(
      (selected) =>
        selected.therapistId === therapist.id &&
        selected.serviceId === service.id &&
        selected.type === 'named' &&
        moment(selected.fromTime).isSame(timeSlot, 'minute')
    )

    // Case 1: Nếu đã selected exact slot này thì unselect
    if (existingSelected) {
      dispatch(
        toggleServiceItem({
          therapistId: existingSelected.therapistId,
          therapistName: existingSelected.therapistName,
          status: 'Pending',
          isAnyProfessional: false,
          type: 'named',
          serviceId: get(service, 'id', ''),
          serviceName: get(service, 'name', ''),
          servicePrice: get(service, 'price', 0),
          serviceDuration: Number(get(service, 'duration', 0)),
          label
        })
      )
      return
    }

    // Case 2a: Nếu có Any Professional booking trong cùng ngày thì xóa nó đi
    if (existingAnyProfessionalService) {
      dispatch(
        toggleServiceItem({
          therapistId: existingAnyProfessionalService.therapistId,
          therapistName: existingAnyProfessionalService.therapistName,
          status: 'Any Therapist',
          isAnyProfessional: true,
          type: 'any',
          serviceId: existingAnyProfessionalService.serviceId,
          serviceName: existingAnyProfessionalService.serviceName,
          servicePrice: existingAnyProfessionalService.servicePrice,
          serviceDuration: existingAnyProfessionalService.serviceDuration,
          label: moment(existingAnyProfessionalService.fromTime).format('hh:mm A D MMM YYYY')
        })
      )
    }

    // Case 2b: Nếu service này đã được chọn cho therapist này trong cùng ngày thì REPLACE
    if (existingServiceSameDay) {
      dispatch(
        toggleServiceItem({
          therapistId: existingServiceSameDay.therapistId,
          therapistName: existingServiceSameDay.therapistName,
          status: 'Pending',
          isAnyProfessional: false,
          type: 'named',
          serviceId: existingServiceSameDay.serviceId,
          serviceName: existingServiceSameDay.serviceName,
          servicePrice: existingServiceSameDay.servicePrice,
          serviceDuration: existingServiceSameDay.serviceDuration,
          label: moment(existingServiceSameDay.fromTime).format('hh:mm A D MMM YYYY')
        })
      )
    }

    // Đã loại bỏ kiểm tra giới hạn 3 services

    // Case 3: Thêm named booking mới
    dispatch(
      toggleServiceItem({
        therapistId: get(therapist, 'id', ''),
        therapistName: get(therapist, 'name', ''),
        isAnyProfessional: false,
        status: 'Pending',
        type: 'named',
        serviceId: get(service, 'id', ''),
        serviceName: get(service, 'name', ''),
        servicePrice: get(service, 'price', 0),
        serviceDuration: Number(get(service, 'duration', 0)),
        label: label
      })
    )
  }

  /**
   * Render time slots for a therapist's service
   * @param therapist - Therapist object containing availability and bookings
   * @param service - Service object containing duration and other details
   * @param callback - Callback function to handle time slot selection
   * @returns JSX.Element | null
   *
   * Logic flow:
   * 1. Parse service_bookings from therapist data
   * 2. Get working hours for selected date
   * 3. Generate time slots based on selectedTime and service duration
   * 4. Check for conflicts with existing bookings
   * 5. Render time slots with appropriate UI states
   */
  const renderTimeSlotForTherapist = (
    therapist: Therapist,
    service: IServicesTherapist,
    callback: (label: string) => void
  ): JSX.Element | null => {
    // Tạo unique key cho therapist + service combination
    const therapistServiceKey = `${therapist.id}-${service.id}`
    const chooseDay = moment(selectedDate).format('YYYY-MM-DD')

    // Get time slots from Redux state
    const serviceSlots = therapistTimeSlots[therapist.id]?.[chooseDay]?.[service.id]?.timeSlots || []

    // Nếu không có time slots thì hiển thị thông báo
    if (serviceSlots.length === 0) {
      return (
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box ml={4}>No available time slots</Box>
        </Box>
      )
    }

    // Convert to TimeSlot format
    const allTimeSlots: TimeSlot[] = serviceSlots.map((slot) => ({
      time: slot.time,
      moment: moment(`${chooseDay} ${slot.time}`, 'YYYY-MM-DD HH:mm'),
      isDisabled:
        !slot.isAvailable ||
        !checkTimeSlotAvailability(therapist.id, slot.time, service.id, parseInt(service.duration, 10))
    }))

    // Render time slots
    return allTimeSlots.length > 0 ? (
      <Box sx={{ mt: 1, width: '100%' }}>
        {(() => {
          const isExpanded = isTimeSlotsExpanded(therapistServiceKey)
          const displaySlots = isExpanded ? allTimeSlots : allTimeSlots.slice(0, 6)

          return (
            <>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 1 }}>
                {displaySlots.map((slot) => {
                  const label = `${moment(slot.time, 'HH:mm').format('hh:mm A')} ${moment(chooseDay).format('D MMM YYYY')}`
                  const checked = selectedServices.some(
                    (selected) =>
                      selected.therapistId === therapist.id &&
                      selected.serviceId === service.id &&
                      moment(selected.fromTime).format('hh:mm A D MMM YYYY') === label
                  )

                  return (
                    <Box
                      key={label}
                      onClick={() => !slot.isDisabled && callback(label)}
                      sx={{
                        padding: '2px 9px',
                        borderRadius: '5px',
                        border: '1px solid #D1D1D6',
                        borderColor: checked ? '#F05123' : theme.palette.customColors.neutralLight,
                        cursor: slot.isDisabled ? 'not-allowed' : 'pointer',
                        opacity: slot.isDisabled ? 0.5 : 1,
                        transition: 'all 0.2s ease',
                        bgcolor: 'white',
                        color: checked ? '#F05123' : theme.palette.text.primary
                      }}
                    >
                      <Typography variant='body2' sx={{ fontSize: '11px', fontWeight: 500, textAlign: 'center' }}>
                        {moment(slot.time, 'HH:mm').format('hh:mm A')}
                      </Typography>
                      <Typography variant='caption' sx={{ display: 'block', fontSize: '8px', textAlign: 'center' }}>
                        {moment(chooseDay).format('DD MMM YYYY')}
                      </Typography>
                    </Box>
                  )
                })}
              </Box>

              {/* View More Button for Named Therapist */}
              {allTimeSlots.length > 6 && (
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    mt: 1,
                    cursor: 'pointer',
                    alignItems: 'center',
                    gap: 1,
                    color: theme.palette.primary.main,
                    '&:hover': {
                      opacity: 0.7
                    }
                  }}
                  onClick={() => toggleExpandTimeSlots(therapistServiceKey)}
                >
                  <Typography variant='body2' sx={{ fontSize: '12px', fontWeight: 500 }}>
                    {isExpanded ? 'View Less' : `View More (${allTimeSlots.length - 6} more)`}
                  </Typography>
                  {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </Box>
              )}
            </>
          )
        })()}
      </Box>
    ) : (
      <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box ml={4}>No available time slots</Box>
        {/* <Box
          onClick={() => {
            setCurrentTherapistId(therapist.id)
            setCurrentServiceId(service.id)
            setOpenCalendar(true)
          }}
          sx={{
            width: 30,
            height: 30,
            border: '1px solid #AEAEB2',
            borderRadius: 1,
            display: 'flex',
            mr: 4,
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <Typography variant='body2' sx={{ fontSize: '11px', fontWeight: 500 }}>
            …
          </Typography>
        </Box> */}
      </Box>
    )
  }

  const renderTitleAnyProfessional = () => (
    <Stack direction='row' alignItems='center' spacing={2}>
      <Avatar sx={{ width: 40, height: 40, bgcolor: 'primary.main' }} />
      <Box>
        <Typography
          variant='heading16Medium'
          sx={(theme) => ({ color: theme.palette.customColors.neutralBlack })}
          component={'p'}
        >
          Any Professional
        </Typography>
        <Typography variant='subheadline14Medium' sx={(theme) => ({ color: theme.palette.customColors.neutralMain })}>
          Stylist
        </Typography>
      </Box>
    </Stack>
  )

  const renderAnyProfessional = () => {
    // Tạm thời hiển thị luôn nếu có therapist data
    if (listTherapist.length === 0) {
      return (
        <Card variant='outlined' sx={{ border: 'none' }}>
          <CardContent sx={{ p: 0, '&.MuiCardContent-root:last-child': { padding: '0 ' }, mt: 3 }}>
            <Box sx={{ width: '100%', textAlign: 'center', mt: 3 }}>No therapist available</Box>
          </CardContent>
        </Card>
      )
    }

    return (
      <Card variant='outlined' sx={{ border: 'none' }}>
        <CardContent sx={{ p: 0, '&.MuiCardContent-root:last-child': { padding: '0 ' }, mt: 3 }}>
          {isEmpty(anyProfessionalServices) ? (
            <Box sx={{ width: '100%', textAlign: 'center', mt: 3 }}>
              Loading services... (Found {listTherapist.length} therapists)
            </Box>
          ) : (
            <>
              <Stack
                direction='row'
                alignItems='center'
                justifyContent='space-between'
                onClick={() => setExpanded(expanded === ANY_PROFESSIONAL ? null : ANY_PROFESSIONAL)}
                sx={{ cursor: 'pointer', paddingRight: '16px', height: '72px' }}
              >
                {renderTitleAnyProfessional()}
                {expanded === ANY_PROFESSIONAL ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </Stack>

              {expanded === ANY_PROFESSIONAL && (
                <Box sx={{ mt: '12px' }}>
                  <Stack spacing={1}>
                    {map(anyProfessionalServices, (service) => {
                      const serviceTimeSlots = anyProfessionalTimeSlots.find((sts) => sts.service_id === service.id)
                      const checked = selectedServices.some(
                        (selected) =>
                          selected.serviceId === service.id &&
                          moment(selected.fromTime).isSame(moment(selectedDate), 'day')
                      )

                      return (
                        <Stack key={get(service, 'id')} direction='row' alignItems='start' spacing={1}>
                          <Checkbox
                            checked={checked}
                            readOnly
                            sx={{
                              borderColor: theme.palette.customColors.neutralMain,
                              pointerEvents: 'none' // Ngăn không cho click vào checkbox
                            }}
                          />

                          <Box flex={1} sx={{ p: 0, m: 0, cursor: 'pointer' }}>
                            <Typography variant='subheadline14Medium' component={'p'}>
                              {get(service, 'name', '')}
                            </Typography>
                            <Typography
                              variant='callout12Regular'
                              sx={{ color: theme.palette.customColors.neutralMain }}
                            >
                              {formatDuration(get(service, 'duration', ''))} - {formatPrice(get(service, 'price', 0))}
                            </Typography>
                            {serviceTimeSlots ? (
                              <Box sx={{ mt: 1 }}>
                                {(() => {
                                  const isExpanded = isTimeSlotsExpanded(service.id)
                                  const displaySlots = isExpanded
                                    ? serviceTimeSlots.time_slots
                                    : serviceTimeSlots.time_slots.slice(0, 6)

                                  return (
                                    <>
                                      <Box
                                        sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 1 }}
                                      >
                                        {displaySlots.map((timeSlot) => {
                                          const label = `${moment(timeSlot, 'HH:mm').format('hh:mm A')} ${moment(selectedDate).format('D MMM YYYY')}`

                                          const isTimeSlotSelected = selectedServices.some(
                                            (selected) =>
                                              selected.serviceId === service.id &&
                                              selected.type === 'any' &&
                                              moment(selected.fromTime).format('hh:mm A D MMM YYYY') === label
                                          )

                                          return (
                                            <Box
                                              key={timeSlot}
                                              onClick={() => handleSelectServiceAny(service, label)}
                                              sx={{
                                                padding: '2px 9px',
                                                borderRadius: '5px',
                                                border: '1px solid #D1D1D6',
                                                borderColor: isTimeSlotSelected
                                                  ? '#F05123'
                                                  : theme.palette.customColors.neutralLight,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s ease',
                                                bgcolor: 'white',
                                                color: isTimeSlotSelected ? '#F05123' : theme.palette.text.primary
                                              }}
                                            >
                                              <Typography
                                                variant='body2'
                                                sx={{ fontSize: '11px', fontWeight: 500, textAlign: 'center' }}
                                              >
                                                {moment(timeSlot, 'HH:mm').format('hh:mm A')}
                                              </Typography>
                                              <Typography
                                                variant='caption'
                                                sx={{ display: 'block', fontSize: '8px', textAlign: 'center' }}
                                              >
                                                {moment(selectedDate).format('DD MMM YYYY')}
                                              </Typography>
                                            </Box>
                                          )
                                        })}
                                      </Box>

                                      {/* View More Button */}
                                      {serviceTimeSlots.time_slots.length > 6 && (
                                        <Box
                                          sx={{
                                            display: 'flex',
                                            justifyContent: 'center',
                                            mt: 1,
                                            cursor: 'pointer',
                                            alignItems: 'center',
                                            gap: 1,
                                            color: theme.palette.primary.main,
                                            '&:hover': {
                                              opacity: 0.7
                                            }
                                          }}
                                          onClick={() => toggleExpandTimeSlots(service.id)}
                                        >
                                          <Typography variant='body2' sx={{ fontSize: '12px', fontWeight: 500 }}>
                                            {isExpanded
                                              ? 'View Less'
                                              : `View More (${serviceTimeSlots.time_slots.length - 6} more)`}
                                          </Typography>
                                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </Box>
                                      )}
                                    </>
                                  )
                                })()}
                              </Box>
                            ) : (
                              <Box
                                sx={{
                                  gap: 1,
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  justifyContent: 'space-between',
                                  alignItems: 'center'
                                }}
                              >
                                <Box ml={4}>No available time slots</Box>
                              </Box>
                            )}
                          </Box>
                        </Stack>
                      )
                    })}
                  </Stack>
                </Box>
              )}
            </>
          )}
        </CardContent>
      </Card>
    )
  }

  const renderTherapists = () =>
    map(listTherapist, (therapist) => {
      const chooseDay = moment(selectedDate).format('YYYY-MM-DD')
      const availability = get(therapist, 'availability', []) as AvailabilityTherapist[]
      const todayAvailability = find(availability, (item) => item.date === chooseDay)
      if (!todayAvailability || isEmpty(get(todayAvailability, 'hours'))) {
        return null
      }
      return (
        <Card key={get(therapist, 'id', '')} variant='outlined' sx={{ border: 'none' }}>
          <CardContent sx={{ p: 0, '&.MuiCardContent-root:last-child': { padding: '0 ' } }}>
            <Stack
              direction='row'
              alignItems='center'
              justifyContent='space-between'
              sx={{ cursor: 'pointer', paddingRight: '16px', height: '72px' }}
              onClick={() => setExpanded(expanded === get(therapist, 'id', '') ? null : get(therapist, 'id', ''))}
            >
              <Stack direction='row' alignItems='center' spacing={2}>
                <Avatar src={get(therapist, 'avatar')} sx={{ width: 40, height: 40 }} />

                <Box>
                  <Typography
                    variant='heading16Medium'
                    sx={{ color: theme.palette.customColors.neutralBlack }}
                    component={'p'}
                  >
                    {get(therapist, 'name', '')}
                  </Typography>

                  <Typography variant='subheadline14Medium' sx={{ color: theme.palette.customColors.neutralMain }}>
                    {get(therapist, 'specialty', '')}
                  </Typography>
                </Box>
              </Stack>
              {expanded === get(therapist, 'id', '') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </Stack>
            {expanded === get(therapist, 'id', '') && (
              <Box sx={{ mt: '12px', transition: 'all 0.2s ease', height: !expanded ? '0px' : '100%' }}>
                <Stack spacing={2}>
                  {map(
                    get(therapist, 'services').filter((service) => service.service_group_id === serviceGroupId),
                    (service) => {
                      const checked = selectedServices.some(
                        (selected) =>
                          selected.therapistId === therapist.id &&
                          selected.serviceId === service.id &&
                          moment(selected.fromTime).isSame(moment(selectedDate), 'day') &&
                          (selected.type === 'named' || selected.type === 'any')
                      )

                      return (
                        <Stack key={get(service, 'id', '')} direction='row' alignItems='start' spacing={1}>
                          <Checkbox
                            checked={checked}
                            readOnly
                            sx={{
                              borderColor: theme.palette.customColors.neutralMain,
                              pointerEvents: 'none' // Ngăn không cho click vào checkbox
                            }}
                          />
                          <Box
                            sx={{
                              p: 0,
                              m: 0
                            }}
                            flex={1}
                          >
                            <Typography variant='subheadline14Medium' component={'p'}>
                              {get(service, 'name', '')}
                            </Typography>
                            <Typography
                              variant='callout12Regular'
                              sx={{ color: theme.palette.customColors.neutralMain }}
                            >
                              {formatDuration(get(service, 'duration', ''))} - {formatPrice(get(service, 'price', 0))}
                            </Typography>
                            {renderTimeSlotForTherapist(therapist, service, (label: string) =>
                              handleSelectServiceNamed(therapist, service, label)
                            )}
                          </Box>
                        </Stack>
                      )
                    }
                  )}
                </Stack>
              </Box>
            )}
          </CardContent>
        </Card>
      )
    })

  // Function to check time slot availability using Redux state
  const checkTimeSlotAvailability = (therapistId: string, time: string, serviceId: string, duration: number) => {
    const chooseDay = moment(selectedDate).format('YYYY-MM-DD')
    const serviceSlots = therapistTimeSlots[therapistId]?.[chooseDay]?.[serviceId]?.timeSlots || []

    // Check if slot exists and is available
    const slot = serviceSlots.find((s: { time: string; isAvailable: boolean }) => s.time === time)
    if (!slot || !slot.isAvailable) return false

    // Check conflict with selected services
    const selectedSlots = selectedServices.filter(
      (selected) => selected.therapistId === therapistId && selected.serviceId !== serviceId
    )

    for (const selectedSlot of selectedSlots) {
      const selectedStart = moment(selectedSlot.fromTime)
      const selectedEnd = moment(selectedSlot.toTime)
      const newSlotStart = moment(`${chooseDay} ${time}`, 'YYYY-MM-DD HH:mm')
      const newSlotEnd = newSlotStart.clone().add(duration, 'minutes')

      // Check overlap
      const hasConflict =
        (newSlotStart.isSameOrAfter(selectedStart) && newSlotStart.isBefore(selectedEnd)) ||
        (newSlotEnd.isAfter(selectedStart) && newSlotEnd.isSameOrBefore(selectedEnd)) ||
        (newSlotStart.isSameOrBefore(selectedStart) && newSlotEnd.isSameOrAfter(selectedEnd))

      if (hasConflict) return false
    }

    return true
  }

  return (
    <>
      <>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
            <CircularProgress color='primary' />
          </Box>
        ) : (
          <Stack spacing={2}>
            {renderAnyProfessional()}
            {renderTherapists()}
          </Stack>
        )}

        {/* <Drawer
          anchor='bottom'
          open={openCalendar}
          onClose={handleCloseCanlendar}
          disableEnforceFocus
          disableAutoFocus
          keepMounted
          ModalProps={{
            disablePortal: true,
            disableEnforceFocus: true,
            disableAutoFocus: true,
            keepMounted: true,
            hideBackdrop: false,
            disableScrollLock: true
          }}
        >
          <SelectDateTime
            onClose={handleCloseCanlendar}
            onDone={(date, time) => {
              if (!currentTherapistId || !currentServiceId) return
              // Vẫn dispatch hành động chọn time để state redux được cập nhật
              const formattedDate = moment(date).format('D MMM YYYY')
              handleSelectTime(currentTherapistId, currentServiceId, `${time} ${formattedDate}`)

              handleCloseCanlendar()
            }}
          />
        </Drawer> */}
      </>
    </>
  )
}

export default TherapistPage
