import { FC, JSX, useState } from 'react'
import { useNavigate } from 'react-router'
import { Box, Typography, TextField, Button, IconButton, Divider, useTheme, Stack, Modal } from '@mui/material'
import FeatherIcon, { HelpCircle, CheckCircle, Circle, MinusCircle, X } from 'feather-icons-react'
import { BookingLayout } from '../../../../layouts'
import { filter, get, isEmpty, map, minBy, maxBy } from 'lodash'
import moment from 'moment'
import { commonSettings } from '../../../../utils/settings'
import type { TherapistService } from '../PaymentSuccessful/PaymentSuccessful'
import Tooltip from '@mui/material/Tooltip'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import { useDispatch } from 'react-redux'
import { cleartherapistSelected } from '../../../../store/reducers/therapist.reducer'
enum EPaymentStatus {
  Paid = 'Paid',
  Deposit = 'Deposit'
}

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 400,
  backgroundColor: 'white',
  boxShadow: 24,
  borderRadius: 4,
  p: 4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexDirection: 'column'
}

const SummaryBookingPage: FC = (): JSX.Element => {
  const navigate = useNavigate()
  const theme = useTheme()
  const dispatch = useDispatch()
  // Lấy thông tin đặt chỗ từ Redux Store
  const [openModalDeleteService, setOpenModalDeleteService] = useState(false)
  const [selectedServices, setSelectedServices] = useState<TherapistService[]>(
    commonSettings.getStorageJson('therapistSelected') ?? []
  )
  const locationSelected = commonSettings.getStorageJson('locationSelected')
  const [openTooltip, setOpenTooltip] = useState(false)
  const therapistSelected = (commonSettings.getStorageJson('therapistSelected') as TherapistService[]) ?? []
  const earliestAppointment = minBy(therapistSelected, 'fromTime')
  const latestAppointment = maxBy(therapistSelected, 'toTime')

  const fromTime = get(earliestAppointment, 'fromTime', '')
  const toTime = get(latestAppointment, 'toTime', '')
  const formattedDate = moment(fromTime).format('dddd DD MMMM')
  // đổi start time và end time thành 12h
  const formattedStartTime = moment(fromTime).format('hh:mm A')
  const formattedEndTime = moment(toTime).format('hh:mm A')
  const duration = moment(toTime).diff(moment(fromTime), 'minutes')

  const depositAmount = selectedServices.length * 100 // 20% deposit mặc định
  const [paymentStatus, setPaymentStatus] = useState<EPaymentStatus>(EPaymentStatus.Paid)
  // Tính tổng tiền
  const totalPrice =
    selectedServices &&
    selectedServices.reduce((sum: number, service: TherapistService) => sum + service.servicePrice, 0)

  const [notes, setNotes] = useState('')
  const bookingDetail = commonSettings.getStorageJson('bookingDetail')

  const selectedDate = commonSettings.getStorageJson('selectedDate') as string
  const selectedTime = commonSettings.getStorageJson('selectedTime') as string

  const formattedSelectedDate = moment(selectedDate, 'D MMM YYYY').format('YYYY-MM-DD')
  const formattedTime = moment(selectedTime, 'hh:mm A').format('HH:mm:ss')
  const appointmentTime = selectedDate && selectedTime ? `${formattedSelectedDate} ${formattedTime}` : fromTime

  const payload = {
    first_name: get(bookingDetail, 'firstName'),
    last_name: get(bookingDetail, 'lastName'),
    email: get(bookingDetail, 'email'),
    phone: get(bookingDetail, 'phoneNumber'),
    appointment_time: appointmentTime,
    deposit_amount: paymentStatus === EPaymentStatus.Deposit ? depositAmount : totalPrice,
    payment_method: 'Card',
    payment_status: 'Paid',
    booking_note: notes,
    location_id: get(locationSelected, 'id'),
    therapists: map(selectedServices, (item) => ({
      therapist_id: get(item, 'therapistId', ''),
      service_id: get(item, 'serviceId', ''),
      price: get(item, 'servicePrice', ''),
      from_time: get(item, 'fromTime', ''),
      to_time: get(item, 'toTime', ''),
      status_request: get(item, 'isAnyProfessional') ? 'AnyTherapist' : 'Pending'
    }))
  }

  const handleBooking = () => {
    commonSettings.setStorageJson('payload', payload)
    const deposit = paymentStatus === EPaymentStatus.Deposit ? depositAmount : totalPrice
    commonSettings.setStorageJson('depositAmount', deposit)
    navigate('/checkout')
  }

  const handleRemoveService = (serviceId: string) => {
    // kiểm tra nếu selectedServices có length là 1 thì không cho xóa
    if (selectedServices.length === 1) {
      setOpenModalDeleteService(true)
      return
    }
    const updatedServices = filter(selectedServices, (service) => service.serviceId !== serviceId)
    setSelectedServices(updatedServices)
    commonSettings.setStorageJson('therapistSelected', updatedServices)
  }

  return (
    <BookingLayout title='Booking Summary'>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 3, mb: 3 }}>
        {/* Salon Information */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <img
            src={
              'https://images.unsplash.com/photo-1583417267826-aebc4d1542e1?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
            }
            alt='Salon'
            width={60}
            height={60}
            style={{ borderRadius: '8px' }}
          />
          <Box>
            <Typography variant='heading16Medium'>{get(locationSelected, 'name') || 'Hair Avenue'}</Typography>
            <Stack direction={'row'} justifyContent={'center'} alignItems={'center'} gap={0.5}>
              <FeatherIcon
                size={theme.typography.h5.fontSize}
                icon='map-pin'
                color={theme.palette.customColors.neutralMain}
              />
              <Typography variant='subheadline14Medium' color='customColors.neutralMain'>
                {!isEmpty(locationSelected)
                  ? `${get(locationSelected, 'address.street')}, ${get(locationSelected, 'address.state')}, ${get(locationSelected, 'address.city')}, ${get(locationSelected, 'address.country')}`
                  : 'Moratuwa, Colombo'}
              </Typography>
            </Stack>
          </Box>
        </Box>

        {/* Date & Time */}
        <Box justifyContent={'start'}>
          <Stack direction={'row'} alignItems={'center'} gap={1}>
            <FeatherIcon
              size={theme.typography.body1.fontSize}
              icon='calendar'
              color={theme.palette.customColors.neutralMain}
            />
            <Typography variant='callout12Regular' color='customColors.neutralMain'>
              {formattedDate}
            </Typography>
          </Stack>
          <Stack direction={'row'} alignItems={'center'} gap={1}>
            <FeatherIcon
              size={theme.typography.body1.fontSize}
              icon='clock'
              color={theme.palette.customColors.neutralMain}
            />
            <Typography variant='callout12Regular' color='customColors.neutralMain'>
              {formattedStartTime} - {formattedEndTime} ({duration} minutes)
            </Typography>
          </Stack>
        </Box>

        {/* Selected Services */}
        <Box>
          {map(selectedServices, (service) => {
            return (
              <Box
                key={service.serviceId}
                sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1 }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <IconButton
                    sx={{ pl: 0, pr: 0 }}
                    onClick={() => handleRemoveService(get(service, 'serviceId', ''))}
                    onTouchEnd={() => handleRemoveService(get(service, 'serviceId', ''))}
                  >
                    <MinusCircle size={25} />
                  </IconButton>
                  <Box sx={{ px: 1 }}>
                    <Typography variant='body1' fontWeight='bold'>
                      {get(service, 'serviceName', '')}
                    </Typography>
                    <Typography variant='body2' color='gray'>
                      {moment(service.fromTime).format('dddd DD MMMM hh:mm A ')} -{' '}
                      {moment(service.toTime).format('hh:mm A')} with{' '}
                      {get(service, 'therapistName', '') || 'Any professional'}
                    </Typography>
                  </Box>
                </Box>
                <Typography variant='body1'>${get(service, 'servicePrice', 0).toFixed(2)}</Typography>
              </Box>
            )
          })}

          <Divider />
          {/* Add another service */}
          {/* <Stack display={'flex'} direction={'row'} alignItems={'center'}>
            <Button
              startIcon={<PlusCircle size={18} />}
              sx={{ color: 'primary.main', textTransform: 'none', mt: 1 }}
              onClick={() => navigate('/services')}
              disabled
            >
              Add another service
            </Button>
            <Typography variant='caption' color='grey' sx={{ opacity: 0.5, mt: 1 }}>
              (comming soon)
            </Typography>
          </Stack> */}
        </Box>

        {/* Discount Code */}
        {/* <Box>
          <Typography variant='heading18SemiBold'>Discount code</Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
            <TextField fullWidth placeholder='Enter discount code' variant='outlined' />
            <Button
              variant='outlined'
              sx={{
                borderRadius: 2,
                px: 3,
                textTransform: 'none',
                fontWeight: 'bold',
                borderColor: 'customColors.neutralLight',
                fontSize: 'heading16SemiBold.fontSize'
              }}
              color='inherit'
            >
              Apply
            </Button>
          </Box>
        </Box> */}

        {/* <Divider /> */}
        <Box>
          <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
            <Typography variant='body14Regular' sx={{ mt: 1 }} color='customColors.neutralMain'>
              Discount:
            </Typography>
            <Typography variant='body14Regular' sx={{ mt: 1 }} color='customColors.neutralMain'>
              $0.00
            </Typography>
          </Stack>
          <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
            <Typography variant='heading16SemiBold'>Total:</Typography>
            <Typography variant='heading16SemiBold'>${totalPrice.toFixed(2)}</Typography>
          </Stack>
          {paymentStatus === EPaymentStatus.Deposit && (
            <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
              <Typography variant='heading16SemiBold'>Remaining balance:</Typography>
              <Typography variant='heading16SemiBold'>${(totalPrice - depositAmount).toFixed(2)}</Typography>
            </Stack>
          )}
        </Box>

        <Divider />

        {/* Payment Method */}
        <Box>
          <Typography variant='heading18SemiBold' sx={{ mb: 2 }}>
            Payment method
          </Typography>
          <Stack
            direction={'row'}
            justifyContent={'space-between'}
            alignItems={'center'}
            onClick={() => setPaymentStatus(EPaymentStatus.Paid)}
            onTouchEnd={() => setPaymentStatus(EPaymentStatus.Paid)}
            sx={{
              cursor: 'pointer',
              userSelect: 'none',
              WebkitTapHighlightColor: 'transparent',
              touchAction: 'manipulation',
              '&:active': {
                opacity: 0.7
              }
            }}
          >
            <Stack>
              <Typography variant='body14Regular'>Pay Online Now </Typography>
              <Typography variant='body14Regular' color='grey'>
                Secure your booking instantly
              </Typography>
            </Stack>
            {paymentStatus === EPaymentStatus.Paid ? (
              <CheckCircle size={20} color={theme.palette.primary.main} />
            ) : (
              <Circle size={20} color={theme.palette.text.secondary} />
            )}
          </Stack>
          <Stack
            direction={'row'}
            justifyContent={'space-between'}
            alignItems={'center'}
            mt={2}
            onClick={() => setPaymentStatus(EPaymentStatus.Deposit)}
            onTouchEnd={() => setPaymentStatus(EPaymentStatus.Deposit)}
            sx={{
              cursor: 'pointer',
              userSelect: 'none',
              WebkitTapHighlightColor: 'transparent',
              touchAction: 'manipulation',
              '&:active': {
                opacity: 0.7
              }
            }}
          >
            <Stack>
              <Stack direction={'row'} alignItems={'center'} gap={0.5}>
                <Typography variant='body14Regular'>Minimum deposit</Typography>
                <Typography variant='subheadline14Medium'>${depositAmount.toFixed(2)}</Typography>
                <ClickAwayListener
                  onClickAway={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    setOpenTooltip(false)
                  }}
                >
                  <Tooltip
                    open={openTooltip}
                    onClose={() => setOpenTooltip(false)}
                    disableFocusListener
                    disableHoverListener
                    disableTouchListener
                    slotProps={{
                      popper: {
                        disablePortal: true
                      }
                    }}
                    title={`Secure your booking with just a $ ${depositAmount.toFixed(2)} deposit. The remaining balance will be paid at the salon.`}
                    placement='right-start'
                  >
                    <IconButton
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        setOpenTooltip(!openTooltip)
                      }}
                      onTouchEnd={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        setOpenTooltip(!openTooltip)
                      }}
                      size='small'
                    >
                      <HelpCircle size={16} color='gray' />
                    </IconButton>
                  </Tooltip>
                </ClickAwayListener>
              </Stack>
              <Typography variant='body14Regular' color='grey'>
                Settle payment after your appointment
              </Typography>
            </Stack>
            {paymentStatus === EPaymentStatus.Deposit ? (
              <CheckCircle size={20} color={theme.palette.primary.main} />
            ) : (
              <Circle size={20} color={theme.palette.text.secondary} />
            )}
          </Stack>
        </Box>

        <Divider />

        {/* Booking Notes */}
        <Box>
          <Typography variant='heading18SemiBold' fontWeight='bold'>
            Booking notes
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            value={notes}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
              setNotes(event.target.value)
            }}
            onTouchEnd={(e) => {
              e.preventDefault()
              const input = e.currentTarget.querySelector('textarea')
              if (input) {
                setTimeout(() => {
                  input.focus()
                  input.click()
                }, 100)
              }
            }}
            onClick={(e) => {
              const input = e.currentTarget.querySelector('textarea')
              if (input) {
                input.focus()
              }
            }}
            placeholder='Include comments or requests about your booking'
            variant='outlined'
            sx={{
              mt: 1,
              fontSize: 'callout12Regular.fontSize',
              cursor: 'text',
              '& .MuiInputBase-input': {
                cursor: 'text',
                WebkitTapHighlightColor: 'transparent',
                touchAction: 'manipulation',
                WebkitUserSelect: 'text',
                userSelect: 'text'
              },
              '& .MuiOutlinedInput-root': {
                cursor: 'text'
              }
            }}
            inputProps={{
              style: {
                cursor: 'text',
                WebkitTapHighlightColor: 'transparent',
                touchAction: 'manipulation'
              }
            }}
          />
        </Box>

        <Divider />

        {/* Important Info */}
        <Box sx={{ mb: 10 }}>
          <Typography variant='heading18SemiBold'>Important info</Typography>
          <Typography variant='body14Regular'>
            Thank you for your interest in our services. Our team will contact you to confirm your booking shortly.
          </Typography>
        </Box>
      </Box>
      {/* Confirm Button */}
      <Box
        sx={{
          display: 'flex',
          position: 'fixed',
          bottom: 0,
          direction: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          mt: 2,
          width: '100%',
          left: 0,
          backgroundColor: 'white',
          px: 2,
          pt: 1,
          pb: 2,
          borderTopColor: 'customColors.neutralLighter',
          borderTopWidth: '1px',
          borderTopStyle: 'solid'
        }}
      >
        <Box>
          <Typography variant='heading18Bold'>${totalPrice.toFixed(2)}</Typography>
          <Typography variant='body14Regular' component='span' color='customColors.neutralMain'>
            {selectedServices.length} service{selectedServices.length > 1 ? 's' : ''} • {duration} minutes
          </Typography>
        </Box>
        <Button
          variant='contained'
          color='primary'
          sx={{ borderRadius: 3, px: 5, textTransform: 'none' }}
          onClick={handleBooking}
          onTouchEnd={handleBooking}
        >
          Confirm
        </Button>
      </Box>
      <Modal
        open={openModalDeleteService}
        onClose={() => setOpenModalDeleteService(false)}
        aria-labelledby='modal-modal-title'
        aria-describedby='modal-modal-description'
      >
        <Box sx={style}>
          <Typography width={'100%'} fontWeight={600} textAlign='center' fontSize={15} id='modal-modal-description'>
            If you delete the last service, you will have to go back to the page to select, are you sure you want to
            delete?
          </Typography>
          <Box width={'100%'} marginTop={2} display={'flex'} justifyContent={'space-between'} gap={2}>
            <Button
              onClick={() => {
                navigate('/')
                setOpenModalDeleteService(false)

                commonSettings.clearStorageItem('therapistSelected')
                dispatch(cleartherapistSelected())
              }}
              onTouchEnd={() => {
                navigate('/')
                setOpenModalDeleteService(false)

                commonSettings.clearStorageItem('therapistSelected')
                dispatch(cleartherapistSelected())
              }}
              variant='contained'
              color='secondary'
              sx={{ width: '100%' }}
            >
              Yes
            </Button>
            <Button
              onClick={() => setOpenModalDeleteService(false)}
              onTouchEnd={() => setOpenModalDeleteService(false)}
              variant='contained'
              color='error'
              sx={{ width: '100%' }}
            >
              No
            </Button>
          </Box>
          <IconButton
            style={{
              position: 'absolute',
              top: '5px',
              right: '5px'
            }}
          >
            <X size={20} />
          </IconButton>
        </Box>
      </Modal>
    </BookingLayout>
  )
}

export default SummaryBookingPage
