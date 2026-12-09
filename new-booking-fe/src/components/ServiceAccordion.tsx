import React, { useMemo, useEffect, useState } from 'react'
import { Accordion, AccordionSummary, AccordionDetails, Select, MenuItem, Divider } from '@mui/material'
import { type SelectChangeEvent } from '@mui/material'
import { Clock, Minus, ChevronLeft, ChevronRight } from 'feather-icons-react'
import Slider from 'react-slick'

import { therapistServices } from '@/services'
import {
  calculateTherapistTimeSlots,
  calculateAnyTherapistAvailability,
  type TimeSlotAvailability,
  formatCurrency,
  dayjs,
  dayjsWithTz
} from '@/utils'
import { toggleTimeSlot, updateServiceDate } from '@/store/slice'
import { useAppSelector, useAppDispatch } from '@/store'
import type {
  ServiceAccordionProps,
  TimeSlot,
  TherapistWithTimeSlots,
  BusinessHours,
  Therapist,
  ServiceBooking
} from '@/types'

const ServiceAccordion: React.FC<ServiceAccordionProps> = ({
  service,
  expanded,
  onToggle,
  onRemove,
  onOpenCalendar,
  selectedDate: globalSelectedDate, // Rename để tránh nhầm lẫn
  selectedLocation
}) => {
  const dispatch = useAppDispatch()
  const { listServiceBooking } = useAppSelector((state) => state.booking)
  const [selectedServiceDate, setSelectedServiceDate] = useState('Today')

  const [selectedTherapistId, setSelectedTherapistId] = useState<string>('any')
  const [hasUserSelectedDate, setHasUserSelectedDate] = useState(false)
  const [therapists, setTherapists] = useState<TherapistWithTimeSlots[]>([])
  const [anyTherapist, setAnyTherapist] = useState<{
    id: string
    name: string
    availableTimeSlots: TimeSlotAvailability[]
  }>({
    id: 'any',
    name: 'Any Therapist',
    availableTimeSlots: []
  })
  const [isLoading, setIsLoading] = useState(false)
  const [currentSlide, setCurrentSlide] = useState(0)
  const today = dayjsWithTz().format('YYYY-MM-DD')
  const tomorrow = dayjsWithTz().add(1, 'day').format('YYYY-MM-DD')

  // Dùng selectedDate từ service, fallback về today nếu không có
  const selectedDate = service.selectedDate || today
  // Format time helper
  const formatTime = (timeString: string): string => {
    const [hours, minutes] = timeString.split(':').map(Number)
    const period = hours >= 12 ? 'PM' : 'AM'
    const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`
  }

  // Kiểm tra time slot có được chọn không
  const isTimeSlotSelected = (timeSlot: string): boolean => {
    const serviceDuration = typeof service.duration === 'string' ? parseInt(service.duration) : service.duration

    // Parse từ display format "5:30 PM" về 24h format
    const time24h = dayjs(timeSlot, 'h:mm A').format('HH:mm')
    const fromDateTime = dayjsWithTz(`${selectedDate} ${time24h}:00`) // Dùng selectedDate của service
    const toDateTime = fromDateTime.add(serviceDuration, 'minutes')

    const from_time = fromDateTime.format('YYYY-MM-DD HH:mm:ss')
    const to_time = toDateTime.format('YYYY-MM-DD HH:mm:ss')

    return listServiceBooking.some((booking: ServiceBooking) => {
      const matchesTimeAndService =
        booking.service_id === service.id && booking.from_time === from_time && booking.to_time === to_time

      if (selectedTherapistId === 'any') {
        // Khi xem "Any": chỉ check booking có isAny = true
        return matchesTimeAndService && booking.isAny === true
      } else {
        // Khi xem therapist cụ thể: check booking có therapist_id khớp
        return matchesTimeAndService && booking.therapist_id === selectedTherapistId
      }
    })
  }

  // Tạo time slots từ dữ liệu therapists
  const timeSlots = useMemo((): TimeSlot[] => {
    // Case 1: Chọn "Any therapist"
    if (selectedTherapistId === 'any') {
      if (anyTherapist.availableTimeSlots.length > 0) {
        return anyTherapist.availableTimeSlots.map((availability) => ({
          time: formatTime(availability.time),
          available: availability.availableTherapists.length > 0,
          isLimited: availability.isLimited
        }))
      }
    }

    // Case 2: Chọn therapist cụ thể
    if (selectedTherapistId && selectedTherapistId !== 'any') {
      const selectedTherapist = therapists.find((t) => t.id === selectedTherapistId)
      if (selectedTherapist?.availableTimeSlots && selectedTherapist.availableTimeSlots.length > 0) {
        return selectedTherapist.availableTimeSlots.map((time) => ({
          time: formatTime(time),
          available: true
        }))
      }
    }

    // Case 3: Không còn fallback mặc định -> trả về [] để UI hiển thị empty state
    return []
  }, [selectedTherapistId, anyTherapist.availableTimeSlots, therapists])

  // Gọi API khi accordion được mở và có selectedDate từ Redux (chỉ khi user đã chọn ngày)
  useEffect(() => {
    const fetchTherapistsData = async () => {
      if (!expanded || !selectedLocation?.id || !selectedDate) return

      // Chỉ call API nếu user đã chọn ngày
      if (!hasUserSelectedDate) return

      setIsLoading(true)

      try {
        const resp = await therapistServices.getServiceBookingForTherapist(
          selectedLocation.id,
          selectedDate,
          service.id
        )

        if (resp && Array.isArray(resp)) {
          const businessHours = selectedLocation.business_hours as BusinessHours
          const serviceDuration = typeof service.duration === 'string' ? parseInt(service.duration) : service.duration

          // Filter out therapists with empty availabilities[0].hours
          const filteredTherapists = resp.filter((therapist: Therapist) => {
            return (
              therapist.availabilities &&
              therapist.availabilities.length > 0 &&
              therapist.availabilities[0].hours &&
              therapist.availabilities[0].hours.length > 0
            )
          })

          // Tính time slots cho từng therapist
          const therapistsWithTimeSlots: TherapistWithTimeSlots[] = filteredTherapists.map((therapist: Therapist) => ({
            ...therapist,
            availableTimeSlots: calculateTherapistTimeSlots(
              therapist,
              businessHours,
              selectedDate,
              serviceDuration,
              listServiceBooking,
              service.id
            )
          }))

          // Tính availability cho Any Therapist
          const anyTherapistAvailability = calculateAnyTherapistAvailability(
            filteredTherapists,
            businessHours,
            selectedDate,
            serviceDuration,
            listServiceBooking,
            service.id
          )

          setTherapists(therapistsWithTimeSlots)
          setAnyTherapist({
            id: 'any',
            name: 'Any Therapist',
            availableTimeSlots: anyTherapistAvailability
          })
          setHasFetchedData(true)
        }
      } catch (error) {
        console.error('❌ Error fetching therapists data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTherapistsData()
  }, [expanded, selectedLocation?.id, service.id, selectedDate, hasUserSelectedDate, listServiceBooking])

  // Reset therapist về 'any' khi expand accordion
  useEffect(() => {
    if (expanded) {
      setSelectedTherapistId('any')
    }
  }, [expanded])

  // Reset therapist về 'any' khi đổi ngày
  useEffect(() => {
    if (selectedDate) {
      setSelectedTherapistId('any')
    }
  }, [selectedDate])

  // Cập nhật selectedServiceDate dựa trên selectedDate từ Redux
  useEffect(() => {
    if (!selectedDate) return

    if (selectedDate === today) {
      setSelectedServiceDate('Today')
    } else if (selectedDate === tomorrow) {
      setSelectedServiceDate('Tomorrow')
    } else {
      setSelectedServiceDate('Other day')
    }

    // Mark as user has selected a date (để enable API calls)
    setHasUserSelectedDate(true)
  }, [selectedDate])

  // Track therapists state changes
  useEffect(() => {
    // Track therapists state changes for debugging if needed
  }, [therapists, anyTherapist])

  // State để track lần đầu đã fetch API
  const [hasFetchedData, setHasFetchedData] = useState(false)

  // Recalculate time slots khi booking thay đổi (chỉ sau khi đã fetch API lần đầu)
  useEffect(() => {
    if (!hasFetchedData || !selectedLocation?.business_hours || !selectedDate) return

    const businessHours = selectedLocation.business_hours as BusinessHours
    const serviceDuration = typeof service.duration === 'string' ? parseInt(service.duration) : service.duration

    // Recalculate availability cho Any Therapist
    const anyTherapistAvailability = calculateAnyTherapistAvailability(
      therapists,
      businessHours,
      selectedDate,
      serviceDuration,
      listServiceBooking,
      service.id
    )

    setAnyTherapist((prev) => ({
      ...prev,
      availableTimeSlots: anyTherapistAvailability
    }))

    // Recalculate time slots cho từng therapist
    setTherapists((prev) =>
      prev.map((therapist: Therapist) => ({
        ...therapist,
        availableTimeSlots: calculateTherapistTimeSlots(
          therapist,
          businessHours,
          selectedDate,
          serviceDuration,
          listServiceBooking,
          service.id
        )
      }))
    )
  }, [listServiceBooking, selectedLocation?.business_hours, selectedDate, service.id, service.duration, hasFetchedData])

  // Debug: Track time slots calculation changes
  useEffect(() => {
    // Track time slots calculation for debugging if needed
  }, [selectedTherapistId, therapists, anyTherapist, timeSlots, selectedDate, selectedServiceDate])

  // Reset currentSlide khi accordion thay đổi
  useEffect(() => {
    setCurrentSlide(0)
  }, [expanded, listServiceBooking])

  // Chia time slots thành các nhóm 16 items
  const timeSlotChunks = useMemo(() => {
    const chunks: TimeSlot[][] = []
    for (let i = 0; i < timeSlots.length; i += 16) {
      chunks.push(timeSlots.slice(i, i + 16))
    }
    return chunks
  }, [timeSlots])

  // Custom arrow component
  const CustomArrow = ({ onClick, className, direction }: any) => {
    const isPrev = direction === 'prev'
    const isDisabled = isPrev ? currentSlide === 0 : currentSlide === timeSlotChunks.length - 1
    const position = isPrev ? 'left-0' : 'right-0'
    const roundedClass = isPrev ? 'rounded-tr-lg rounded-br-lg' : 'rounded-tl-lg rounded-bl-lg'
    const Icon = isPrev ? ChevronLeft : ChevronRight

    // Ẩn luôn nếu disabled
    if (isDisabled) {
      return null
    }

    return (
      <div className={`${className} absolute ${position} top-1/2 -translate-y-1/2 z-10`}>
        <button
          className={`bg-orange-500 w-6 h-10 ${roundedClass} flex items-center justify-center transition-colors hover:bg-[#E9EAEB] cursor-pointer`}
          onClick={onClick}
        >
          <Icon size={20} className='text-white' />
        </button>
      </div>
    )
  }

  // Slick slider settings
  const sliderSettings = {
    infinite: false,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    adaptiveHeight: true,
    arrows: true,
    prevArrow: <CustomArrow direction='prev' />,
    nextArrow: <CustomArrow direction='next' />,
    beforeChange: (oldIndex: number, newIndex: number) => {
      setCurrentSlide(newIndex)
    }
  }

  return (
    <Accordion
      className='shadow-none border-none !bg-[#FAFAFA] px-4'
      expanded={expanded}
      onChange={() => onToggle?.()}
      disableGutters
      elevation={0}
    >
      <AccordionSummary sx={{ padding: 0 }}>
        <div className='flex items-center gap-4'>
          <div
            className='w-8 h-8 p-2 border border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors'
            onClick={() => onRemove(service.id)}
          >
            <Minus size={20} className='text-black' />
          </div>
          <div className='flex-1'>
            <div className='font-semibold text-gray-900 text-base mb-1'>{service.name}</div>
            <div className='text-gray-600 text-sm flex gap-1'>
              <Clock size={20} />
              {String(service.duration)} mins •{' '}
              <span className='text-black font-semibold'>{formatCurrency(service.price)}</span>
            </div>
          </div>
        </div>
      </AccordionSummary>

      <AccordionDetails sx={{ paddingX: 0 }}>
        {/* Date Selection */}
        <div className='mb-3'>
          {/* Therapist Selection */}
          <div className='mb-3 flex gap-6'>
            <div className='w-full'>
              <Select
                fullWidth
                value={selectedTherapistId}
                sx={{
                  borderRadius: '10px',
                  backgroundColor: '#fff',
                  '& .MuiSelect-select': {
                    outline: 'none',
                    padding: '8px 12px'
                  }
                }}
                onChange={(event: SelectChangeEvent) => {
                  setSelectedTherapistId(event.target.value)
                  setIsLoading(true)

                  // Reset loading sau một thời gian ngắn để user thấy có sự thay đổi
                  setTimeout(() => setIsLoading(false), 800)
                }}
              >
                <MenuItem value='any'>
                  <div className='flex items-center gap-2'>
                    <div className='w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center'>
                      <span className='text-white font-semibold text-xs'>A</span>
                    </div>
                    <div>
                      <div className='text-sm font-medium'>Any Therapist</div>
                      {/* <div className='text-xs text-gray-500'>
                      {anyTherapist.availableTimeSlots.filter((slot) => slot.availableTherapists.length > 0).length}{' '}
                      slots available
                    </div> */}
                    </div>
                  </div>
                </MenuItem>
                {therapists.map((therapist, index) => (
                  <MenuItem key={therapist.id || index} value={therapist.id || index.toString()}>
                    <div className='flex items-center gap-2'>
                      <div className='w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center'>
                        <span className='text-gray-600 font-semibold text-xs'>
                          {therapist.first_name?.charAt(0) || 'T'}
                          {therapist.last_name?.charAt(0) || ''}
                        </span>
                      </div>
                      <div>
                        <div className='text-sm font-medium'>{therapist.name || `Therapist ${index + 1}`}</div>
                      </div>
                    </div>
                  </MenuItem>
                ))}
              </Select>
            </div>
          </div>

          <Divider className='mt-2' />

          <div className='font-medium text-gray-900 my-2 text-sm text-left'>Select date</div>
          <div className='flex gap-2 mb-3'>
            {[
              {
                id: 'Today',
                label: `Today ${dayjs(today).format('DD/MM')}`
              },
              {
                id: 'Tomorrow',
                label: 'Tomorrow'
              },
              {
                id: 'Other day',
                label:
                  selectedDate === today || selectedDate === tomorrow
                    ? 'Other day'
                    : dayjs(selectedDate).format('ddd, DD MMM')
              }
            ].map((date) => (
              <div
                key={date.id}
                onClick={() => {
                  if (date.id === 'Other day') {
                    // Mở lịch, không set trạng thái chọn cho đến khi user xác nhận ngày
                    onOpenCalendar(service.id)
                  } else if (date.id === 'Today') {
                    const today = dayjsWithTz().format('YYYY-MM-DD')
                    dispatch(updateServiceDate({ serviceId: service.id, selectedDate: today }))
                    setHasUserSelectedDate(true)
                  } else if (date.id === 'Tomorrow') {
                    const tomorrow = dayjsWithTz().add(1, 'day').format('YYYY-MM-DD')
                    dispatch(updateServiceDate({ serviceId: service.id, selectedDate: tomorrow }))
                    setHasUserSelectedDate(true)
                  }
                }}
                className={`px-3 py-2.5 rounded-lg cursor-pointer text-center border text-xs font-medium flex-1 transition-colors ${
                  selectedServiceDate === date.id
                    ? 'border-orange-500 text-orange-500 bg-white'
                    : 'border-gray-200 text-black hover:border-gray-300'
                }`}
              >
                {date.label}
              </div>
            ))}
          </div>
        </div>

        {/* Time Selection */}
        <div className='mb-3'>
          {/* Loading Indicator */}
          {isLoading && (
            <div className='text-center py-4'>
              <div className='flex items-center justify-center gap-2'>
                <div className='animate-spin rounded-full h-4 w-4 border-2 border-orange-500 border-t-transparent'></div>
              </div>
            </div>
          )}

          {/* Time Slots Slider / Empty State */}
          {!isLoading && timeSlots.length > 0 && (
            <div className='w-full px-2.5 relative'>
              <Slider {...sliderSettings}>
                {timeSlotChunks.map((chunk, chunkIndex) => (
                  <div key={chunkIndex}>
                    <div
                      className='grid grid-cols-4 grid-flow-col gap-2'
                      style={{ gridTemplateRows: 'repeat(4, 1fr)' }}
                    >
                      {chunk.map((slot, index) => (
                        <div
                          key={index}
                          onClick={() => {
                            if (slot.available) {
                              // Random therapist_id khi chọn "any"
                              let actualTherapistId = selectedTherapistId
                              let actualTherapistName = 'Unknown therapist'

                              if (selectedTherapistId === 'any') {
                                const availableTherapists =
                                  anyTherapist.availableTimeSlots.find((avail) => formatTime(avail.time) === slot.time)
                                    ?.availableTherapists || []

                                if (availableTherapists.length > 0) {
                                  // Random chọn 1 therapist từ danh sách available
                                  const randomIndex = Math.floor(Math.random() * availableTherapists.length)
                                  actualTherapistId = availableTherapists[randomIndex]

                                  // Tìm tên therapist
                                  const selectedTherapist = therapists.find((t) => t.id === actualTherapistId)
                                  actualTherapistName = selectedTherapist
                                    ? `${selectedTherapist.first_name} ${selectedTherapist.last_name || ''}`
                                    : 'Any therapist'
                                }
                              } else {
                                // Khi chọn therapist cụ thể
                                const selectedTherapist = therapists.find((t) => t.id === selectedTherapistId)
                                actualTherapistName = selectedTherapist
                                  ? `${selectedTherapist.first_name} ${selectedTherapist.last_name || ''}`
                                  : 'Unknown therapist'
                              }

                              dispatch(
                                toggleTimeSlot({
                                  serviceId: service.id,
                                  selectedDate: selectedDate, // Pass selectedDate của service
                                  therapistId: actualTherapistId, // Dùng therapist_id thật, không phải 'any'
                                  availableTherapists:
                                    selectedTherapistId === 'any'
                                      ? anyTherapist.availableTimeSlots.find(
                                          (avail) => formatTime(avail.time) === slot.time
                                        )?.availableTherapists || []
                                      : [selectedTherapistId],
                                  price: Number(service.price),
                                  timeSlot: slot.time,
                                  duration:
                                    typeof service.duration === 'string'
                                      ? parseInt(service.duration)
                                      : service.duration,
                                  isAny: selectedTherapistId === 'any', // Flag để UI biết nguồn chọn
                                  serviceName: service.name,
                                  therapistName: actualTherapistName
                                })
                              )
                            }
                          }}
                          className={`px-0.5 py-2 text-center rounded-lg border text-xs font-medium ${
                            slot.available
                              ? isTimeSlotSelected(slot.time)
                                ? ' border-orange-500 text-white bg-orange-500'
                                : 'bg-white border-gray-200 text-gray-900 hover:border-gray-300 cursor-pointer'
                              : 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-300'
                          }`}
                        >
                          {slot.time}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </Slider>
            </div>
          )}
          {!isLoading && timeSlots.length === 0 && (
            <div className='w-full text-center py-4 text-sm text-gray-600'>
              No available time slots. Please choose another date or therapist.
            </div>
          )}
        </div>
      </AccordionDetails>
    </Accordion>
  )
}

export default ServiceAccordion
