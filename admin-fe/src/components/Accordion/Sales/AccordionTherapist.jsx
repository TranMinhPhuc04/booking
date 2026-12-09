import {
  Avatar,
  Box,
  Card,
  CardContent,
  IconButton,
  Stack,
  Typography,
  Menu,
  MenuItem,
} from '@mui/material';
import { ChevronDown } from 'feather-icons-react';
import { find, get, map } from 'lodash';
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
  addSelectedTimeSlot,
  removeSelectedTimeSlot,
  handleAddServiceGroup,
  handleRemoveServiceGroup,
} from '../../../store/reducers/booking.reducer';
import moment from 'moment';
import { removeItemListServiceBooking } from '../../../store/reducers/booking.reducer';
import { useLocation } from './../../../context/LocationContext';
import formatCurrency from '../../../utils/formatCurrency';
import { setSelectNewServiceBooking } from '../../../store/reducers/editServiceBooking.reducer';

const AccordionTherapist = ({
  listTherapist,
  isLater,
  handleAddNewServiceBooking,
  dataServiceGroup,
}) => {
  const dispatch = useDispatch();
  const { location } = useLocation();
  const { serviceBooking, updateItemListServiceBookingEdit } = useSelector(
    state => state.EditServiceBookingReducer
  );
  const {
    chooseDay: chooseDayReducer,
    listServiceBooking,
    selectedTimeSlots,
  } = useSelector(state => state.BookingReducer);
  const [expanded, setExpanded] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('all');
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

  // Auto open first service when therapist is expanded
  useEffect(() => {
    if (expanded && listTherapist.length > 0) {
      const currentTherapist = listTherapist.find(t => t.id === expanded);
      if (currentTherapist && currentTherapist.services && currentTherapist.services.length > 0) {
        // Only set if no service is currently selected
        if (!selectedServiceId) {
          setSelectedServiceId(currentTherapist.services[0].id);
        }
      }
    } else if (!expanded) {
      // Reset selectedServiceId when therapist is collapsed
      setSelectedServiceId(null);
    }
  }, [expanded, listTherapist]);

  const formatDuration = minutes => `${minutes} mins`;

  const calculateTimeSlots = (therapist, service, date) => {
    let existingBookings = [];
    try {
      existingBookings = JSON.parse(therapist.service_bookings || '[]');
    } catch (e) {
      existingBookings = [];
    }

    const normalizedBookings = existingBookings
      .filter(b => b.status_request !== 'Rejected' && b.status_request !== 'Expired')
      .map(b => ({
        ...b,
        therapist_id: therapist.id,
        from_time: b.from_time,
        to_time: b.to_time,
      }));

    // Parse working hours from business_hours for current date
    const currentDay = moment(date, 'YYYY-MM-DD').format('dddd');
    const currentDayData = location?.business_hours?.[currentDay];
    const hours = get(currentDayData, 'hours');
    const [fromTime, toTime] = String(hours)
      .split('-')
      .map(time => String(time).trim());
    const workStart = moment(fromTime, ['hh:mm A', 'HH:mm']);
    const workEnd = moment(toTime, ['hh:mm A', 'HH:mm']);

    // Kiểm tra nếu là ngày hiện tại
    const isToday = moment(date).isSame(moment(), 'day');
    let currentStartTime = workStart;

    if (isToday) {
      const now = moment();
      // Nếu thời gian hiện tại đã qua giờ bắt đầu làm việc, lấy thời gian hiện tại
      if (now.isAfter(workStart)) {
        // Làm tròn lên 15 phút gần nhất
        const minutes = now.minutes();
        const roundedMinutes = Math.ceil(minutes / 15) * 15;
        currentStartTime = now.clone().minutes(roundedMinutes).seconds(0);
      }
    }

    // Generate base time slots
    const timeSlots = [];
    const startTime = moment(currentStartTime);

    // Tính toán thời điểm cuối cùng có thể bắt đầu service
    const rawLastPossibleStart = moment(workEnd).subtract(service.duration, 'minutes');

    while (startTime.isSameOrBefore(rawLastPossibleStart)) {
      const time = startTime.format('HH:mm');
      let hasConflict = false;

      // Kiểm tra conflict với các booking từ BE
      normalizedBookings.forEach(booking => {
        const bookingDate = moment(booking.from_time).format('YYYY-MM-DD');
        if (bookingDate === date) {
          const bookingStart = moment(booking.from_time).format('HH:mm');

          // Chỉ kiểm tra thời điểm bắt đầu của booking
          if (time === bookingStart) {
            hasConflict = true;
          }
        }
      });

      // Chỉ thêm vào mảng nếu không có conflict và thời gian slot sau thời gian hiện tại
      if (!hasConflict) {
        timeSlots.push({
          time,
          isAvailable: true,
        });
      }

      startTime.add(15, 'minutes');
    }

    return timeSlots;
  };

  const checkTimeSlotAvailability = (therapistSlots, service, time, therapistId) => {
    const selectedSlots = selectedTimeSlots[therapistId]?.[chooseDayReducer] || {};

    // Kiểm tra xem slot có tồn tại và available không
    const slot = therapistSlots.find(s => s.time === time);
    if (!slot || !slot.isAvailable) return false;

    // Kiểm tra xem time slot có trùng với time slot đã chọn hay không
    for (const [selectedServiceId, selectedSlot] of Object.entries(selectedSlots)) {
      if (selectedServiceId === service.id) continue;

      // Chỉ kiểm tra xem thời gian có trùng nhau không
      if (selectedSlot.time === time) {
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
    const therapistSlots = calculateTimeSlots(therapist, service, chooseDayReducer);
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
        justifyContent="start"
        gap={2}
      >
        <Box
          sx={{
            width: 'calc(100% - 36px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            paddingRight: '24px',
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {filteredSlots.length > 0 ? (
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
                {filteredSlots.map(slot => {
                  const isAvailable = checkTimeSlotAvailability(
                    therapistSlots,
                    service,
                    slot.time,
                    therapist.id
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
                          dispatch(handleRemoveServiceGroup(dataServiceGroup.id));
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

                          if (!serviceBooking) {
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
                              service.is_complementary,
                              dataServiceGroup.id
                            );
                          } else {
                            dispatch(
                              setSelectNewServiceBooking({
                                therapist_id: therapist.id,
                                price: service.price,
                                from_time: fromTimeFormat,
                                to_time: `${chooseDayReducer} ${moment(slot.time, 'HH:mm')
                                  .add(service.duration, 'minutes')
                                  .format('HH:mm')}:00`,
                                service_name: service.name,
                                service_id: service.id,
                                deposit: service.deposit,
                                is_complementary: service.is_complementary,
                              })
                            );
                          }

                          dispatch(handleAddServiceGroup(dataServiceGroup.id));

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
                        transition: 'all 0.2s ease-in-out',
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

  const handleMenuClose = event => {
    event.stopPropagation();
    setAnchorEl(null);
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
      {/* Dropdown filter theo buổi - chỉ hiển thị khi có service được chọn */}
      <Box
        sx={{
          maxHeight: selectedServiceId ? '60px' : '0px',
          overflow: 'hidden',
          transition: 'max-height 0.3s ease-in-out, opacity 0.3s ease-in-out',
          opacity: selectedServiceId ? 1 : 0,
          transform: selectedServiceId ? 'translateY(0)' : 'translateY(-10px)',
        }}
      >
        {selectedServiceId && (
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
        )}
      </Box>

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
                }}
                onClick={() => {
                  const newExpanded =
                    expanded === get(therapist, 'id', '') ? null : get(therapist, 'id', '');
                  setExpanded(newExpanded);
                  // Reset selectedServiceId khi đóng therapist
                  if (!newExpanded) {
                    setSelectedServiceId(null);
                  }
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
                  <Box
                    sx={{
                      transform:
                        expanded === get(therapist, 'id', '') ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.3s ease-in-out',
                    }}
                  >
                    <ChevronDown size={20} />
                  </Box>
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
                  }}
                >
                  View Profile
                </MenuItem>
                <MenuItem
                  onClick={handleViewSchedule}
                  sx={{
                    py: 1,
                    px: 2,
                  }}
                >
                  View Schedule
                </MenuItem>
              </Menu>
              <Box
                sx={{
                  maxHeight: expanded === get(therapist, 'id', '') ? '3000px' : '0px',
                  overflow: 'hidden',
                  transition: 'max-height 0.4s ease-in-out, opacity 0.3s ease-in-out',
                  opacity: expanded === get(therapist, 'id', '') ? 1 : 0,
                }}
              >
                {expanded === get(therapist, 'id', '') && (
                  <Box
                    sx={{
                      transform:
                        expanded === get(therapist, 'id', '')
                          ? 'translateY(0)'
                          : 'translateY(-20px)',
                      transition: 'transform 0.4s ease-in-out',
                    }}
                  >
                    <Stack spacing={2}>
                      {get(therapist, 'services', []).length > 0 ? (
                        map(get(therapist, 'services', []), service => {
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
                                  alignItems: 'center',
                                  width: '100%',
                                  paddingRight: '24px',
                                  cursor: 'pointer',
                                  transition: 'all 0.2s ease-in-out',
                                  borderRadius: '8px',
                                  padding: '8px',
                                  backgroundColor:
                                    selectedServiceId === service.id
                                      ? 'rgba(243, 111, 64, 0.1)'
                                      : 'transparent',
                                }}
                                onClick={() => {
                                  setSelectedServiceId(
                                    selectedServiceId === service.id ? null : service.id
                                  );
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
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                  {/* Arrow for service expansion */}
                                  <Box
                                    sx={{
                                      transform:
                                        selectedServiceId === service.id
                                          ? 'rotate(180deg)'
                                          : 'rotate(0deg)',
                                      transition: 'transform 0.3s ease-in-out',
                                    }}
                                  >
                                    <ChevronDown size={16} color="#666" />
                                  </Box>
                                </Box>
                              </Box>
                              <Box
                                sx={{
                                  p: 0,
                                  m: 0,
                                  width: '100%',
                                  maxHeight: selectedServiceId === service.id ? '2000px' : '0px',
                                  overflow: 'hidden',
                                  transition:
                                    'max-height 0.3s ease-in-out, opacity 0.3s ease-in-out',
                                  opacity: selectedServiceId === service.id ? 1 : 0,
                                }}
                              >
                                {selectedServiceId === service.id && (
                                  <Box
                                    sx={{
                                      display: 'flex',
                                      gap: '12px',
                                      transform:
                                        selectedServiceId === service.id
                                          ? 'translateY(0)'
                                          : 'translateY(-10px)',
                                      transition: 'transform 0.3s ease-in-out',
                                      position: 'relative',
                                    }}
                                  >
                                    {renderTimeSlotForTherapist(therapist, service)}

                                    {/* More button positioned at bottom right */}
                                    <Box
                                      sx={{
                                        position: 'absolute',
                                        top: '0px',
                                        right: '8px',
                                        zIndex: 1,
                                      }}
                                    >
                                      <IconButton
                                        sx={{
                                          padding: 0,
                                          width: '30px',
                                          height: '30px',
                                          borderRadius: '5px',
                                          border: '1px solid #AEAEB2',
                                          backgroundColor: 'white',
                                          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                                        }}
                                        onClick={e => {
                                          e.stopPropagation();
                                          if (isLater) {
                                            dispatch(
                                              setTabIndexLayoutBookingLater(
                                                'select-date-calendar'
                                              )
                                            );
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
                                )}
                              </Box>
                            </Stack>
                          );
                        })
                      ) : (
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            padding: '20px',
                            color: '#8E8E93',
                          }}
                        >
                          <Typography variant="body2">
                            No services available for this therapist
                          </Typography>
                        </Box>
                      )}
                    </Stack>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        );
      })}
    </Box>
  );
};

export default AccordionTherapist;
