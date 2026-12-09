import { Box, Modal } from '@mui/material';
import React from 'react';
import AddNewBooking from '../../AddNewBooking/AddNewBooking';
import { modalBookingStyle } from '../ModalAddInstantBooking/style';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 448,
  bgcolor: 'background.paper',
  boxShadow: 24,
  p: 4,
  maxHeight: '90vh',
  overflowY: 'auto',
  '&::-webkit-scrollbar': {
    display: 'none',
  },
  '-ms-overflow-style': 'none',
};

const ModalAddBookingSlot = ({ open, handleClose, getListRoster, handleOpen, location }) => {
  return (
    <Modal
      open={open}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box sx={modalBookingStyle}>
        <AddNewBooking
          getListRoster={getListRoster}
          handleClose={handleClose}
          selectedLocation={location}
        />
      </Box>
    </Modal>
  );
};

export default ModalAddBookingSlot;
