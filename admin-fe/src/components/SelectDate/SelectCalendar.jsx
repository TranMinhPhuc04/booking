import { Box, TextField } from '@mui/material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import moment from 'moment';
import React from 'react';
import { commonSettings } from '../../utils/settings';
import { useLocation } from '../../context/LocationContext';

const SelectCalendar = ({ dateSelected, setDateSelected, setSearchParams }) => {
  const momentDate = moment(dateSelected);
  const { location } = useLocation();
  const business_hours = location?.business_hours;
  const dayOff = commonSettings.getStorage('dayOff');

  const shouldDisableDate = day => {
    // Kiểm tra ngày trong tuần có status off
    const dayOfWeek = day.format('dddd');
    const dayConfig = business_hours?.[dayOfWeek];

    // Kiểm tra ngày có trong dayOff không
    const formattedDate = day.format('YYYY-MM-DD');

    return !dayConfig || dayConfig.status === 'off' || dayOff?.includes(formattedDate);
  };

  return (
    <Box sx={{ width: 250 }}>
      <LocalizationProvider dateAdapter={AdapterMoment}>
        <DatePicker
          label="Select date"
          value={momentDate}
          format="DD/MM/YYYY"
          onChange={newValue => {
            setDateSelected(moment(newValue).format('YYYY-MM-DD'));
            setSearchParams(prev => {
              const newParams = new URLSearchParams(prev);
              newParams.set('dateselect', moment(newValue).format('DD-MM-YYYY'));
              return newParams;
            });
          }}
          shouldDisableDate={shouldDisableDate}
          slotProps={{
            textField: {
              fullWidth: true,
              readOnly: true,
            },
          }}
        />
      </LocalizationProvider>
    </Box>
  );
};

export default SelectCalendar;
