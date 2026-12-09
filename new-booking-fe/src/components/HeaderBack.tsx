import { ArrowLeft, X } from 'feather-icons-react'
import { useAppSelector, useAppDispatch } from '@/store'
import { useModal } from '@/context/ModalContext'
import { clearAllBookingData, clearSelectedServices } from '@/store/slice'
import { type HeaderBackProps } from '@/types'
import { Mask, CalendarMinus } from '@/assets/imgs'
import Button from '@/components/Button'
import { useLocation, useNavigate } from 'react-router-dom'

const HeaderBack = ({ title, closeTo }: HeaderBackProps) => {
  const dispatch = useAppDispatch()
  const location = useLocation()
  const navigate = useNavigate()
  const { selectedServices } = useAppSelector((state) => state.services)
  const { listServiceBooking } = useAppSelector((state) => state.booking)
  const { openModal, closeModal } = useModal()
  // Kiểm tra xem có data chưa lưu không
  const hasSelectedServices = selectedServices.length > 0
  const hasBookings = listServiceBooking.length > 0
  const showConfirmModal = () => {
    openModal({
      title: '',
      content: (
        <div className='space-y-4 px-4 pt-0 mt-10'>
          <img src={Mask} alt='Mask' className='w-80 h-80 absolute -top-120 -left-120' />
          <img src={CalendarMinus} alt='Calendar Minus' className='w-12 h-12 absolute top-5 left-7' />
          <p className='text-black'>Are you sure you want to leave this booking?</p>
          <p className='text-gray-500 text-sm'>All seletions will be lost?</p>
          <div className='flex gap-3 mt-8'>
            <Button variant='outline' size='md' onClick={closeModal} className='flex-1'>
              Cancel
            </Button>
            <Button
              variant='primary'
              size='md'
              className='flex-1'
              onClick={() => {
                // Clear toàn bộ data trong Redux
                dispatch(clearAllBookingData())
                dispatch(clearSelectedServices())
                closeModal()
                navigate(closeTo)
              }}
            >
              Yes
            </Button>
          </div>
        </div>
      )
    })
  }

  const handleBack = () => {
    const isFromServices = location.pathname.includes('/services')

    // Nếu từ trang services về trang chủ và có dữ liệu chưa lưu
    if (isFromServices && (hasSelectedServices || hasBookings)) {
      showConfirmModal()
    } else {
      navigate(-1)
    }
  }

  const handleClose = () => {
    if (hasSelectedServices || hasBookings) {
      showConfirmModal()
    } else {
      navigate(closeTo)
    }
  }

  return (
    <div className='flex items-center gap-2 w-full'>
      <button onClick={handleBack} className='p-2 rounded hover:bg-gray-100 active:bg-gray-200' aria-label='Back'>
        <ArrowLeft size={24} />
      </button>
      <div className='font-semibold text-lg'>{title}</div>
      <button
        onClick={handleClose}
        className='p-1 -mr-1 rounded hover:bg-gray-100 active:bg-gray-200 ml-auto'
        aria-label='Close'
      >
        <X />
      </button>
    </div>
  )
}

export default HeaderBack
