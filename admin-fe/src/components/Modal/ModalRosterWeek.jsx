import React from 'react'
import { Modal, Box, Typography, IconButton } from '@mui/material'
import ClearIcon from '@mui/icons-material/Clear';

import StaffBookingContent from './ModalContent/StaffBookingContent';
import StaffAvailableContent from './ModalContent/StaffAvailableContent';
import StaffAddDetailContent from './ModalContent/StaffAddDetailContent';
import AssignAllBookingContent from './ModalContent/AssignAllBookingContent';
import StaffAddAssignContent from './ModalContent/StaffAddAssignContent';
import { useSelector } from 'react-redux';
import { get } from 'lodash';
import moment from 'moment';
import { usePermissions } from '../../context/PermissionContext';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 448,
  minHeight: 296,
  bgcolor: 'background.paper',
  boxShadow: 24,
  borderRadius: "22px",

};


const ModalRosterWeek = ({ open, handleClose, children }) => {
  const { dateDetail } = useSelector((state) => get(state, 'RosterReducer', {}));
  return (
    <Modal
      open={open}
      onClose={handleClose}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box sx={style}>
        <Box sx={{
          padding: "20px 15px",
          borderBottom: "1px solid #D4D4D4",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <Typography id="modal-title" variant="h5" component="h3">
            {moment(dateDetail).format('dddd, DD MMM')}
          </Typography>
          <IconButton onClick={handleClose} size='small'>
            <ClearIcon color="secondary" />
          </IconButton>
        </Box>
        <Box sx={{
          padding: "10px 15px",
        }}>
          {children}
        </Box>
      </Box>
    </Modal>
  )
}

export default ModalRosterWeek