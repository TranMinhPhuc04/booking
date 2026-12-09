import { useState, useEffect } from 'react';
import { useTimeSlots } from '../../../hooks';
import {
  Button,
  Divider,
  Typography,
  Stack,
  Grid2 as Grid,
  IconButton,
  Paper,
  useTheme,
  Box,
  Container,
} from '@mui/material';
import { LocalizationProvider, DateCalendar } from '@mui/x-date-pickers';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import { XCircle } from 'feather-icons-react';
import moment from 'moment';
import { get, map } from 'lodash';
import { TherapistServices } from '../../../services';

export default function SelectDate({
  booking,
  therapistId,
  onClose,
  selectedTime,
  setSelectedTime,
  selectedDate,
  setSelectedDate,
  handleUpdateTime,
}) {
  const [listAvailableHours, setListAvailableHours] = useState({});

  const theme = useTheme();

  useEffect(() => {
    handleGetAvailabilityTherapists();
  }, [booking]);

  const handleGetAvailabilityTherapists = async () => {
    try {
      const response = await TherapistServices.getAvailabilityTime(therapistId);

      setListAvailableHours(response || {});
    } catch (error) {
      console.error(error);
      setListAvailableHours({});
    }
  };

  const slots = useTimeSlots({ selectedDate, listAvailableHours });

  const renderTimeSlots = () =>
    map(slots, item => {
      const timeStr = get(item, 'from'); // e.g., "09:00 AM"

      const today = moment().startOf('day');
      const selected = moment(selectedDate).startOf('day');
      const isToday = selected.isSame(today, 'day');

      let isPast = false;
      if (isToday) {
        // Gộp giờ từ `from` vào ngày hôm nay để so sánh
        const fullDateTime = moment(selectedDate).set({
          hour: moment(timeStr, 'hh:mm A').hour(),
          minute: moment(timeStr, 'hh:mm A').minute(),
        });
        isPast = fullDateTime.isBefore(moment());
      }

      return (
        <Button
          key={timeStr}
          variant="outlined"
          onClick={() => setSelectedTime(timeStr)}
          disabled={isPast}
          sx={{
            minWidth: 80,
            borderRadius: 2,
            textTransform: 'none',
            border:
              selectedTime === timeStr
                ? `2px solid ${theme.palette.primary.main}`
                : '1px solid #ccc',
            color: selectedTime === timeStr ? theme.palette.primary.main : '#000',
            '&:hover': {
              bgcolor: theme.palette.secondary.contrastText,
            },
          }}
        >
          {timeStr}
        </Button>
      );
    });

  return (
    <Paper sx={{ p: 2, borderRadius: '10px', minHeight: '100vh' }}>
      <Stack justifyContent={'space-between'} flexDirection={'row'} mx={1.5} my={1}>
        <IconButton
          aria-label="close"
          onClick={onClose(false)}
          sx={theme => ({
            backgroundColor: theme.palette.grey[200],
            borderRadius: 50,
          })}
        >
          <XCircle size={30} />
        </IconButton>

        <Button onClick={handleUpdateTime} disabled={!selectedTime}>
          <Typography
            sx={{
              color: !selectedTime ? '#ccc' : '#F05123',
              fontSize: '16px',
              fontWeight: '600',
              lineHeight: '24px',
              letterSpacing: '0px',
            }}
          >
            Done
          </Typography>
        </Button>
      </Stack>

      <Divider />

      <Stack direction={'column'} alignItems={'center'} justifyContent={'center'}>
        <Box sx={{ width: 'fit-content', mt: 1 }}>
          <Container maxWidth="xs">
            <LocalizationProvider dateAdapter={AdapterMoment}>
              <Typography
                sx={{ ml: 2, color: '#000', fontSize: '22px', fontWeight: 600, lineHeight: '33px' }}
              >
                Select Date
              </Typography>

              <DateCalendar
                value={selectedDate}
                onChange={newDate => setSelectedDate(moment(newDate))}
                disablePast
                sx={{ mx: 2 }}
              />

              <Divider />

              <Typography
                sx={{ ml: 2, color: '#000', fontSize: '22px', fontWeight: 600, lineHeight: '33px' }}
              >
                Select Time
              </Typography>

              <Grid container spacing={1} justifyContent="center" sx={{ mt: 1 }}>
                {renderTimeSlots()}
              </Grid>

              <Divider sx={{ my: 2 }} />
            </LocalizationProvider>
          </Container>
        </Box>
      </Stack>
    </Paper>
  );
}
