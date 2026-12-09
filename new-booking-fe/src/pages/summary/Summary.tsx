import { useState, useRef, useEffect } from 'react'
import { HeaderBack, Button, Input, CircularImage } from '@/components'
import { Divider, Radio, RadioGroup, FormControlLabel, Collapse } from '@mui/material'
import { KeyboardArrowDown, KeyboardArrowUp } from '@mui/icons-material'
import { useConfig } from '@/context/ConfigContext'
import { Star, Phone, Mail, Minus, Clock, UserCheck, Calendar } from 'feather-icons-react'
import { useAppSelector, useAppDispatch } from '@/store'
import { removeServiceBooking, updateBooking, toggleService } from '@/store/slice'
import { formatTime as formatTimeUtil, formatPhoneNumber, formatCurrency, dayjs } from '@/utils'
import { useNavigate } from 'react-router-dom'
import { get } from 'lodash'
import { bookingServices } from '@/services'
import { CalendarMinus, Mask, Promo } from '@/assets/imgs'
import { useModal } from '@/context/ModalContext'

const Summary = () => {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()

  const { name, logo } = useConfig()

  const { booking, listServiceBooking, selectedLocation } = useAppSelector((state) => state.booking)
  const { selectedServices, selectedGroupIds, summary } = useAppSelector((state) => state.services)

  // State để track payment method
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'deposit'>('online')
  // State để track booking notes
  const [notes, setNotes] = useState('')
  // State để track voucher code
  const [voucherCode, setVoucherCode] = useState('')
  // State để track voucher response và discount
  const [voucher, setVoucher] = useState<{
    success: boolean
    voucher?: any
    error?: string
    discount?: number
    reason?: string
  } | null>(null)
  // State để track loading khi check voucher
  const [isCheckingVoucher, setIsCheckingVoucher] = useState(false)
  // State để lưu thông tin payment form
  const [showRemainingDetail, setShowRemainingDetail] = useState(false)
  const totalsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (showRemainingDetail) {
      totalsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [showRemainingDetail])

  // Format tổng phút thành dạng gọn: 120 -> 2h, 135 -> 2h 15m, 45 -> 45m, 0 -> 0m
  const formatMinutesCompact = (totalMinutes: number) => {
    if (!totalMinutes || totalMinutes <= 0) return '0m'
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    if (hours > 0 && minutes > 0) return `${hours} hours ${minutes} mins`
    if (hours > 0) return `${hours} hours`
    return `${minutes} mins`
  }

  // Helper function để tìm service info
  const getServiceInfo = (serviceId: string) => {
    return selectedServices.find((service: any) => service.id === serviceId)
  }

  // Helper function để format date
  const formatDate = (dateString: string) => {
    return dayjs(dateString).format('DD MMM YYYY')
  }

  // Tính tổng tiền từ listServiceBooking
  const subtotal = listServiceBooking.reduce((total, booking) => total + booking.price, 0)
  const promoDiscount = voucher?.discount || 0 // Use voucher discount
  const isDeposit = paymentMethod === 'deposit'

  // Tính deposit amount gốc (không áp dụng voucher)
  const originalDepositAmount = isDeposit ? listServiceBooking.length * 100 : 0
  const stripeFeeRate = 0.04 // 4%

  // Voucher chỉ áp dụng cho remaining, không áp dụng cho deposit
  let depositAmount = originalDepositAmount
  let remainingDiscount = promoDiscount

  // Deposit luôn giữ nguyên, không áp dụng voucher

  // Tính remaining sau khi áp dụng discount
  const amountAfterDiscount = subtotal - promoDiscount
  const remaining = isDeposit ? amountAfterDiscount - depositAmount : amountAfterDiscount

  const stripeFeeAmount = isDeposit ? depositAmount * stripeFeeRate : remaining * stripeFeeRate
  const finalAmount = isDeposit ? depositAmount : remaining
  // Re-apply voucher when selectedGroupIds changes (if user entered code)
  // Hàm xóa booking
  const { openModal, closeModal } = useModal()
  const handleRemoveBooking = (serviceId: string, fromTime: string, toTime: string) => {
    const isLastItem = listServiceBooking.length <= 1
    if (isLastItem) {
      openModal({
        title: '',
        content: (
          <div className='space-y-4 px-4 pt-0 mt-10'>
            <img src={Mask} alt='Mask' className='w-80 h-80 absolute -top-120 -left-120' />
            <img src={CalendarMinus} alt='Calendar Minus' className='w-12 h-12 absolute top-5 left-7' />
            <p className='text-black'>Are you sure you want to remove this booking?</p>
            <p className='text-gray-500 text-sm'>This is the last item. All selections will be lost.</p>
            <div className='flex gap-3 mt-8'>
              <Button variant='outline' size='md' onClick={closeModal} className='flex-1'>
                Cancel
              </Button>
              <Button
                variant='primary'
                size='md'
                className='flex-1'
                onClick={() => {
                  dispatch(
                    removeServiceBooking({
                      serviceId,
                      fromTime,
                      toTime
                    })
                  )
                  // Xóa luôn service nếu không còn booking nào thuộc service đó
                  const serviceEntity = selectedServices.find((s: any) => s.id === serviceId)
                  if (serviceEntity) {
                    dispatch(toggleService(serviceEntity))
                  }
                  closeModal()
                  navigate('/services')
                }}
              >
                Yes
              </Button>
            </div>
          </div>
        )
      })
      return
    }

    dispatch(
      removeServiceBooking({
        serviceId,
        fromTime,
        toTime
      })
    )

    // Nếu đây là booking cuối cùng của serviceId (trên mọi ngày), xóa luôn service khỏi selectedServices
    const remainingForService = listServiceBooking
      .filter((b) => !(b.service_id === serviceId && b.from_time === fromTime && b.to_time === toTime))
      .some((b) => b.service_id === serviceId)

    if (!remainingForService) {
      const serviceEntity = selectedServices.find((s: any) => s.id === serviceId)
      if (serviceEntity) {
        dispatch(toggleService(serviceEntity))
      }
    }
  }

  // Helper function để check voucher
  const checkVoucher = async (showLoading = false) => {
    if (!voucherCode.trim()) {
      setVoucher({
        success: false,
        error: 'Please enter a voucher code',
        reason: 'Please enter a voucher code'
      })
      return { success: false, voucher: null }
    }

    if (showLoading) {
      setIsCheckingVoucher(true)
    }

    try {
      const res = await bookingServices.checkVoucher({
        voucher_code: voucherCode.trim(),
        customer_phone: booking?.phone || '',
        service_group_id: selectedGroupIds
      })

      // Check if response exists
      if (!res) {
        setVoucher({
          success: false,
          error: 'Invalid response from server',
          reason: 'Server response error'
        })
        if (showLoading) setIsCheckingVoucher(false)
        return { success: false, voucher: null }
      }

      const { vouchers } = res

      // Check if vouchers array is empty
      if (!vouchers || vouchers.length === 0) {
        setVoucher({
          success: false,
          error: 'No voucher found with this code',
          reason: 'Code does not exist'
        })
        if (showLoading) setIsCheckingVoucher(false)
        return { success: false, voucher: null }
      }

      // Check if any voucher can be used
      const usableVoucher = vouchers.find((v: any) => v.can_use === true)

      if (!usableVoucher) {
        // Find the first voucher with reason to show error
        const errorVoucher = vouchers.find((v: any) => v.reason !== 'Can be used')
        setVoucher({
          success: false,
          error: errorVoucher?.reason || 'Voucher cannot be used',
          reason: errorVoucher?.reason || 'Voucher cannot be used'
        })
        if (showLoading) setIsCheckingVoucher(false)
        return { success: false, voucher: null }
      }

      // Voucher can be used
      setVoucher({
        success: true,
        voucher: usableVoucher,
        discount: usableVoucher.value || 0,
        reason: 'Voucher applied successfully'
      })
      if (showLoading) setIsCheckingVoucher(false)
      return { success: true, voucher: usableVoucher }
    } catch (error) {
      console.error('Voucher check error:', error)
      setVoucher({
        success: false,
        error: 'Invalid voucher code or error occurred',
        reason: 'System error or invalid code'
      })
      if (showLoading) setIsCheckingVoucher(false)
      return { success: false, voucher: null }
    }
  }

  const handleCheckVoucher = async () => {
    await checkVoucher(false)
  }
  // Hàm chuyển đến page checkout
  const handlePaymentMethodSubmit = async () => {
    // Tạo therapists data với deposit_amount nếu chọn deposit
    const therapistsData = listServiceBooking.map((booking) => ({
      ...booking,
      ...(isDeposit && { deposit_amount: 100 })
    }))

    // Base booking data
    const baseBookingData = {
      ...booking,
      payment_method: 'stripe',
      deposit_amount: isDeposit ? depositAmount : undefined,
      pay_full: !isDeposit,
      appointment_time: get(listServiceBooking, '0.from_time'),
      booking_note: notes,
      payment_status: 'Paid',
      location_id: get(selectedLocation, 'id'),
      therapists: therapistsData,
      finalAmount: finalAmount,
      fee_amount: parseFloat(stripeFeeAmount.toFixed(2))
    }

    // Nếu có voucher code thì check voucher trước
    if (voucherCode.trim()) {
      const voucherResult = await checkVoucher(true)

      if (!voucherResult.success) {
        return // Voucher check failed, error message already shown
      }

      const usableVoucher = voucherResult.voucher

      // Recalculate amounts with new voucher
      const newPromoDiscount = usableVoucher.value || 0
      const newAmountAfterDiscount = subtotal - newPromoDiscount

      // Tính deposit amount gốc
      const originalNewDepositAmount = isDeposit ? listServiceBooking.length * 100 : 0

      // Voucher chỉ áp dụng cho remaining, deposit giữ nguyên
      let newDepositAmount = originalNewDepositAmount
      // Deposit luôn giữ nguyên, không áp dụng voucher

      const newRemaining = isDeposit ? newAmountAfterDiscount - newDepositAmount : newAmountAfterDiscount
      const newStripeFeeAmount = isDeposit ? newDepositAmount * stripeFeeRate : newRemaining * stripeFeeRate
      const newFinalAmount = isDeposit ? newDepositAmount : newRemaining

      // Update base booking data with voucher info
      baseBookingData.amount = isDeposit ? newFinalAmount : undefined
      baseBookingData.finalAmount = isDeposit ? newFinalAmount : newRemaining
      baseBookingData.fee_amount = parseFloat(newStripeFeeAmount.toFixed(2))
      baseBookingData.voucher_code = usableVoucher.voucher_code
    }

    // Dispatch booking data to Redux store
    dispatch(updateBooking(baseBookingData))

    navigate('/checkout')
  }
  const address = get(selectedLocation, 'address', {}) as any
  const contact = get(selectedLocation, 'contact', {}) as any
  return (
    <div className='bg-white flex flex-col w-full h-screen overflow-y-auto scrollbar-hide pt-4'>
      <div className='flex-1 pb-8 scrollbar-hide'>
        <div className='px-4'>
          <HeaderBack title='Review and confirm' closeTo='/' />
        </div>

        {/* Salon info */}
        <div className='flex flex-col items-start gap-3 px-6 py-4 rounded-xl bg-gray-50'>
          <div className='flex items-center gap-2'>
            <CircularImage src={logo} alt={name} size='lg' />
            <div className='flex-1 text-left'>
              <div className='font-semibold text-lg text-gray-900'>{name}</div>
              <div className='text-sm flex gap-1 items-center'>
                <Star fill='#FFD700' stroke='#FFD700' size={16} />
                5.0 • <span className='text-gray-500'>Spa</span>
              </div>
              <div className='text-sm text-gray-500'>
                {address.street || ''}, {address.city || ''}, {address.state || ''}, {address.country || ''}
              </div>
            </div>
          </div>
          <div className='flex text-xs gap-4'>
            <div className='flex items-center flex-1 gap-1'>
              <Phone size={20} className='text-gray-500' />
              <span className='text-orange-500 '>{formatPhoneNumber(contact.phone_number)}</span>
            </div>
            <div className='flex items-center flex-1 gap-1'>
              <Mail size={20} className='text-gray-500' />
              <span className='text-orange-500 '>{contact.email}</span>
            </div>
          </div>
        </div>

        {/* Customer info */}
        <div className='mt-2 flex flex-col items-start gap-2 px-6'>
          <div className='flex items-center gap-2'>
            <div className='h-8 w-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-sm font-medium'>
              VR
            </div>
            <div className='font-medium'>
              {booking?.first_name} {booking?.last_name}
            </div>
          </div>

          <div className='flex-1 text-sm'>
            <div className='flex flex-col gap-2 mt-1'>
              <div className='flex items-center gap-2'>
                <Phone size={14} className='text-gray-500' />
                <span>{booking?.phone}</span>
              </div>
              <div className='flex items-center gap-2'>
                <Mail size={14} className='text-gray-500' />
                <span>{booking?.email}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <Divider sx={{ my: 2 }} />

        {/* Booking summary header */}
        <div className='flex items-center justify-between px-6'>
          <div className='font-semibold text-lg text-gray-900'>Booking summary</div>
          <button className='text-orange-500 font-semibold text-sm' onClick={() => navigate('/services')}>
            Add items
          </button>
        </div>

        {/* Container booking summary */}
        <div className='flex flex-col gap-2 mt-4 px-6'>
          {listServiceBooking.map((serviceBooking) => {
            const serviceInfo = getServiceInfo(serviceBooking.service_id)

            return (
              <div
                key={`${serviceBooking.service_id}-${serviceBooking.from_time}`}
                className='flex justify-between items-center gap-8 border-b border-gray-300 pb-2'
              >
                <Button
                  variant='outline'
                  size='sm'
                  className='!p-0.5 rounded-md !border-gray-700 min-w-0 h-5 w-5'
                  onClick={() =>
                    handleRemoveBooking(serviceBooking.service_id, serviceBooking.from_time, serviceBooking.to_time)
                  }
                >
                  <Minus size={16} className='text-gray-700' />
                </Button>
                <div className='flex flex-col flex-1 items-start justify-between gap-2'>
                  <div className='flex flex-col gap-2 text-left'>
                    <div className='font-medium text-gray-900'>{serviceBooking.service_name}</div>
                    <div className='flex items-center gap-1'>
                      <Clock size={20} className='text-gray-500' />
                      {serviceInfo?.duration || 0} mins •{' '}
                      <span className='font-medium text-black'>{formatCurrency(serviceBooking.price)}</span>
                    </div>
                    <div className='text-gray-500 flex items-center gap-1'>
                      <UserCheck size={20} className='text-gray-500' />
                      with <span className='font-medium text-black'>{serviceBooking.therapist_name}</span>
                    </div>
                  </div>
                  <div className='flex items-center gap-2'>
                    <div className='px-2.5 py-1.5 text-xs text-gray-700 flex items-center gap-1'>
                      <Calendar size={20} className='text-orange-500' />
                      {formatDate(serviceBooking.from_time)}
                    </div>
                    <div className='px-2.5 py-1.5 text-xs text-gray-700 flex items-center gap-1'>
                      <Clock size={20} className='text-orange-500' />
                      {formatTimeUtil(dayjs(serviceBooking.from_time).format('HH:mm'))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Promo code */}
        <div className='mt-4 px-6'>
          <div className='font-semibold text-lg text-gray-900 text-left'>Promo code</div>
          <div className='flex items-center gap-2 mt-4'>
            <div className='flex-1'>
              <Input
                placeholder='Enter discount code'
                fullWidth
                value={voucherCode}
                onChange={(e) => {
                  setVoucherCode(e.target.value)
                  // Clear voucher message when input is empty
                  if (e.target.value.trim() === '') {
                    setVoucher(null)
                  }
                }}
              />
            </div>
            <Button variant='outline' className='!px-3 !py-2' onClick={handleCheckVoucher}>
              Apply
            </Button>
          </div>

          {/* Voucher response message */}
          {voucher && (
            <div className={`mt-2 text-sm px-3 py-2 rounded-md ${voucher.success ? 'text-green-800' : 'text-red-800'}`}>
              {voucher.success ? (
                <div>
                  <div>{voucher.reason}</div>
                </div>
              ) : (
                <div>{voucher.reason}</div>
              )}
            </div>
          )}
        </div>

        {/* Note */}
        <div className='mt-4 px-6'>
          <div className='font-semibold text-lg text-gray-900 text-left mb-4'>Note booking</div>
          <Input
            multiline
            rows={4}
            placeholder='Include comments or requests about your Booking ...'
            fullWidth
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className='scrollbar-hide'
          />
        </div>

        {/* Payment method */}
        <div className='mt-4 text-left px-6'>
          <div className='font-semibold text-lg text-gray-900'>Payment method</div>
          <RadioGroup
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value as 'online' | 'deposit')}
            className='flex flex-col gap-6 mt-2 px-2'
          >
            <FormControlLabel
              value='online'
              control={
                <Radio
                  sx={{
                    padding: '0px',
                    color: '#6b7280',
                    '&.Mui-checked': {
                      color: '#ffffff',
                      backgroundColor: '#f97316',
                      '&:hover': {
                        backgroundColor: '#ea580c'
                      }
                    }
                  }}
                />
              }
              label={
                <div className='text-left ml-3'>
                  <div className='text-lg'>Pay online now</div>
                  <div className=' text-gray-500'>Secure your booking instantly</div>
                </div>
              }
              className='m-0'
            />

            <FormControlLabel
              value='deposit'
              control={
                <Radio
                  sx={{
                    padding: '0px',
                    color: '#6b7280',
                    '&.Mui-checked': {
                      color: '#ffffff',
                      backgroundColor: '#f97316',
                      '&:hover': {
                        backgroundColor: '#ea580c'
                      }
                    }
                  }}
                />
              }
              label={
                <div className='text-left ml-3'>
                  <div className='text-lg'>Minimum deposit {formatCurrency(listServiceBooking.length * 100)}</div>
                  <div className=' text-gray-500'>Settle payment after your appointment</div>
                </div>
              }
              className='m-0'
            />
          </RadioGroup>
        </div>

        {/* Important info */}
        <div className='mt-4 text-left px-6'>
          <div className='font-semibold text-lg text-gray-900'>Important info</div>
          <p className='text-gray-600 text-sm'>
            Thank you for your interest in our services. Our
            <br /> team will contact you to confirm your booking
            <br /> shortly.
          </p>
        </div>

        {/* Totals */}
        <div className='mt-4 py-4 px-6 bg-[#F5F5F5]' ref={totalsRef}>
          <div className='flex items-center justify-end gap-2'>
            <span className='text-gray-600 text-lg'>{summary.serviceCount} services</span>
            <span className='w-5 h-5 flex items-center justify-center'>·</span>
            <span className='text-gray-900'>{formatMinutesCompact(summary.totalMinutes)}</span>
          </div>
          <Collapse in={showRemainingDetail} className='border-b border-gray-400' timeout='auto' unmountOnExit>
            <div className='mb-3'>
              <div className='flex items-center justify-between'>
                <span className='text-gray-600 text-lg'>Subtotal</span>
                <span className='text-gray-900'>{formatCurrency(subtotal)}</span>
              </div>

              <div className='flex items-center justify-between'>
                <span className='text-gray-600 text-xs'>Stripe Fee (4%)</span>
                <span className='text-gray-600 text-sm'>{formatCurrency(stripeFeeAmount)}</span>
              </div>

              {promoDiscount > 0 && (
                <div className='flex items-center justify-between mt-2'>
                  <div className='flex items-center gap-1'>
                    <img src={Promo} alt='Promo' className='w-4 h-4' />
                    <span className='text-gray-600'>Promo code</span>
                  </div>
                  <span className='text-orange-500 text-sm font-medium'>-{formatCurrency(promoDiscount)}</span>
                </div>
              )}

              {!isDeposit && (
                <div className='flex items-center justify-between mt-2'>
                  <span className='text-gray-600'>Total Pay</span>
                  <span className='text-gray-900 text-sm'>{formatCurrency(Math.round(remaining).toFixed(2))}</span>
                </div>
              )}
            </div>
          </Collapse>

          <button
            type='button'
            className='w-full flex items-center justify-between mt-4'
            onClick={() => setShowRemainingDetail((v) => !v)}
          >
            <span className='text-gray-900 font-semibold'>Remaining</span>
            <span className='flex items-center gap-1'>
              <span className='text-gray-900 font-mediums'>{formatCurrency(isDeposit ? remaining : 0)}</span>
              {showRemainingDetail ? (
                <KeyboardArrowUp className='text-gray-700' />
              ) : (
                <KeyboardArrowDown className='text-gray-700' />
              )}
            </span>
          </button>
          {isDeposit && (
            <>
              <div className='my-2 h-px w-full bg-[repeating-linear-gradient(to_right,_#D1D5DB_0,_#D1D5DB_12px,_transparent_12px,_transparent_22px)]' />

              <div className='flex items-center font-semibold justify-between mt-2'>
                <span className='text-gray-900'>Deposit</span>
                <span className='text-blue-500'>-{formatCurrency(depositAmount)}</span>
              </div>
            </>
          )}
        </div>

        {/* CTA */}
        <div className='mt-4 px-6'>
          <Button variant='primary' className='w-full' onClick={handlePaymentMethodSubmit} disabled={isCheckingVoucher}>
            {isCheckingVoucher ? 'Checking voucher...' : 'Create a booking'}
          </Button>
        </div>

        {/* Confirm Remove handled by ModalContext */}
      </div>
    </div>
  )
}

export default Summary
