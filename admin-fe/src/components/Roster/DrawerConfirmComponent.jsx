import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Container,
  Divider,
  IconButton,
  Stack,
  SwipeableDrawer,
  TextField,
  Typography,
} from '@mui/material';
import FeatherIcon, { Calendar, Clock, Mail, Phone } from 'feather-icons-react';
import { DrawerComponent } from '../../components';
import { SelectDate } from '../../pages/RosterCalendar/Children';
import moment from 'moment';
import { filter, find, get, isNil, map, reduce } from 'lodash';
import RosterServices, { convertBookingDataFromBooking } from '../../services/Rosters.services';
import { AntSwitch, StyledBox } from './styles';
import { calculateSummary } from './bookingDefauft';
import BadgeStatusRequest from '../Badge/BadgeStatusRequest';

const DrawerConfirmComponent = ({
  setConfirmDrawer,
  confirmDrawer,
  notificationRef,
  bookingData,
  handleGetDetailBooking,
  selectedEvent,
}) => {
  const { id: booking_id, location_id, service_bookings, booking_code } = bookingData.booking;
  const { booking, service_bookings_checked, service_details } = bookingData;
  const [selectedDate, setSelectedDate] = useState(moment());
  const [selectedTime, setSelectedTime] = useState(null);
  const [checked, setChecked] = useState(true);
  const [listFirstTherapist, setListFirstTherapist] = useState();
  const [openDrawer, setOpenDrawer] = useState(false);
  const [listService, setlistService] = useState();
  useEffect(() => {
    if (bookingData) {
      const serviceDetail = get(bookingData, 'service_details');
      const newListService = filter(
        serviceDetail,
        service =>
          get(service, 'therapist_id') === service_bookings_checked.therapist_id &&
          service_bookings_checked.status_request === get(service, 'status_request')
      );
      const remainingServices = filter(serviceDetail, service => !newListService.includes(service));
      setListFirstTherapist(remainingServices);
      setlistService(newListService);
    }
  }, [bookingData]);

  const toggleCalendarDrawer =
    (newOpen = !openDrawer) =>
      () => {
        setOpenDrawer(newOpen);
      };
  const summary = calculateSummary(listFirstTherapist, booking);
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setChecked(service_bookings_checked.status_request === 'Approved');
  }, [booking]);

  const handleUpdateTime = async () => {
    const listTherapists = [
      ...listFirstTherapist,
      ...map(listService, service => {
        const fromTime = moment(
          `${selectedDate.format('YYYY-MM-DD')} ${selectedTime}`,
          'YYYY-MM-DD HH:mm'
        ).format('YYYY-MM-DD HH:mm:ss');

        const toTime = moment(fromTime, 'YYYY-MM-DD HH:mm:ss')
          .add(service.service.duration, 'minutes')
          .format('YYYY-MM-DD HH:mm:ss');
        const newService = {
          therapist_id: service.therapist_id,
          service_id: service.service_id,
          price: service.price,
          from_time: fromTime,
          to_time: toTime,
          status_request: service.status_request,
          status: service.status,
        };
        return newService;
      }),
    ];

    return await onUpdateBooking({ therapists: listTherapists });
  };
  // const handleChangeCancelReason = async (event) => {
  //   setCancelReason(event.target.value);
  //   const newListTherapist = map(service_details, (service) => {
  //     return {
  //       therapist_id: service.therapist_id,
  //       service_id: service.service_id,
  //       price: service.price,
  //       from_time: service.from_time,
  //       to_time: service.to_time,
  //       status_request:
  //         selectedEvent.service_bookings.service_booking_id === service.id
  //           ? 'Rejected'
  //           : service.status_request,
  //       status:
  //         selectedEvent.service_bookings.service_booking_id === service.id
  //           ? 'Cancel'
  //           : service.status,
  //       booking_note: service.booking_note,
  //       cancel_reason: event.target.value,
  //       service_booking_id: service.id,
  //     };
  //   });

  //   return await onUpdateBooking(
  //     { therapists: newListTherapist },
  //     service_bookings_checked.service_booking_id
  //   );
  // };

  const onUpdateBooking = async (request = null, service_booking_id = null) => {
    try {
      const response = await RosterServices.confirmBooking(
        booking_id,
        convertBookingDataFromBooking({ ...booking, ...request })
      );
      if (response.message === 'booking update success') {
        notificationRef.current.showNotification(response.message, 'success');
        const newServiceBookingsChecked = find(response.data.booking.service_bookings, service => {
          return service.id === selectedEvent.service_bookings.service_booking_id;
        });
        handleGetDetailBooking(newServiceBookingsChecked);
        return;
      }
      notificationRef.current.showNotification(response.message, 'error');
    } catch (error) {
      console.log(error);
    }
  };
  const handleConfirm = async event => {
    setChecked(event.target.checked);
    const approvedOrPending = event.target.checked ? 'Approved' : 'Pending';
    const newListTherapist = map(service_details, service => {
      return {
        therapist_id: service.therapist_id,
        service_id: service.service_id,
        price: service.price,
        from_time: service.from_time,
        to_time: service.to_time,
        status_request:
          selectedEvent.service_bookings.service_booking_id === service.id
            ? approvedOrPending
            : service.status_request,
        service_booking_id: service.id,
      };
    });
    return await onUpdateBooking(
      { therapists: newListTherapist },
      selectedEvent.service_bookings.service_booking_id
    );
  };

  const toggleDrawer = open => event => {
    if (event.type === 'keydown' && (event.key === 'Tab' || event.key === 'Shift')) {
      return;
    }

    setConfirmDrawer(open);
  };
  const container = typeof window !== 'undefined' ? () => document.body : undefined;
  const earliestFromTime = reduce(
    listService,
    (earliest, current) => {
      const currentTime = moment(current.from_time, 'YYYY-MM-DD HH:mm:ss');
      return !earliest || currentTime.isBefore(earliest) ? currentTime : earliest;
    },
    null
  );

  const formattedDateTitle = earliestFromTime
    ? moment(earliestFromTime).format('h:mma, ddd, D MMM')
    : 'No Date Available';

  function caculateTotalMinutes(fromTime, toTime) {
    const from = moment(fromTime, 'YYYY-MM-DD HH:mm:ss');
    const to = moment(toTime, 'YYYY-MM-DD HH:mm:ss');
    const totalMinutes = to.diff(from, 'minutes');
    return totalMinutes;
  }
  const isCancel = service_bookings_checked.status_request === 'Rejected';
  const isApproved = service_bookings_checked.status_request === 'Approved';
  return (
    <>
      <SwipeableDrawer
        container={container}
        anchor={'bottom'}
        open={confirmDrawer}
        onClose={toggleDrawer(false)}
        onOpen={toggleDrawer(true)}
        keepMounted
        sx={{
          borderTopLeftRadius: 8,
          borderTopRightRadius: 8,
          '& .MuiDrawer-paper': {
            height: '80vh',
            maxHeight: '80vh',
            overflow: 'auto',
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
          },
        }}
      >
        <Container disableGutters>
          <StyledBox
            sx={{
              mb: 1,
              pb: 3,
            }}
          >
            <Box mx={1}>
              <Typography variant="h3" fontSize={16} gutterBottom sx={{ m: 0, p: 2, pl: 0 }}>
                {formattedDateTitle}
              </Typography>
              <IconButton
                aria-label="close"
                onClick={toggleDrawer(false)}
                sx={theme => ({
                  position: 'absolute',
                  right: 8,
                  top: 8,
                  color: theme.palette.grey[500],
                  backgroundColor: theme.palette.grey[200],
                  borderRadius: 50,
                })}
              >
                <FeatherIcon icon="x" />
              </IconButton>
            </Box>
            <Divider />
            <Box mx={1}>
              <Divider />
              <Box
                sx={{
                  border: '1px solid #8E8E93',
                  padding: '12px',
                  borderRadius: '12px',
                  marginTop: '12px',
                }}
              >
                <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
                  <>
                    <Typography variant="h4" fontSize={16}>
                      Confirmed:{' '}
                    </Typography>
                    <AntSwitch
                      sx={{ m: 1 }}
                      checked={checked}
                      onChange={handleConfirm}
                      inputProps={{ 'aria-label': 'controlled' }}
                    />
                  </>
                  {/* {isCancel && hasRole([ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.SALES]) && (
                  <IconButton
                    onClick={() => {
                      setConfirmDrawer(false);
                      setOpenModalNewBooking();
                      dispatch(
                        getAppointmentTime(get(selectedEvent, 'service_bookings.from_time'))
                      );
                    }}
                  >
                    <Calendar />
                  </IconButton>
                )} */}
                </Stack>

                <Stack
                  direction={'row'}
                  my={1}
                  justifyContent={'space-between'}
                  alignItems={'center'}
                >
                  <Box>
                    <Typography variant="h5" fontSize={14} fontWeight={'700'} color="#000000">
                      <Typography
                        fontSize={12}
                        fontWeight={400}
                        fontStyle={'italic'}
                        display={'inline'}
                      >
                        Customer:
                      </Typography>{' '}
                      {get(booking, 'first_name', '')} {get(booking, 'last_name', '')}
                    </Typography>
                    <Box width={'100%'} display={'flex'} gap={1} alignItems={'center'}>
                      <Typography
                        color="#000000"
                        variant="body1"
                        fontSize={12}
                        lineHeight={1.2}
                        display={'flex'}
                        alignItems={'center'}
                        gap={0.5}
                      >
                        <Phone size={11} /> {get(booking, 'phone', '')}
                      </Typography>
                      <Typography
                        color="#000000"
                        variant="body1"
                        fontSize={12}
                        lineHeight={1.2}
                        display={'flex'}
                        alignItems={'center'}
                        gap={0.5}
                      >
                        <Mail size={12} /> {get(booking, 'email', '')}
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
                <Box
                  sx={{
                    backgroundColor: !isCancel ? '#D9C3FF' : '#D1D1D6',
                    borderLeftWidth: '3px',
                    borderLeftStyle: 'solid',
                    borderLeftColor: !isCancel ? '#624C1B' : '#DA1E28',
                    padding: '8px 6px 12px 12px',
                    position: 'relative',
                  }}
                >
                  <Box position={'absolute'} top={10} right={5}>
                    {<BadgeStatusRequest status={service_bookings_checked.status_request} />}
                  </Box>

                  <Box display={'flex'} gap={1} alignItems={'center'}>
                    <Typography
                      color="#000000"
                      variant="body1"
                      fontWeight={'500'}
                      fontSize={12}
                      display={'flex'}
                      alignItems={'center'}
                      gap={0.5}
                    >
                      <Calendar size={11} />{' '}
                      {moment(get(selectedEvent, 'service_bookings.from_time')).format('hh:mm a')}
                      {/* {formatServiceTime(listFirstTherapist)} */}
                    </Typography>
                    <Typography
                      color="#000000"
                      variant="body1"
                      fontWeight={'500'}
                      fontSize={12}
                      display={'flex'}
                      alignItems={'center'}
                      gap={0.5}
                    >
                      {/* lấy thời gian from_time và to_time từ selectedEvent trỏ vào service_bookings */}
                      <Clock size={11} />
                      {caculateTotalMinutes(
                        get(selectedEvent, 'service_bookings.from_time'),
                        get(selectedEvent, 'service_bookings.to_time')
                      )}
                      m{/* {formatServiceTime(listFirstTherapist)} */}
                    </Typography>
                  </Box>
                  <Typography fontSize={14} fontWeight={500}>
                    {get(selectedEvent, 'service_bookings.service_name')}
                  </Typography>
                  <Typography fontSize={11} fontWeight={400} fontStyle={'italic'}>
                    with
                  </Typography>
                  <Typography variant="body1" fontWeight={'bold'}>
                    ${get(selectedEvent, 'service_bookings.price')}
                  </Typography>
                </Box>
                <Box
                  display={'flex'}
                  gap={1}
                  alignItems={'center'}
                  justifyContent={'center'}
                  mt={2}
                >
                  <Button
                    disabled={isApproved}
                    sx={{
                      minWidth: '132px',
                      borderColor: '#F05123',
                      borderWidth: '2px',
                      borderRadius: '10px',
                      fontWeight: '600',
                      fontSize: '16px',
                      color: '#000000',
                      '&.Mui-disabled': {
                        borderColor: '#F05123',
                        color: '#000000',
                        borderWidth: '2px',
                        opacity: '0.5',
                        cursor: 'not-allowed',
                      },
                    }}
                    variant="outlined"
                  >
                    Cancel booking
                  </Button>
                  <Button
                    disabled={isApproved}
                    sx={{
                      minWidth: '132px',
                      background: '#F36F40',
                      fontWeight: '600',
                      fontSize: '16px',
                      borderRadius: '10px',
                      color: 'white',
                      '&.Mui-disabled': {
                        background: '#F36F40',
                        color: 'white',
                        borderWidth: '2px',
                        opacity: '0.5',
                        cursor: 'not-allowed',
                      },
                    }}
                    variant="contained"
                  >
                    Assign to
                  </Button>
                </Box>
              </Box>
              {!isCancel ? (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="h4" fontSize={16} fontWeight={600} gutterBottom>
                    Customer note
                  </Typography>
                  <TextField
                    fullWidth
                    id="booking-notes-multiline-static"
                    multiline
                    placeholder="No booking note."
                    rows={3}
                    disabled
                    name="notes"
                    value={get(booking, 'booking_note', '')}
                    sx={{
                      '& .MuiInputBase-root': {
                        borderRadius: '10px',
                      },
                    }}
                  />
                  <Typography
                    variant="h4"
                    fontSize={16}
                    fontWeight={600}
                    gutterBottom
                    marginTop={2}
                  >
                    Add comments
                  </Typography>
                  <TextField
                    fullWidth
                    id="booking-notes-multiline-static"
                    multiline
                    placeholder="No booking note."
                    rows={3}
                    disabled
                    name="notes"
                    value={get(booking, 'booking_note', '')}
                    sx={{
                      '& .MuiInputBase-root': {
                        borderRadius: '10px',
                      },
                    }}
                  />

                  <>
                    {/* {hasRole([ROLES.ADMIN, ROLES.SUPER_ADMIN]) && (
                      <>
                        <Typography
                          variant="h4"
                          gutterBottom
                          color="#F36F40"
                          marginTop={5}
                          fontSize={14}
                          fontWeight={500}
                        >
                          Cancel booking:
                        </Typography>
                        <FormControl fullWidth>
                          <Select
                            id="cancel"
                            displayEmpty
                            value={cancelReason}
                            onChange={handleChangeCancelReason}
                            aria-placeholder="Choose Reason"
                            renderValue={(selected) => {
                              if (!selected) {
                                return <>Choose Reason</>;
                              }

                              return selected;
                            }}
                            MenuProps={MenuProps}
                            inputProps={{ 'aria-label': 'Without label' }}
                          >
                            {map(typeCancel, (cancel, index) => (
                              <MenuItem key={index} value={get(cancel, 'value', '')}>
                                {get(cancel, 'label', '')}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </>
                    )} */}
                    {/* <Divider sx={{ my: 2 }} /> */}
                  </>
                </>
              ) : (
                <></>
              )}
            </Box>
            {service_details.length - 1 > 0 && (
              <Box
                mx={1}
                my={2}
                sx={{
                  background: 'rgb(246, 139, 70,0.2)',
                  padding: '12px',
                  borderRadius: '12px',
                  border: '1px solid #D4D4D4',
                }}
              >
                <Typography fontSize={14} fontWeight={600}>
                  Booking ID:{' '}
                  <Typography color="#F05123" fontWeight={600} display={'inline'}>
                    {booking_code}
                  </Typography>
                </Typography>
                <Typography fontSize={12} fontWeight={400} fontStyle={'italic'} mb={2}>
                  created by{' '}
                  {isNil(bookingData?.created_by?.name)
                    ? 'Customer'
                    : bookingData?.created_by?.name}
                </Typography>
                <Typography mb={2} variant="h4" fontSize={14} fontWeight={600}>
                  {service_bookings.length - 1} more services in the same booking:
                </Typography>
                {service_details
                  .filter(item => item.id !== service_bookings_checked.service_booking_id)
                  .map((item, index) => {
                    const isCancel = item.status_request === 'Rejected';
                    return (
                      <>
                        <Box
                          sx={{
                            backgroundColor: isCancel ? '#D1D1D6' : '#D9C3FF',
                            borderLeftWidth: '3px',
                            borderLeftStyle: 'solid',
                            borderLeftColor: !isCancel ? '#624C1B' : '#DA1E28',
                            padding: '8px 6px 12px 12px',
                            position: 'relative',
                            minHeight: '85px',
                          }}
                          mb={2}
                        >
                          <Box position={'absolute'} top={5} right={5}>
                            {<BadgeStatusRequest status={item.status_request} />}
                          </Box>
                          <Box position={'absolute'} bottom={5} right={5}>
                            <Button
                              variant="contained"
                              sx={{
                                minWidth: '35px',
                                background: '#F36F40',
                                fontWeight: '600',
                                fontSize: '14px',
                                borderRadius: '10px',
                                color: 'white',
                              }}
                            >
                              View
                            </Button>
                          </Box>

                          <Box display={'flex'} gap={1} alignItems={'center'}>
                            <Typography
                              color="#000000"
                              variant="body1"
                              fontWeight={'500'}
                              fontSize={12}
                              display={'flex'}
                              alignItems={'center'}
                              gap={0.5}
                            >
                              <Calendar size={11} /> {moment(item.from_time).format('hh:mma')} -{' '}
                              {moment(item.to_time).format('hh:mma')}
                            </Typography>
                            <Typography
                              color="#000000"
                              variant="body1"
                              fontWeight={'500'}
                              fontSize={12}
                              display={'flex'}
                              alignItems={'center'}
                              gap={0.5}
                            >
                              {/* lấy thời gian from_time và to_time từ selectedEvent trỏ vào service_bookings */}
                              <Clock size={11} />
                              {caculateTotalMinutes(item.from_time, item.to_time)}m
                              {/* {formatServiceTime(listFirstTherapist)} */}
                            </Typography>
                          </Box>
                          <Typography variant="body1" fontSize={11}>
                            {item.service_name}
                          </Typography>
                          <Typography variant="body1" fontWeight={'bold'}>
                            ${get(selectedEvent, 'service_bookings.price')}
                          </Typography>
                        </Box>
                      </>
                    );
                  })}
                <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                  <Typography fontSize={14} fontWeight={400}>
                    Total Amount
                  </Typography>
                  <Typography fontSize={14} fontWeight={400}>
                    {summary.total}
                  </Typography>
                </Box>
                <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                  <Typography fontSize={14} fontWeight={400}>
                    Deposit
                  </Typography>
                  <Typography fontSize={14} fontWeight={400}>
                    $0
                  </Typography>
                </Box>
                <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                  <Typography fontSize={14} fontWeight={600}>
                    Remaining:
                  </Typography>
                  <Typography fontSize={14} fontWeight={600}>
                    $850.00
                  </Typography>
                </Box>
              </Box>
            )}
          </StyledBox>
        </Container>
      </SwipeableDrawer>

      <DrawerComponent open={openDrawer} onClose={toggleCalendarDrawer}>
        {/* <SelectDate
          selectedTime={selectedTime}
          handleUpdateTime={handleUpdateTime}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          setSelectedTime={setSelectedTime}
          booking={booking}
          therapistId={therapist_id}
          onClose={toggleCalendarDrawer}
        /> */}

        <SelectDate
          selectedTime={selectedTime}
          handleUpdateTime={handleUpdateTime}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          setSelectedTime={setSelectedTime}
          booking={booking}
          therapistId={service_bookings_checked.therapist_id}
          onClose={toggleCalendarDrawer}
        />
      </DrawerComponent>
    </>
  );
};

export default DrawerConfirmComponent;
