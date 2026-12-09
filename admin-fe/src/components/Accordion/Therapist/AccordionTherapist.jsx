import {
  Avatar,
  Box,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  Stack,
  Typography,
  Menu,
  MenuItem,
} from '@mui/material';
import { ChevronDown, ChevronUp } from 'feather-icons-react';
import { eq, find, get, isEmpty, map } from 'lodash';
import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import moment from 'moment-timezone';
import {
  CustomCheckbox,
  normalTypographyStyle,
  secondTypographyStyle,
  thirdTypographyStyle,
} from '../../Modal/ModalAddInstantBooking/style';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { useDispatch } from 'react-redux';
import { setTabIndexLayoutBookingLater } from '../../../store/reducers/therapistBooking.reducer';
import {
  setTabIndexAddBookingSlot,
  setSelectedService,
  setListTherapistByServiceGroupId,
  setListServiceBooking,
  addSelectedTimeSlot,
  removeSelectedTimeSlot,
} from '../../../store/reducers/booking.reducer';
import { removeItemListServiceBooking } from '../../../store/reducers/booking.reducer';
import { RosterServices } from '../../../services';
import { commonSettings } from '../../../utils/settings';
import formatCurrency from '../../../utils/formatCurrency';

const AccordionTherapist = ({ listTherapist, isLater, handleAddNewServiceBooking }) => {
  const dispatch = useDispatch();

  const {
    appointmentTime,
    chooseDay: chooseDayReducer,
    listServiceBooking,
    therapistTimeSlots,
    selectedTimeSlots,
    tabIndexAddBookingSlot,
  } = useSelector(state => state.BookingReducer);
  const [expanded, setExpanded] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedTherapist, setSelectedTherapist] = useState(null);

  // State filter buổi, mặc định 'all'. Developer có thể setSelectedPeriod ở nơi khác hoặc truyền prop nếu muốn.
  const [selectedPeriod, setSelectedPeriod] = useState('all'); // 'all', 'morning', 'afternoon', 'evening'

  const hours = commonSettings.getStorage('hours');

  // Load expanded state from localStorage on mount
  useEffect(() => {
    const savedExpanded = localStorage.getItem('accordionTherapistExpand');
    if (savedExpanded) {
      setExpanded(savedExpanded);
    }
  }, []);

  // Save expanded state to localStorage when it changes
  useEffect(() => {
    if (expanded) {
      localStorage.setItem('accordionTherapistExpand', expanded);
    } else {
      localStorage.removeItem('accordionTherapistExpand');
    }
  }, [expanded]);

  const isServiceChecked = (therapistId, serviceId, selectedServices) =>
    !!find(
      selectedServices,
      item =>
        get(item, 'therapistId', '') === therapistId && get(item, 'serviceId', '') === serviceId
    );

  const userTz = moment.tz.guess();
  const formatDuration = minutes => `${minutes} mins`;
  const formatPrice = price => `$`;

  const handleSelectServiceNamed = (therapist, service, label) => {
    if (listServiceBooking.length === 0) {
      dispatch(
        toggleServiceItem({
          therapistId: get(therapist, 'id', ''),
          therapistName: get(therapist, 'name', ''),
          isAnyProfessional: false,
          serviceId: get(service, 'id', ''),
          serviceName: get(service, 'name', ''),
          servicePrice: get(service, 'price', 0),
          serviceDuration: Number(get(service, 'duration', 0)),
          label: label,
        })
      );
    }
    // Reset the disabled state of all timeslots
    setExpanded(null);
  };

  const getTimeSlots = (therapist, service, chooseDay) => {
    const availability = get(therapist, 'availability', []);
    const todayAvailability = find(availability, item => {
      return item.date === chooseDay;
    });

    if (!todayAvailability || isEmpty(get(todayAvailability, 'hours'))) {
      return [];
    }

    if (todayAvailability.hours?.status === 'cancel') {
      return [];
    }

    // Parse service_bookings từ backend
    let existingBookings = [];
    try {
      existingBookings = JSON.parse(therapist.service_bookings || '[]');
    } catch (e) {
      existingBookings = [];
    }
    // Chuẩn hóa booking từ backend để có therapist_id, service_id
    const normalizedExistingBookings = existingBookings
      .filter(
        b => b.status_request !== 'Rejected' && b.status_request !== 'WaitingPayment' // Thêm điều kiện này
      ) // Filter out rejected bookings
      .map(b => ({
        ...b,
        status_request: b.status_request,
        therapist_id: therapist.id,
        service_id: b.service_id,
        from_time: b.from_time,
        to_time: b.to_time,
      }));
    // Parse hours string (e.g., "09:00 AM - 06:00 PM")
    const [fromTime, toTime] = hours.split('-').map(time => time.trim());
    const from = moment(fromTime, 'hh:mm A');
    const to = moment(toTime, 'hh:mm A');
    const duration = Number.parseInt(get(service, 'duration', '0'), 10);
    // Get current time in the same timezone
    const currentTime = moment().tz(userTz);
    const currentTimeFormatted = currentTime.format('HH:mm');
    const isToday = moment(chooseDay).isSame(moment(), 'day');

    // Generate all slots from start to end
    const allSlots = [];
    const cursor = from.clone();
    const step = 15; // Step 15 phút

    while (cursor.isSameOrBefore(to)) {
      const time = cursor.format('HH:mm');
      const timePlusDuration = moment(time, 'HH:mm').add(duration, 'minutes').format('HH:mm');

      // Check if the end time exceeds the 'to' time
      const endTime = moment(timePlusDuration, 'HH:mm');
      const toTimeMoment = moment(to.format('HH:mm'), 'HH:mm');
      if (endTime.isAfter(toTimeMoment)) {
        break; // Stop adding slots if end time exceeds 'to' time
      }

      // Check if slot is disabled (conflict with backend bookings)
      const isOverlapping = normalizedExistingBookings.some(item => {
        const itemDate = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('YYYY-MM-DD');
        const currentDate = moment(chooseDay).format('YYYY-MM-DD');
        const itemFromTime = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('HH:mm');
        const itemToTime = moment(item.to_time, 'YYYY-MM-DD HH:mm:ss').format('HH:mm');

        // Kiểm tra cùng ngày và cùng therapist
        if (itemDate !== currentDate || item.therapist_id !== therapist.id) return false;

        // Kiểm tra overlap
        const slotStart = moment(time, 'HH:mm');
        const slotEnd = moment(timePlusDuration, 'HH:mm');
        const bookingStart = moment(itemFromTime, 'HH:mm');
        const bookingEnd = moment(itemToTime, 'HH:mm');

        return (
          (slotStart.isSameOrAfter(bookingStart) && slotStart.isBefore(bookingEnd)) ||
          (slotEnd.isAfter(bookingStart) && slotEnd.isSameOrBefore(bookingEnd)) ||
          (slotStart.isSameOrBefore(bookingStart) && slotEnd.isSameOrAfter(bookingEnd))
        );
      });

      // Check if this timeslot is already selected (checked)
      const existingBooking = find(listServiceBooking, item => {
        const itemDate = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('YYYY-MM-DD');
        const itemTime = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('HH:mm');
        const currentDate = moment(chooseDay).format('YYYY-MM-DD');
        return (
          itemDate === currentDate &&
          itemTime === time &&
          item.therapist_id === therapist.id &&
          item.service_id === service.id
        );
      });

      // Check if there's any booking at the same time
      const hasBookingAtSameTime = listServiceBooking.some(item => {
        const itemDate = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('YYYY-MM-DD');
        const itemTime = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('HH:mm');
        const currentDate = moment(chooseDay).format('YYYY-MM-DD');
        return itemDate === currentDate && itemTime === time;
      });

      // Check if the timeslot is in the past (only for today)
      const isPastTime =
        isToday && moment(time, 'HH:mm').isBefore(moment(currentTimeFormatted, 'HH:mm'));

      // Chỉ thêm time slot nếu không bị overlap với backend bookings và không phải thời gian đã qua
      if (!isOverlapping && !isPastTime) {
        allSlots.push({
          time,
          timePlusDuration,
          label: `${moment(time, 'HH:mm').format('hh:mm A')} ${moment(chooseDay).format('D MMM YYYY')}`,
          isDisabled: hasBookingAtSameTime && !existingBooking, // Disable nếu có booking cùng giờ và không phải slot này
          isFromTimeSelected: !!existingBooking,
          existingBookingId: existingBooking?.idServiceBooking,
        });
      }

      // Tăng cursor lên 15 phút
      cursor.add(step, 'minutes');
    }

    return allSlots;
  };

  const checkTimeSlotAvailability = (therapistId, time, serviceId, duration) => {
    const therapistSlots = therapistTimeSlots[therapistId]?.[chooseDayReducer]?.timeSlots || [];
    const selectedSlots = selectedTimeSlots[therapistId]?.[chooseDayReducer] || {};

    // Kiểm tra xem slot có tồn tại và available không
    const slot = therapistSlots.find(s => s.time === time);
    if (!slot || !slot.isAvailable) return false;

    // Kiểm tra conflict với các service đã chọn
    for (const [selectedServiceId, selectedSlot] of Object.entries(selectedSlots)) {
      if (selectedServiceId === serviceId) continue;

      const selectedStart = moment(selectedSlot.time, 'HH:mm');
      const selectedEnd = moment(selectedSlot.time, 'HH:mm').add(selectedSlot.duration, 'minutes');
      const newSlotStart = moment(time, 'HH:mm');
      const newSlotEnd = moment(time, 'HH:mm').add(duration, 'minutes');

      if (
        (newSlotStart.isSameOrAfter(selectedStart) && newSlotStart.isBefore(selectedEnd)) ||
        (newSlotEnd.isAfter(selectedStart) && newSlotEnd.isSameOrBefore(selectedEnd)) ||
        (newSlotStart.isSameOrBefore(selectedStart) && newSlotEnd.isSameOrAfter(selectedEnd))
      ) {
        return false;
      }
    }

    return true;
  };

  // Hàm xác định buổi từ time
  const getPeriod = time => {
    const hour = Number.parseInt(time.split(':')[0], 10);
    if (hour >= 6 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour <= 20) return 'evening';
    return '';
  };

  const renderTimeSlotForTherapist = (therapist, service) => {
    const therapistSlots = therapistTimeSlots[therapist.id]?.[chooseDayReducer]?.timeSlots || [];
    // Lọc theo buổi nếu có chọn
    const filteredSlots =
      selectedPeriod === 'all'
        ? therapistSlots
        : therapistSlots.filter(slot => getPeriod(slot.time) === selectedPeriod);
    const selectedTimeSlot = find(listServiceBooking, item => {
      const itemDate = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('YYYY-MM-DD');
      const currentDate = moment(chooseDayReducer).format('YYYY-MM-DD');
      return (
        itemDate !== currentDate &&
        item.therapist_id === therapist.id &&
        item.service_id === service.id &&
        item.status_request !== 'Unidentified'
      );
    });

    return (
      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        width={'100%'}
        justifyContent="end"
        gap={2}
      >
        <Box
          sx={{
            width: 'calc(100% - 36px)',
            display: 'flex',
            justifyContent: 'space-between',
            paddingRight: '24px',
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1 }}>
            {filteredSlots.length > 0 ? (
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
                {filteredSlots.map(slot => {
                  const isAvailable = checkTimeSlotAvailability(
                    therapist.id,
                    slot.time,
                    service.id,
                    service.duration
                  );
                  const isSelected =
                    selectedTimeSlots[therapist.id]?.[chooseDayReducer]?.[service.id]?.time ===
                    slot.time;

                  return (
                    <Box
                      key={slot.time}
                      onClick={() => {
                        if (!isAvailable && !isSelected) return;

                        if (isSelected) {
                          dispatch(
                            removeSelectedTimeSlot({
                              therapistId: therapist.id,
                              date: chooseDayReducer,
                              serviceId: service.id,
                            })
                          );
                          const existingBooking = listServiceBooking.find(
                            item =>
                              item.therapist_id === therapist.id && item.service_id === service.id
                          );
                          if (existingBooking) {
                            dispatch(
                              removeItemListServiceBooking(existingBooking.idServiceBooking)
                            );
                          }
                        } else {
                          const existingBooking = listServiceBooking.find(
                            item =>
                              item.therapist_id === therapist.id && item.service_id === service.id
                          );
                          if (existingBooking) {
                            dispatch(
                              removeItemListServiceBooking(existingBooking.idServiceBooking)
                            );
                            dispatch(
                              removeSelectedTimeSlot({
                                therapistId: therapist.id,
                                date: moment(existingBooking.from_time).format('YYYY-MM-DD'),
                                serviceId: service.id,
                              })
                            );
                          }

                          const fromTimeFormat = `${chooseDayReducer} ${slot.time}:00`;
                          const toTimeFormat = moment(fromTimeFormat)
                            .add(get(service, 'duration', 60), 'minutes')
                            .format('YYYY-MM-DD HH:mm:ss');

                          handleAddNewServiceBooking(
                            therapist.id,
                            service.price,
                            slot.time,
                            moment(slot.time, 'HH:mm')
                              .add(service.duration, 'minutes')
                              .format('HH:mm'),
                            'Approved',
                            service.name,
                            service.id,
                            service.deposit,
                            service.is_complementary
                          );

                          dispatch(
                            addSelectedTimeSlot({
                              therapistId: therapist.id,
                              date: chooseDayReducer,
                              serviceId: service.id,
                              time: slot.time,
                              duration: service.duration,
                            })
                          );
                        }
                      }}
                      sx={{
                        padding: '2px 9px',
                        borderRadius: '5px',
                        border: '1px solid #D1D1D6',
                        borderColor: isSelected ? '#F05123' : isAvailable ? 'black' : '#D1D1D6',
                        cursor: isAvailable || isSelected ? 'pointer' : 'not-allowed',
                        opacity: isAvailable || isSelected ? 1 : 0.5,
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{ fontSize: '11px', fontWeight: 500, textAlign: 'center' }}
                      >
                        {moment(slot.time, 'HH:mm').format('hh:mm A')}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ display: 'block', fontSize: '8px', textAlign: 'center' }}
                      >
                        {moment(chooseDayReducer).format('DD MMM YYYY')}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  height: '100%',
                }}
              >
                <Typography sx={{ ...normalTypographyStyle, fontWeight: '500' }}>
                  No time slots available
                </Typography>
              </Box>
            )}
            {/* Render selected time slot */}
            {selectedTimeSlot && selectedTimeSlot.status_request !== 'Undentified' ? (
              <Box
                sx={{
                  width: 'calc(100% - 36px)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingRight: '24px',
                }}
              >
                <Box
                  onClick={() => {
                    dispatch(removeItemListServiceBooking(selectedTimeSlot.idServiceBooking));
                  }}
                  sx={{
                    padding: '2px 9px',
                    borderRadius: '5px',
                    border: '1px solid #D1D1D6',
                    borderColor: '#F05123',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    opacity: 1,
                    width: 'fit-content',
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ fontSize: '11px', fontWeight: 500, textAlign: 'center' }}
                  >
                    {moment(selectedTimeSlot.from_time, 'YYYY-MM-DD HH:mm:ss').format('hh:mm A')}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ display: 'block', fontSize: '8px', textAlign: 'center' }}
                  >
                    {moment(selectedTimeSlot.from_time, 'YYYY-MM-DD HH:mm:ss').format(
                      'DD MMM YYYY'
                    )}
                  </Typography>
                </Box>
              </Box>
            ) : selectedTimeSlot && selectedTimeSlot.status_request === 'Undentified' ? (
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingRight: '24px',
                }}
              >
                <Box
                  onClick={() => {
                    dispatch(removeItemListServiceBooking(selectedTimeSlot.idServiceBooking));
                  }}
                  sx={{
                    padding: '2px 9px',
                    borderRadius: '5px',
                    border: '1px solid #D1D1D6',
                    borderColor: '#F05123',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    opacity: 1,
                    width: '100%',
                  }}
                >
                  Schedule is not confirmed
                </Box>
              </Box>
            ) : null}
          </Box>
        </Box>
      </Stack>
    );
  };

  const handleMenuOpen = (event, therapist) => {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    setSelectedTherapist(therapist);
  };

  const handleMenuClose = event => {
    event.stopPropagation();
    setAnchorEl(null);
    setSelectedTherapist(null);
  };

  const handleViewProfile = event => {
    event.stopPropagation();
    // TODO: Implement view profile functionality
    handleMenuClose(event);
  };

  const handleViewSchedule = event => {
    event.stopPropagation();
    // TODO: Implement view schedule functionality
    handleMenuClose(event);
  };

  // if (!listTherapist || !listTherapist.length) {
  //   return (
  //     <Box sx={{ marginTop: '22px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
  //       <CircularProgress />
  //     </Box>
  //   );
  // }

  return (
    <Box sx={{ marginTop: '22px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Dropdown filter by period */}
      <select
        value={selectedPeriod}
        onChange={e => setSelectedPeriod(e.target.value)}
        className="block w-40 mb-4 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-200 transition hover:border-orange-400 hover:shadow-md outline-none"
        aria-label="Filter by period"
        tabIndex={0}
      >
        <option value="all">All</option>
        <option value="morning">Morning</option>
        <option value="afternoon">Afternoon</option>
        <option value="evening">Evening</option>
      </select>
      {listTherapist.map(therapist => {
        const findAvailability = find(
          get(therapist, 'availability', []),
          item => item.date === chooseDayReducer
        );

        if (!findAvailability) {
          return null;
        }
        if (findAvailability.hours[0]?.status === 'cancel') {
          return null;
        }
        return (
          <Card key={get(therapist, 'id', '')} variant="outlined" sx={{ border: 'none' }}>
            <CardContent
              sx={{
                padding: '0 !important',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{
                  cursor: 'pointer',
                  px: 2,
                  py: 1,
                  '&:hover': {
                    bgcolor: 'rgba(0, 0, 0, 0.04)',
                  },
                }}
                onClick={() => {
                  setExpanded(
                    expanded === get(therapist, 'id', '') ? null : get(therapist, 'id', '')
                  );
                }}
              >
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Avatar
                    src={
                      get(therapist, 'avatar')
                        ? get(therapist, 'avatar')
                        : 'https://avatar.iran.liara.run/public/girl'
                    }
                    sx={{ width: 48, height: 48, background: 'rgba(246, 140, 70, 0.8)' }}
                  />

                  <Box>
                    <Typography sx={{ ...normalTypographyStyle, fontWeight: '500' }}>
                      {get(therapist, 'name', '')}
                    </Typography>

                    <Typography sx={{ ...secondTypographyStyle, color: '#8E8E93' }}>
                      {get(therapist, 'specialty', '')}
                    </Typography>
                  </Box>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={2}>
                  {expanded === get(therapist, 'id', '') ? (
                    <ChevronUp size={20} />
                  ) : (
                    <ChevronDown size={20} />
                  )}
                </Stack>
              </Stack>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                onClick={e => e.stopPropagation()}
                PaperProps={{
                  sx: {
                    minWidth: 180,
                    boxShadow: '0px 2px 10px rgba(0,0,0,0.1)',
                    mt: 1,
                  },
                }}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'right',
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'right',
                }}
              >
                <MenuItem
                  onClick={handleViewProfile}
                  sx={{
                    py: 1,
                    px: 2,
                    '&:hover': {
                      bgcolor: 'rgba(0, 0, 0, 0.04)',
                    },
                  }}
                >
                  View Profile
                </MenuItem>
                <MenuItem
                  onClick={handleViewSchedule}
                  sx={{
                    py: 1,
                    px: 2,
                    '&:hover': {
                      bgcolor: 'rgba(0, 0, 0, 0.04)',
                    },
                  }}
                >
                  View Schedule
                </MenuItem>
              </Menu>
              {expanded === get(therapist, 'id', '') && (
                <Box sx={{}}>
                  <Stack spacing={2}>
                    {map(get(therapist, 'services'), service => {
                      // check kiểm tra trong listServiceBooking có service_id trùng với service.id không
                      const isServiceSelected = find(
                        listServiceBooking,
                        item => item.service_id === service.id
                      );
                      const disabledSrv = false;
                      return (
                        <Stack
                          key={get(service, 'id', '')}
                          direction="column"
                          alignItems="start"
                          spacing={1}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              width: '100%',
                              paddingRight: '24px',
                            }}
                          >
                            <Box
                              sx={{
                                padding: '0 12px',
                                height: '48px',
                                display: 'flex',
                                gap: '12px',
                              }}
                            >
                              <CustomCheckbox
                                // checked={checked}
                                disabled={disabledSrv}
                                checked={!!isServiceSelected}
                                sx={{
                                  '&.MuiButtonBase-root': {
                                    padding: '0px !important',
                                  },
                                }}
                                // onClick={() => handleSelectServiceNamed(therapist, service)}
                                // sx={{ borderColor: theme.palette.customColors.neutralMain }}
                              />
                              <Box
                                sx={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'center',
                                }}
                              >
                                <Typography sx={secondTypographyStyle}>
                                  {get(service, 'name', '')}
                                </Typography>
                                <Typography sx={{ thirdTypographyStyle, color: '#8E8E93' }}>
                                  {formatDuration(get(service, 'duration', ''))} -{' '}
                                  {formatCurrency(get(service, 'price', 0))}
                                </Typography>
                              </Box>
                            </Box>
                            <Box>
                              <IconButton
                                sx={{
                                  padding: 0,
                                  width: '30px',
                                  height: '30px',
                                  borderRadius: '5px',
                                  border: '1px solid #AEAEB2',
                                }}
                                onClick={() => {
                                  if (isLater) {
                                    dispatch(setTabIndexLayoutBookingLater('select-date-calendar'));
                                  } else {
                                    dispatch(setTabIndexAddBookingSlot(2));
                                  }
                                  dispatch(
                                    setSelectedService({
                                      therapist_id: therapist.id,
                                      service_id: service.id,
                                      price: service.price,
                                      service_name: service.name,
                                      duration: service.duration,
                                      service_bookings: therapist.service_bookings,
                                      deposit: service.deposit,
                                    })
                                  );
                                }}
                              >
                                <MoreHorizIcon />
                              </IconButton>
                            </Box>
                          </Box>
                          <Box
                            sx={{
                              p: 0,
                              m: 0,
                              width: '100%',
                            }}
                          >
                            {renderTimeSlotForTherapist(therapist, service)}
                          </Box>
                        </Stack>
                      );
                    })}
                  </Stack>
                </Box>
              )}
            </CardContent>
          </Card>
        );
      })}
    </Box>
  );
};

export default AccordionTherapist;
