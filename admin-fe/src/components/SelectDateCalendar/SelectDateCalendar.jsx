import { DateCalendar, LocalizationProvider } from '@mui/x-date-pickers';
import React, { useEffect, useMemo, useState } from 'react';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import {
  Box,
  Divider,
  Grid,
  Button,
  Typography,
  FormGroup,
  FormControlLabel,
  Checkbox,
} from '@mui/material';
import moment from 'moment';
import { useDispatch, useSelector } from 'react-redux';
import {
  setListServiceBooking,
  removeSelectedTimeSlot,
  addSelectedTimeSlot,
} from '../../store/reducers/booking.reducer';
import {
  calendarStyle,
  CustomButton,
  primaryTypographyStyle,
  secondTypographyStyle,
} from '../Modal/ModalAddInstantBooking/style';
import { get, map } from 'lodash';
import { generateTimeSlots, isDayFullyBooked } from '../../helpers/DayTime';
import { v4 as uuidv4 } from 'uuid';
import { commonSettings } from '../../utils/settings';
import { getDisabledDateSet } from '../../utils/timeUtils';
import { useLocation } from '../../context/LocationContext';
import { useTranslation } from 'react-i18next';

const SelectDateCalendar = ({ setChangeTab, isLater }) => {
  const dispatch = useDispatch();
  const { selectedService, listServiceBooking, chooseDay } = useSelector(
    state => state.BookingReducer
  );
  const { t } = useTranslation('global');
  const { location } = useLocation();
  const [selectedDate, setSelectedDate] = useState(moment(chooseDay));
  const [selectedTime, setSelectedTime] = useState(null);
  const [showTimeSlots, setShowTimeSlots] = useState(false);
  const [selectUndentified, setSelectUndentified] = useState(false);

  const dayOff = commonSettings.getStorage('dayOff');
  const business_hours = location?.business_hours;

  const timeSlots = useMemo(() => {
    const day = selectedDate.format('dddd');
    const daily = get(business_hours, `${day}`, { status: 'off', hours: '' });

    if (get(daily, 'status') === 'off' || !get(daily, 'hours')) {
      return [];
    }

    // Parse service_bookings từ selectedService
    let existingBookings = [];
    try {
      existingBookings = JSON.parse(selectedService?.service_bookings || '[]');
    } catch (e) {
      existingBookings = [];
    }

    // Normalize bookings để dễ check
    const normalizedBookings = existingBookings
      .filter(b => b.status_request !== 'Rejected')
      .map(b => ({
        ...b,
        therapist_id: selectedService.therapist_id,
        service_id: b.service_id,
        from_time: b.from_time,
        to_time: b.to_time,
        status_request: b.status_request,
      }));

    const step = 15; // Step 15 phút
    const duration = get(selectedService, 'duration', 60);
    const [fromTime, toTime] = get(daily, 'hours')
      .split('-')
      .map(t => t.trim());

    const cursor = moment(fromTime, 'hh:mm A');
    const endTime = moment(toTime, 'hh:mm A');
    const slots = [];

    while (cursor.isSameOrBefore(endTime)) {
      const time = cursor.format('HH:mm');
      const timePlusDuration = moment(time, 'HH:mm').add(duration, 'minutes').format('HH:mm');

      // Check if the end time exceeds the 'to' time
      const slotEndTime = moment(timePlusDuration, 'HH:mm');
      if (slotEndTime.isAfter(endTime)) {
        break;
      }

      // Check overlap với backend bookings
      const isOverlapping = normalizedBookings.some(item => {
        const itemDate = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('YYYY-MM-DD');
        const currentDate = selectedDate.format('YYYY-MM-DD');
        const itemFromTime = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('HH:mm');
        const itemToTime = moment(item.to_time, 'YYYY-MM-DD HH:mm:ss').format('HH:mm');

        // Kiểm tra cùng ngày
        if (itemDate !== currentDate) return false;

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

      // Check if slot is in the past
      const slotDateTime = moment(
        `${selectedDate.format('YYYY-MM-DD')} ${time}`,
        'YYYY-MM-DD HH:mm'
      );
      const isPastTime = slotDateTime.isBefore(moment());

      // Chỉ thêm slots không bị overlap với backend và không phải quá khứ
      if (!isOverlapping && !isPastTime) {
        slots.push({
          time,
          timePlusDuration,
          isDisabled: false,
          label: `${moment(time, 'HH:mm').format('hh:mm A')}`,
        });
      }

      cursor.add(step, 'minutes');
    }

    return slots;
  }, [business_hours, selectedDate, selectedService]);

  const disabledDate = getDisabledDateSet(business_hours, dayOff);

  useEffect(() => {
    const key = selectedDate.format('YYYY-MM-DD');
    if (disabledDate.has(key)) {
      // Find next available date
      const next = selectedDate.clone().add(1, 'day');
      while (disabledDate.has(next.format('YYYY-MM-DD'))) {
        next.add(1, 'day');
      }
      setSelectedDate(next);
      setSelectedTime(null);
    }
  }, [disabledDate]);

  const handleDone = () => {
    if (selectUndentified) {
      // Check if service already has a booking on a different day
      const existingBooking = listServiceBooking.find(item => {
        const itemDate = moment(item.from_time).format('YYYY-MM-DD');
        const chooseDayFormatted = moment(chooseDay).format('YYYY-MM-DD');
        return (
          itemDate !== chooseDayFormatted &&
          item.service_id === selectedService.service_id &&
          item.therapist_id === selectedService.therapist_id
        );
      });

      // If exists, remove it from both lists
      if (existingBooking) {
        dispatch(
          removeSelectedTimeSlot({
            therapistId: existingBooking.therapist_id,
            date: moment(existingBooking.from_time).format('YYYY-MM-DD'),
            serviceId: existingBooking.service_id,
          })
        );
      }
      const updatedList = existingBooking
        ? listServiceBooking.filter(
            item => item.idServiceBooking !== existingBooking.idServiceBooking
          )
        : [...listServiceBooking];

      const newService = {
        therapist_id: get(selectedService, 'therapist_id'),
        service_id: get(selectedService, 'service_id'),
        price: get(selectedService, 'price'),
        from_time: '',
        to_time: '',
        status_request: 'Undentified',
        service_name: get(selectedService, 'service_name'),
        idServiceBooking: uuidv4(),
        deposit: get(selectedService, 'deposit'),
      };

      dispatch(setListServiceBooking([...updatedList, newService]));
      setChangeTab();
      return;
    }

    if (!selectedService || !selectedTime) return;

    const fromTimeFormat = `${moment(selectedDate).format('YYYY-MM-DD')} ${moment(selectedTime, 'HH:mm').format('HH:mm:ss')}`;
    const toTimeFormat = moment(fromTimeFormat)
      .add(get(selectedService, 'duration', 60), 'minutes')
      .format('YYYY-MM-DD HH:mm:ss');

    // Check if service already has a booking on a different day
    const existingBooking = listServiceBooking.find(item => {
      const itemDate = moment(item.from_time).format('YYYY-MM-DD');
      const chooseDayFormatted = moment(chooseDay).format('YYYY-MM-DD');
      return (
        itemDate !== chooseDayFormatted &&
        item.service_id === selectedService.service_id &&
        item.therapist_id === selectedService.therapist_id
      );
    });

    // If exists, remove it from both lists
    if (existingBooking) {
      dispatch(
        removeSelectedTimeSlot({
          therapistId: existingBooking.therapist_id,
          date: moment(existingBooking.from_time).format('YYYY-MM-DD'),
          serviceId: existingBooking.service_id,
        })
      );
    }
    const updatedList = existingBooking
      ? listServiceBooking.filter(
          item => item.idServiceBooking !== existingBooking.idServiceBooking
        )
      : [...listServiceBooking];

    const newService = {
      therapist_id: get(selectedService, 'therapist_id'),
      service_id: get(selectedService, 'service_id'),
      price: get(selectedService, 'price'),
      from_time: fromTimeFormat,
      to_time: toTimeFormat,
      status_request: 'Approved',
      service_name: get(selectedService, 'service_name'),
      idServiceBooking: uuidv4(),
      deposit: get(selectedService, 'deposit'),
    };

    // Add to both lists
    dispatch(setListServiceBooking([...updatedList, newService]));
    dispatch(
      addSelectedTimeSlot({
        therapistId: selectedService.therapist_id,
        date: moment(fromTimeFormat).format('YYYY-MM-DD'),
        serviceId: selectedService.service_id,
        time: moment(selectedTime, 'HH:mm').format('HH:mm'),
        duration: selectedService.duration,
      })
    );

    setChangeTab();
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        padding: '30px 16px 0',
        gap: '12px',
      }}
    >
      <Box sx={{ ...primaryTypographyStyle, height: '35px' }}>
        {t('booking.selectDate.selectDate')}
      </Box>
      <LocalizationProvider dateAdapter={AdapterMoment}>
        <DateCalendar
          value={selectedDate}
          disablePast
          minDate={moment().add(1, 'day')}
          maxDate={moment().add(1, 'year').endOf('month')}
          onChange={date => {
            setSelectedDate(moment(date));
            setShowTimeSlots(true);
          }}
          shouldDisableDate={day => {
            const dayFormatted = day.format('YYYY-MM-DD');
            return (
              disabledDate.has(dayFormatted) ||
              dayFormatted === moment(chooseDay).format('YYYY-MM-DD')
            );
          }}
          sx={calendarStyle}
        />

        {showTimeSlots && (
          <>
            <Box sx={{ ...primaryTypographyStyle, height: '35px' }}>
              {t('booking.selectDate.selectTime')}
            </Box>
            {timeSlots.length > 0 ? (
              <Grid container sx={{ width: '100%', gap: '12px', padding: '0 12px' }}>
                {map(timeSlots, ({ time, timePlusDuration, isDisabled }) => (
                  <Grid key={time} sx={{ width: 'calc((100% - 24px) / 3)', height: '48px' }}>
                    <Button
                      onClick={() => setSelectedTime(time)}
                      disabled={isDisabled}
                      sx={{
                        width: '100%',
                        height: '48px',
                        borderRadius: 2,
                        textTransform: 'none',
                        border: selectedTime === time ? '2px solid #F36F40' : '1px solid black',
                        color: isDisabled ? '#999' : 'black',
                        '&:hover': {
                          bgcolor: isDisabled ? 'inherit' : 'white',
                          color: isDisabled ? '#999' : 'black',
                        },
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                      }}
                    >
                      <Typography variant="body2">
                        {moment(time, 'HH:mm').format('hh:mm A')}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {moment(timePlusDuration, 'HH:mm').format('hh:mm A')}
                      </Typography>
                    </Button>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box
                sx={{
                  ...secondTypographyStyle,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '50px',
                }}
              >
                {t('booking.selectDate.noTimeSlotsAvailable')}
              </Box>
            )}
          </>
        )}
      </LocalizationProvider>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0 16px 20px',
        }}
      >
        <FormGroup
          sx={{
            width: '100%',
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
            label={t('booking.selectDate.scheduleNotConfirmed')}
          />
        </FormGroup>
        <CustomButton
          onClick={handleDone}
          sx={{
            borderRadius: '100px',
            backgroundColor: '#F36F40',
            margin: '30px auto 0',
            '&:hover': {
              border: '1px solid #F36F40',
              background: 'inherit',
              color: '#F36F40',
            },
          }}
        >
          {t('booking.selectDate.done')}
        </CustomButton>
      </Box>
    </Box>
  );
};

export default SelectDateCalendar;
