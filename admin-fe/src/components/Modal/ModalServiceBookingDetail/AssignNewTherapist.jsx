import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
  IconButton,
  Typography,
  CircularProgress,
} from '@mui/material';
import React, { useState, useEffect, useMemo, useContext } from 'react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { find, get, map, filter } from 'lodash';
import moment from 'moment';
import { ArrowLeft } from 'feather-icons-react';
import { DateCalendar, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import { commonSettings } from '../../../utils/settings';
import { calendarStyle, primaryTypographyStyle } from '../ModalAddInstantBooking/style';
import { getDisabledDateSet } from '../../../utils/timeUtils';
import { Services } from '../../../services/Services.services';
import { LocationContext } from '../../../context/';
import { RosterServices, TherapistServices } from '../../../services';
import { useLocation } from '../../../context/LocationContext';

const AssignNewTherapist = ({
  serviceDetail, // Thêm serviceDetail prop
  fromTimeServiceBooking,
  setTabIndex,
  handleAssignNewTherapist,
  durationService, // Thêm durationService prop
}) => {
  const [expanded, setExpanded] = useState(null);
  const [selectUndentified, setSelectUndentified] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    const serviceDate = moment(fromTimeServiceBooking);
    const today = moment();

    // Nếu fromTimeServiceBooking là ngày quá khứ thì sử dụng ngày hiện tại
    return serviceDate.isBefore(today, 'day') ? today : serviceDate;
  });
  const [selectedTherapistTime, setSelectedTherapistTime] = useState(null);
  const [listTherapistAssign, setListTherapistAssign] = useState([]); // State riêng
  const { location } = useLocation(); // Lấy location từ context
  const [availabilityTime, setAvailabilityTime] = useState(null);

  // Function để disable các ngày dựa trên business_hours status
  const getDisabledDatesFromBusinessHours = businessHours => {
    const disabledDates = new Set();

    if (!businessHours) return disabledDates;

    // Lấy ngày hiện tại và 1 năm sau
    const startDate = moment().startOf('day');
    const endDate = moment().add(1, 'year').endOf('month');

    const currentDate = startDate.clone();

    while (currentDate.isSameOrBefore(endDate)) {
      const dayName = currentDate.format('dddd'); // Monday, Tuesday, etc.
      const dayConfig = businessHours[dayName];

      // Nếu ngày này có status 'off' hoặc không có config, disable ngày đó
      if (!dayConfig || dayConfig.status === 'off') {
        disabledDates.add(currentDate.format('YYYY-MM-DD'));
      }

      currentDate.add(1, 'day');
    }

    return disabledDates;
  };

  const disabledDate = getDisabledDatesFromBusinessHours(location?.business_hours);
  // Hàm map service_booking vào therapist data sử dụng lodash
  // const mapServiceBookingToTherapists = (therapists, serviceBookingData) => {
  //   // Filter các therapist có trong serviceBookingData và có availabilities[0] có data
  //   const filteredTherapists = filter(therapists, therapist => {
  //     const therapistServiceData = find(serviceBookingData, { id: therapist.id });
  //     // Kiểm tra nếu có availabilities và availabilities[0] có data
  //     if (
  //       therapistServiceData &&
  //       therapistServiceData.availabilities &&
  //       therapistServiceData.availabilities.length > 0
  //     ) {
  //       const firstAvailability = therapistServiceData.availabilities[0];
  //       return firstAvailability && firstAvailability.hours && firstAvailability.hours.length > 0;
  //     }

  //     return false;
  //   });

  //   // Map service_bookings và availabilities vào các therapist đã được filter
  //   return map(filteredTherapists, therapist => {
  //     // Tìm service booking data tương ứng với therapist
  //     const therapistServiceData = find(serviceBookingData, { id: therapist.id });

  //     // Thêm service_bookings và availabilities vào therapist
  //     return {
  //       ...therapist,
  //       service_bookings: get(therapistServiceData, 'service_bookings', []),
  //       availabilities: get(therapistServiceData, 'availabilities', []),
  //     };
  //   });
  // };
  // API call khi selectedDate thay đổi
  const handleGetTherapistByLocationAndService = async (locationId, date) => {
    try {
      // // Lấy dữ liệu therapist và service booking song song
      // const [therapists, serviceBookingData] = await Promise.all([
      //   TherapistServices.getListTherapist2(locationId, date, serviceDetail?.service?.id),
      //   RosterServices.getServiceBookingForTherapist(locationId, date, serviceDetail?.service?.id),
      // ]);

      const serviceBookingData = await RosterServices.getServiceBookingForTherapist(
        locationId,
        date,
        serviceDetail?.service?.id
      );
      // // Map service_booking vào therapist data
      // const mappedTherapists = mapServiceBookingToTherapists(
      //   therapists,
      //   serviceBookingData.data.data.data.data
      // );
      const data = serviceBookingData.data.data.data.data;

      setListTherapistAssign(data);
    } catch (error) {
      console.error('Error fetching therapist data:', error);
      setListTherapistAssign([]);
    }
  };

  // Gọi API mỗi khi selectedDate thay đổi
  useEffect(() => {
    if (location?.id && selectedDate && serviceDetail.service) {
      handleGetTherapistByLocationAndService(
        location.id,
        selectedDate.format('YYYY-MM-DD'),
        serviceDetail.service.id
      );
    }
  }, [selectedDate, location?.id, serviceDetail]);

  const calculateTimeSlots = (therapist, date) => {
    console.log(therapist, 'therapist');
    console.log(date, 'date');
    // Sử dụng dữ liệu service_bookings đã được map từ API
    const existingBookings = therapist.service_bookings || [];

    const normalizedBookings = existingBookings
      .filter(b => b.status_request !== 'Rejected' && b.status_request !== 'Expired')
      .map(b => ({
        ...b,
        therapist_id: therapist.id,
        from_time: b.from_time,
        to_time: b.to_time,
      }));

    // Get therapist availability for the selected date
    // const getAvailabilityDate = find(therapist.availability, item => {
    //   return item.date === moment(date).format('YYYY-MM-DD');
    // });
    if (therapist.availabilities[0]?.hours.length === 0) {
      return [];
    }

    // Lấy giờ làm việc theo business_hours của ngày đang chọn
    const currentDay = moment(date).format('dddd');
    const dailyConfig = location?.business_hours?.[currentDay];
    // Parse hours string (e.g., "09:00 AM - 06:00 PM")

    const [fromTime, toTime] = dailyConfig.hours.split('-').map(t => t.trim());
    const from = moment(fromTime, 'hh:mm A');
    const to = moment(toTime, 'hh:mm A');
    const duration = Number.parseInt(durationService, 10);

    // Kiểm tra nếu là ngày hiện tại
    const isToday = moment(date).isSame(moment(), 'day');
    const now = moment();

    // Tìm tất cả các khoảng thời gian rãnh
    const freeTimeSlots = [];

    // Bắt đầu từ giờ làm việc
    const currentTime = moment(from);
    const lastPossibleStart = moment(to).subtract(duration, 'minutes');

    // Tạo time slots từ giờ bắt đầu làm việc
    while (currentTime.isSameOrBefore(lastPossibleStart)) {
      const time = currentTime.format('HH:mm');
      let hasConflict = false;

      // Kiểm tra xem slot này có hợp lệ cho ngày hiện tại không
      if (isToday && currentTime.isBefore(now)) {
        // Nếu là ngày hiện tại và slot đã qua, bỏ qua
        currentTime.add(15, 'minutes');
        continue;
      }

      // Kiểm tra conflict với các booking từ BE
      for (const booking of normalizedBookings) {
        const bookingDate = moment(booking.from_time).format('YYYY-MM-DD');
        if (bookingDate === moment(date).format('YYYY-MM-DD')) {
          const bookingStart = moment(booking.from_time).format('HH:mm');

          // Chỉ block đúng thời gian bắt đầu của booking
          if (time === bookingStart) {
            hasConflict = true;
            break;
          }
        }
      }

      // Chỉ thêm vào mảng nếu không có conflict
      if (!hasConflict) {
        freeTimeSlots.push({
          time,
          momentTimezone: currentTime.clone(),
        });
      }

      currentTime.add(15, 'minutes');
    }

    return freeTimeSlots;
  };

  // Auto expand first therapist when component mounts or list changes
  useEffect(() => {
    if (listTherapistAssign && listTherapistAssign.length > 0 && expanded === null) {
      const firstTherapist = listTherapistAssign[0];
      setExpanded(`panel${firstTherapist.id}`);
    }
  }, [listTherapistAssign, expanded]);

  useEffect(() => {
    if (expanded) {
      TherapistServices.getAvailabilityTime(expanded?.replace('panel', '')).then(res => {
        setAvailabilityTime(res);
      });
    }
  }, [expanded]);

  return (
    <>
      <IconButton
        onClick={() => {
          setTabIndex(0);
          setSelectedTherapistTime(null);
          setExpanded(null);
        }}
      >
        <ArrowLeft />
      </IconButton>

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          padding: '16px',
          gap: '12px',
        }}
      >
        <Box sx={{ ...primaryTypographyStyle, height: '35px' }}>List therapists can assign</Box>
        <LocalizationProvider dateAdapter={AdapterMoment}>
          <DateCalendar
            value={selectedDate}
            minDate={moment().startOf('day')}
            maxDate={moment().add(1, 'year').endOf('month')}
            onChange={date => {
              const newDate = moment(date);
              setSelectedDate(newDate);
            }}
            shouldDisableDate={day => disabledDate.has(day.format('YYYY-MM-DD'))}
            sx={calendarStyle}
          />
        </LocalizationProvider>
      </Box>
      <FormGroup
        sx={{
          width: '100%',
          padding: '8px 16px',
        }}
      >
        <FormControlLabel
          control={
            <Checkbox
              checked={selectUndentified}
              onChange={() => {
                setSelectUndentified(!selectUndentified);
              }}
            />
          }
          label="Schedule is not confirmed"
        />
      </FormGroup>
      {listTherapistAssign?.map(therapist => {
        // const getAvailabilityDate = find(therapist.availability, item => {
        //   return item.date === selectedDate.format('YYYY-MM-DD');
        // });
        if (availabilityTime) {
          const getAvailabilityDate = availabilityTime[selectedDate.format('YYYY-MM-DD')];

          if (getAvailabilityDate?.hours[0]?.status === 'cancel') {
            return;
          }

          const timeSlots = calculateTimeSlots(therapist, selectedDate);
          if (!timeSlots.length) {
            return;
          }
          return (
            <Accordion
              key={therapist.id}
              expanded={expanded === `panel${therapist.id}`}
              onChange={() => {
                setExpanded(expanded === `panel${therapist.id}` ? null : `panel${therapist.id}`);
              }}
              sx={{
                boxShadow: 'none',
                '&:before': {
                  display: 'none',
                },
                mb: 1,
                borderRadius: '12px !important',
                overflow: 'hidden',
              }}
            >
              <AccordionSummary
                expandIcon={
                  expanded === `panel${therapist.id}` ? <ExpandLessIcon /> : <ExpandMoreIcon />
                }
                sx={{
                  backgroundColor: therapist.backgroundColor,
                  '& .MuiAccordionSummary-content': {
                    margin: '12px 0',
                  },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Box
                    sx={{
                      width: '30px',
                      height: '30px',
                      backgroundColor: '#FF9B6A',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography sx={{ color: 'white', fontWeight: '500' }}>
                      {therapist.first_name.charAt(0)}
                    </Typography>
                  </Box>
                  <Typography variant="h5" sx={{ fontSize: '16px', fontWeight: '500' }}>
                    {therapist.first_name} {therapist.last_name}
                  </Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails
                sx={{
                  pt: 2,
                  pb: 2,
                  px: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    width: '100%',
                    gap: 1,
                  }}
                >
                  {timeSlots.map(({ time }) => {
                    const checkTimeIsSelected =
                      selectedTherapistTime?.therapist_id === therapist.id &&
                      selectedTherapistTime?.time === time;
                    const timePlusDuration = moment(time, 'HH:mm')
                      .add(durationService, 'minutes')
                      .format('HH:mm');
                    const label = `${moment(time, 'HH:mm').format('hh:mm A')}`;
                    return (
                      <Box
                        key={label}
                        sx={{
                          width: '100%',
                          padding: '2px 9px',
                          borderRadius: '5px',
                          border: '1px solid #D1D1D6',
                          borderColor: checkTimeIsSelected ? '#F05123' : 'black',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                        onClick={() => {
                          setSelectedTherapistTime({
                            therapist_id: therapist.id,
                            therapist_name: `${therapist.first_name} ${therapist.last_name}`,
                            time: time,
                            toTime: timePlusDuration,
                            date: selectedDate.format('YYYY-MM-DD'),
                          });
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{ fontSize: '11px', fontWeight: 500, textAlign: 'center' }}
                        >
                          {moment(time, 'HH:mm').format('hh:mm A')}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ display: 'block', fontSize: '8px', textAlign: 'center' }}
                        >
                          {selectedDate.format('DD MMM YYYY')}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              </AccordionDetails>
            </Accordion>
          );
        }
      })}
      <Box textAlign={'center'}>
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
          onClick={() => {
            handleAssignNewTherapist(
              selectedTherapistTime?.therapist_id,
              selectedTherapistTime?.time,
              selectedTherapistTime?.toTime,
              selectedTherapistTime?.date,
              selectUndentified,
              selectedTherapistTime?.therapist_name
            );
          }}
        >
          Confirm
        </Button>
      </Box>
    </>
  );
};

export default AssignNewTherapist;
