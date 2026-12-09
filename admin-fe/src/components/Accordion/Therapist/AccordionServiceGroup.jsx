import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from '@mui/material';
import { ChevronDown, Eye } from 'feather-icons-react';
import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { TherapistServices } from '../../../services';
import AccordionTherapist from './AccordionTherapist';
import {
  setListServiceBooking,
  setListTherapistByServiceGroupId,
  setTherapistMapObject,
  setTherapistTimeSlots,
} from '../../../store/reducers/booking.reducer';
import moment from 'moment';
import { v4 as uuidv4 } from 'uuid';
import { get } from 'lodash';
import { find } from 'lodash';
import { commonSettings } from '../../../utils/settings';

const AccordionServiceGroup = ({ dataServiceGroup, isLater, expand, setExpand }) => {
  const dispatch = useDispatch();
  const {
    location,
    listServiceBooking,
    listTherapistByServiceGroupId,
    chooseDay,
  } = useSelector(state => state.BookingReducer);

  const hours = commonSettings.getStorage('hours');

  // Load expanded state from localStorage on mount
  useEffect(() => {
    const savedExpand = localStorage.getItem('accordionServiceGroupExpand');
    if (savedExpand) {
      setExpand(savedExpand);
    }
  }, []);

  // Save expanded state to localStorage when it changesP
  useEffect(() => {
    if (expand) {
      localStorage.setItem('accordionServiceGroupExpand', expand);
    } else {
      localStorage.removeItem('accordionServiceGroupExpand');
    }
  }, [expand]);

  const handleGetTherapistByServiceGroupId = async () => {
    const res = await TherapistServices.getTherapistWithParams(location.value, dataServiceGroup.id);
    const therapistsAvailable = res.filter(therapist =>
      therapist.availability.some(
        avail =>
          avail.date === chooseDay &&
          Array.isArray(avail.hours) &&
          avail.hours.length > 0 &&
          avail.hours.some(hour => hour.status === 'on')
      )
    );

    // Calculate and store time slots for each therapist and service
    therapistsAvailable.forEach(therapist => {
      const availability = get(therapist, 'availability', []);
      const todayAvailability = find(availability, item => item.date === chooseDay);

      if (todayAvailability && todayAvailability.hours?.status !== 'cancel') {
        // Tính time slots cho từng service
        therapist.services.forEach(service => {
          dispatch(
            setTherapistTimeSlots({
              therapistId: therapist.id,
              serviceId: service.id,
              date: chooseDay,
              timeSlots: calculateTimeSlots(therapist, service, chooseDay),
              services: therapist.services,
            })
          );
        });
      }
    });

    const therapistMapObject = therapistsAvailable.reduce((acc, therapist) => {
      acc[therapist.id] = {
        first_name: therapist.first_name,
        last_name: therapist.last_name,
      };
      return acc;
    }, {});

    // Update map object with existing data
    dispatch(
      setTherapistMapObject({
        ...therapistMapObject,
        ...get(listTherapistByServiceGroupId, 'therapistMapObject', {}),
      })
    );

    // Update list therapist for current service group
    dispatch(
      setListTherapistByServiceGroupId({
        ...listTherapistByServiceGroupId,
        [dataServiceGroup.id]: therapistsAvailable,
      })
    );
  };

  const calculateTimeSlots = (therapist, service, date) => {
    // Parse và normalize existing bookings
    const existingBookings = JSON.parse(therapist.service_bookings || '[]')
      .filter(b => b.status_request !== 'Rejected' && b.status_request !== 'Expired')
      .map(b => ({
        ...b,
        start: moment(b.from_time),
        end: moment(b.to_time),
        date: moment(b.from_time).format('YYYY-MM-DD'),
      }))
      .filter(b => b.date === date);

    // Parse working hours và service duration
    const [fromTime, toTime] = hours.split('-').map(time => time.trim());
    const workStart = moment(fromTime, 'hh:mm A');
    const workEnd = moment(toTime, 'hh:mm A');
    const serviceDuration = Number.parseInt(service.duration);

    // Tính thời điểm cuối cùng có thể bắt đầu
    const lastPossibleStart = moment(workEnd).subtract(serviceDuration, 'minutes');

    // Generate time slots
    const timeSlots = [];
    const startTime = workStart.clone();

    while (startTime.isSameOrBefore(lastPossibleStart)) {
      const slotTime = startTime.format('HH:mm');
      const slotStart = moment(`${date} ${slotTime}`);
      const slotEnd = slotStart.clone().add(serviceDuration, 'minutes');

      // Kiểm tra conflict với existing bookings
      const hasConflict = existingBookings.some(
        booking =>
          (slotStart.isSameOrAfter(booking.start) && slotStart.isBefore(booking.end)) ||
          (slotEnd.isAfter(booking.start) && slotEnd.isSameOrBefore(booking.end)) ||
          (slotStart.isBefore(booking.start) && slotEnd.isAfter(booking.end))
      );

      // Thêm slot nếu không có conflict và thỏa mãn điều kiện thời gian
      if (!hasConflict && slotEnd.isSameOrBefore(workEnd)) {
        timeSlots.push({
          time: slotTime,
          isAvailable: true,
        });
      }

      startTime.add(15, 'minutes');
    }

    return timeSlots;
  };

  // Reset listTherapistByServiceGroupId when location changes
  useEffect(() => {
    dispatch(setListTherapistByServiceGroupId({}));
  }, [location.value]);

  useEffect(() => {
    // Check if we already have data for this service group
    if (get(listTherapistByServiceGroupId, dataServiceGroup.id)) {
      return;
    }

    if (expand === dataServiceGroup.id) {
      handleGetTherapistByServiceGroupId();
    }
  }, [expand, dataServiceGroup.id, listTherapistByServiceGroupId, location]);

  const handleAddNewServiceBooking = (
    therapistId,
    price,
    fromTime,
    toTime,
    statusRequest,
    service_name,
    service_id,
    deposit,
    is_complementary
  ) => {
    let newListServiceBooking = [...listServiceBooking];

    const getDate = moment(chooseDay).format('YYYY-MM-DD');

    const fromTimeFormat = `${getDate} ${moment(fromTime, 'HH:mm').format('HH:mm:ss')}`;
    const toTimeFormat = `${getDate} ${moment(toTime, 'HH:mm').format('HH:mm:ss')}`;
    const idServiceBooking = uuidv4();

    // Chỉ xóa booking cũ nếu có cùng ngày
    newListServiceBooking = newListServiceBooking.filter(item => {
      const itemDate = moment(item.from_time, 'YYYY-MM-DD HH:mm:ss').format('YYYY-MM-DD');
      return !(
        itemDate === getDate &&
        item.therapist_id === therapistId &&
        item.service_id === service_id
      );
    });
    newListServiceBooking.push({
      therapist_id: therapistId,
      service_id: service_id,
      price: price,
      from_time: fromTimeFormat,
      to_time: toTimeFormat,
      status_request: statusRequest,
      service_name: service_name,
      idServiceBooking: idServiceBooking,
      deposit: deposit,
      is_complementary: is_complementary,
    });

    dispatch(setListServiceBooking(newListServiceBooking));
  };
  return (
    <Accordion
      expanded={expand === dataServiceGroup?.id}
      onChange={() => {
        setExpand(expand === dataServiceGroup?.id ? null : dataServiceGroup?.id);
        if (!expand) {
          handleGetTherapistByServiceGroupId();
        }
      }}
      sx={{
        minHeight: '48px',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        '--Paper-shadow': 'none !important',
        '&::before': {
          content: 'none',
        },
        '& .MuiAccordion-root': {
          width: '100%',
          minHeight: '48px',
        },
        '& .MuiAccordionSummary-content': {
          margin: expand === dataServiceGroup?.id ? '0' : '12px 0',
        },
      }}
    >
      <AccordionSummary
        expandIcon={<ChevronDown />}
        aria-controls="panel1-content"
        id="panel1-header"
        sx={{
          borderRadius: expand === dataServiceGroup?.id ? '10px' : 0,

          backgroundColor:
            expand === dataServiceGroup?.id ? 'rgba(246, 139, 70, 0.20)' : 'transparent',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Eye color={'#F36F40'} size={24} />
          <Typography marginLeft={1} component="span">
            {dataServiceGroup.name}
          </Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ padding: 0 }}>
        <AccordionTherapist
          isLater={isLater}
          handleAddNewServiceBooking={handleAddNewServiceBooking}
          listTherapist={get(listTherapistByServiceGroupId, dataServiceGroup.id, [])}
        />
      </AccordionDetails>
    </Accordion>
  );
};

export default AccordionServiceGroup;
