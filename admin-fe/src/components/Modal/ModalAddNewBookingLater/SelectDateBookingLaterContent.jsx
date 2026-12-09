import {
  Box,
  Checkbox,
  FormControlLabel,
  FormGroup,
  IconButton,
  InputLabel,
  Typography,
} from '@mui/material';
import React from 'react';
import SelectDateCalendar from '../../SelectDateCalendar/SelectDateCalendar';
import { useDispatch } from 'react-redux';
import { setTabIndexLayoutBookingLater } from '../../../store/reducers/therapistBooking.reducer';
import CloseIcon from '@mui/icons-material/Close';
import { normalTypographyStyle } from '../ModalAddInstantBooking/style';
import { setTabIndexAddBookingSlot } from '../../../store/reducers/booking.reducer';
import { ArrowBack, CheckBox } from '@mui/icons-material';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

const SelectDateBookingLaterContent = ({ isLater }) => {
  const { t } = useTranslation('global');
  const dispatch = useDispatch();

  const setChangeTab = () => {
    if (isLater) {
      dispatch(setTabIndexLayoutBookingLater('select-date-service'));
    } else {
      dispatch(setTabIndexAddBookingSlot(1));
    }
  };
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '10px 10px 0 0',
        // background: 'linear-gradient(0deg, #5C5C5C 0%, #5C5C5C 100%), rgba(255, 255, 255, 0.97)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0 16px 0',
          height: '61px',
          borderBottom: '1px solid #7676801F',
        }}
      >
        <IconButton
          sx={{
            borderRadius: '50%',
            alignItems: 'center',
            justifyContent: 'center',
            width: '32px',
            height: '32px',
          }}
          onClick={() => {
            isLater
              ? dispatch(setTabIndexLayoutBookingLater('select-date-service'))
              : dispatch(setTabIndexAddBookingSlot(1));
          }}
        >
          <ArrowBack />
        </IconButton>
        {isLater && (
          <Typography
            sx={{ ...normalTypographyStyle, color: '#F05123', cursor: 'pointer' }}
            id="modal-modal-title"
          >
            {t('booking.selectDate.done')}
          </Typography>
        )}
      </Box>
      <SelectDateCalendar setChangeTab={setChangeTab} />
    </Box>
  );
};

export default SelectDateBookingLaterContent;
