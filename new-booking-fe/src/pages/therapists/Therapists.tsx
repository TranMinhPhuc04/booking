import React, { useState, useEffect, useMemo } from 'react'
import { useAppSelector, useAppDispatch } from '@/store'
import { Plus } from 'feather-icons-react'
import { HeaderBack, Calendar, ServiceAccordion, Button } from '@/components'
import { toggleService, removeServiceBooking } from '@/store/slice'
import { orderBy } from 'lodash'
import { useNavigate } from 'react-router-dom'
import type { Location } from '@/types'

const Therapists: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { selectedLocation } = useAppSelector((state) => state.booking)
  const selectedServices = useAppSelector((state) => state.services.selectedServices)
  const { selectedDate, listServiceBooking } = useAppSelector((state) => state.booking)

  const [showCalendar, setShowCalendar] = useState(false)
  const [calendarServiceId, setCalendarServiceId] = useState<string | null>(null)
  const [openAccordionId, setOpenAccordionId] = useState<string | null>(null)

  // Kiểm tra xem tất cả services đã có time slot được chọn chưa
  const allServicesHaveTimeSlots = useMemo(() => {
    return selectedServices.every((service) => listServiceBooking.some((booking) => booking.service_id === service.id))
  }, [selectedServices, listServiceBooking])

  // Filter và sắp xếp services: chưa có time slot lên đầu (chỉ sort lúc đầu)
  const sortedSelectedServices = useMemo(() => {
    return orderBy(
      selectedServices,
      [
        // Sắp xếp theo: chưa có time slot lên đầu (false trước true)
        (service) => listServiceBooking.some((booking) => booking.service_id === service.id)
      ],
      ['asc'] // asc = false trước true
    )
  }, [selectedServices]) // Bỏ listServiceBooking khỏi dependency

  // Mở mặc định accordion đầu tiên
  useEffect(() => {
    if (sortedSelectedServices.length === 0) {
      setOpenAccordionId(null)
      return
    }

    // Nếu đã có openAccordionId và vẫn tồn tại trong danh sách thì giữ nguyên
    if (openAccordionId && sortedSelectedServices.some((s) => s.id === openAccordionId)) {
      return
    }

    // Luôn mở accordion đầu tiên
    const firstServiceId = sortedSelectedServices[0].id
    setOpenAccordionId(firstServiceId)
  }, [sortedSelectedServices])

  const handleServiceRemove = (serviceId: string) => {
    // Xóa trực tiếp không cần modal
    performServiceRemoval(serviceId)
  }

  const performServiceRemoval = (serviceId: string) => {
    const svc = selectedServices.find((s) => s.id === serviceId)
    if (svc) {
      dispatch(toggleService(svc))

      // Remove any existing bookings tied to this service
      const bookingsOfService = listServiceBooking.filter((b) => b.service_id === serviceId)
      bookingsOfService.forEach((b) =>
        dispatch(
          removeServiceBooking({
            serviceId,
            fromTime: b.from_time,
            toTime: b.to_time
          })
        )
      )

      // Chỉ chuyển về trang services khi xóa service cuối cùng
      const remainingServicesCount = Math.max(0, selectedServices.length - 1)
      if (remainingServicesCount === 0) {
        navigate('/services')
      }
    }
  }

  return (
    <div className='h-full bg-white flex flex-col relative w-full pt-4'>
      <div className='flex-1 flex flex-col overflow-hidden relative'>
        {/* Header */}
        <div className='px-4'>
          <HeaderBack title='Select therapists & time' closeTo='/' />
        </div>

        {/* Main Content - Scrollable */}
        <div className='py-3'>
          {/* Add More Button */}
          <Button
            variant='link'
            className='flex items-center justify-center mx-auto'
            onClick={() => {
              navigate('/services')
            }}
          >
            <Plus size={20} className='mr-2' />
            Add more
          </Button>

          {/* Services List */}
          <div className='space-y-2 overflow-y-auto max-h-[calc(100dvh-200px)] w-full pb-28 hide-scrollbar'>
            {sortedSelectedServices.map((service) => (
              <ServiceAccordion
                key={service.id}
                service={{
                  id: service.id,
                  name: service.name,
                  duration: service.duration,
                  price: Number(service.price),
                  selectedDate: service.selectedDate
                }}
                expanded={openAccordionId === service.id}
                onToggle={() => setOpenAccordionId(openAccordionId === service.id ? null : service.id)}
                onRemove={(serviceId) => handleServiceRemove(serviceId)}
                onOpenCalendar={(serviceId) => {
                  setCalendarServiceId(serviceId)
                  setShowCalendar(true)
                }}
                selectedDate={selectedDate}
                selectedLocation={selectedLocation as Location}
              />
            ))}
          </div>
        </div>

        {/* Footer - Fixed at bottom */}
        <div className='fixed mx-auto bottom-0 right-0 left-0 bg-white p-4 pb-8'>
          <Button
            disabled={!allServicesHaveTimeSlots}
            className='w-full bg-gray-400 text-white hover:bg-gray-500'
            onClick={() => {
              navigate('/information')
            }}
          >
            Next
          </Button>
        </div>
      </div>

      {/* Calendar Modal */}
      <Calendar
        open={showCalendar}
        serviceId={calendarServiceId}
        onClose={() => {
          setShowCalendar(false)
          setCalendarServiceId(null)
        }}
        onConfirm={() => {
          setShowCalendar(false)
          setCalendarServiceId(null)
        }}
      />
    </div>
  )
}

export default Therapists
