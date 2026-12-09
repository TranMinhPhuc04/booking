import { Backdrop, Box, Fade, Modal } from '@mui/material';
import React, { useEffect, useState } from 'react';

import AddNewBookingLaterContent from './AddNewBookingLaterContent';
import { useSelector } from 'react-redux';

import SelectDateBookingLaterContent from './SelectDateBookingLaterContent';
import AddServiceContent from '../../Accordion/Therapist/AddServiceContent';
import { LocationServices, TherapistServices } from '../../../services';
import { commonSettings } from '../../../utils/settings';
import moment from 'moment';
import { closeModalBooking } from '../../../store/reducers/therapistBooking.reducer';
import { useDispatch } from 'react-redux';
import { modalBookingStyle } from '../ModalAddInstantBooking/style';
import {
  setChooseDay,
  setListServiceBooking,
  setLocationBooking,
  setSelectedTimeSlots,
} from '../../../store/reducers/booking.reducer';
import BookingAdd from '../../BookingAdd/BookingAdd';
import { get, isEmpty } from 'lodash';

const ModalAddNewBookingLater = () => {
  const { bookingLater } = useSelector(state => state.TherapistBookingReducer);
  const dispatch = useDispatch();

  const [locationTherapist, setLocationTherapist] = useState({});

  const formatTimeRange = hours => {
    const fromTime = moment(hours.from).format('hh:mm A');
    const toTime = moment(hours.to).format('hh:mm A');
    return `${fromTime} - ${toTime}`;
  };

  const getLocation = async id => {
    const res = await LocationServices.getDetailLocation(id);
    if (!isEmpty(get(res, 'business_hours'))) {
      commonSettings.setStorage('business_hours', get(res, 'business_hours'));
    }
  };

  useEffect(() => {
    const getLocationTherapist = async () => {
      // get datalocal with key user_id
      const user_id = commonSettings.getStorageJson('user_id');
      if (user_id) {
        // lấy ngày hiện tại format YYYY-MM-DD
        const date = moment().format('YYYY-MM-DD');
        const data = await TherapistServices.getAvailabilityTimeByDate(date, user_id.value);
        getLocation(data.data[0].location_id);
        const formattedTime = formatTimeRange(data.data[0].hours[0]);
        commonSettings.setStorage('hours', formattedTime);
        if (data.data[0]) {
          const location = {
            label: data.data[0].location_name,
            value: data.data[0].location_id,
          };
          dispatch(setChooseDay(date));
          dispatch(setLocationBooking(location));
          setLocationTherapist(data.data[0]);
        }
      }
    };
    getLocationTherapist();
  }, []);

  const renderContentModalBookingLater = () => {
    switch (bookingLater.tabIndexLayout) {
      case 'add-new-booking':
        return (
          <AddNewBookingLaterContent
            locationTherapist={locationTherapist}
            title={'Add new booking'}
          />
        );
      case 'select-date-calendar':
        return <SelectDateBookingLaterContent isLater={true} />;
      case 'select-date-service':
        return <AddServiceContent title={'Services'} isLater={true} />;
      case 'booking-later-success':
        return <BookingAdd closeModalBooking={handleClose} />;
      default:
        return null;
    }
  };

  const handleClose = () => {
    dispatch(closeModalBooking('booking-later'));
    dispatch(setSelectedTimeSlots({}));
    dispatch(setListServiceBooking([]));
  };

  return (
    <Modal
      open={bookingLater.isOpen}
      onClose={handleClose}
      closeAfterTransition
      slots={{ backdrop: Backdrop }}
      slotProps={{
        backdrop: {
          timeout: 500,
        },
      }}
    >
      <Fade in={bookingLater.isOpen} timeout={500}>
        <Box sx={modalBookingStyle}>{renderContentModalBookingLater()}</Box>
      </Fade>
    </Modal>
  );
};

export default ModalAddNewBookingLater;
