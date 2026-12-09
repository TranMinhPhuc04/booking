import { Backdrop, Box, Fade, Modal } from '@mui/material';
import React, { memo, useEffect } from 'react';
import FormAddInstantBooking from './FormAddInstantBooking';
import { useDispatch } from 'react-redux';
import { TherapistServices } from '../../../services';
import { useSelector } from 'react-redux';
import { closeModalBooking } from '../../../store/reducers/therapistBooking.reducer';
import { modalBookingStyle } from './style';
import BookingAdd from '../../BookingAdd/BookingAdd';

const ModalAddInstantBooking = ({ open }) => {
  const { userProfile } = useSelector((state) => state.UserReducer)
  const dispatch = useDispatch();
  const { bookingState } = useSelector(state => state.TherapistBookingReducer);

  const handleClose = () => {
    dispatch(closeModalBooking('booking-status'));
  };

  const renderContentModalBookingInstant = () => {
    switch (bookingState.modalType) {
      case 'create-booking-instant':
        return <FormAddInstantBooking title="Add an instant booking" />;
      case 'booking-status':
        return <BookingAdd closeModalBooking={handleClose} />;
      default:
        return null;
    }
  };

  useEffect(() => {
    const getTherapist = async () => {
      try {
        const res = await TherapistServices.getDetailTherapist(userProfile?.id);
        if (!res) {
          console.error('Failed to fetch therapist details');
        }
      } catch (error) {
        console.error('Error fetching therapist:', error);
      }
    };
    getTherapist();
  }, [userProfile?.id]);

  return (
    <Modal
      open={bookingState.isOpen}
      onClose={handleClose}
      closeAfterTransition
      slots={{ backdrop: Backdrop }}
      slotProps={{
        backdrop: {
          timeout: 500,
        },
      }}
    >
      <Fade in={bookingState.isOpen} timeout={500}>
        <Box sx={modalBookingStyle}>{renderContentModalBookingInstant()}</Box>
      </Fade>
    </Modal>
  );
};

export default memo(ModalAddInstantBooking);
