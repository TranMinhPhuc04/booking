import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Divider,
  Typography,
  Stack,
  useTheme,
  Grid2,
  Container,
  IconButton,
} from '@mui/material';
import { LocalizationProvider, DateCalendar } from '@mui/x-date-pickers';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import moment from 'moment';
import { get, isEmpty } from 'lodash';
import { TherapistServices } from '../../services';
import FeatherIcon from 'feather-icons-react';
import { useTranslation } from 'react-i18next';

const SelectDate = ({
  booking,
  therapistId,
  onClose,
  selectedTime,
  setSelectedTime,
  selectedDate,
  setSelectedDate,
  handleUpdateTime,
}) => {
  const { t } = useTranslation('global');
  const theme = useTheme();

  const [listAvailableHours, setListAvailableHours] = useState({});
  const [timeSlots, setTimeSlots] = useState([]);

  useEffect(() => {
    handleGetAvailabilityTherapists();
  }, [booking]);

  useEffect(() => {
    if (selectedDate) {
      generateTimeSlots();
    }
  }, [selectedDate, listAvailableHours]);

  const handleGetAvailabilityTherapists = async () => {
    try {
      const response = await TherapistServices.getAvailabilityTime(therapistId);

      setListAvailableHours(response || {});
    } catch (error) {
      console.error(error);
      setListAvailableHours({});
    }
  };

  const generateTimeSlots = () => {
    const dateKey = selectedDate.format('YYYY-MM-DD');
    const availableData = get(listAvailableHours, `${dateKey}.hours`, []);


    if (isEmpty(availableData)) {
      setTimeSlots([]);
      return;
    }

    const slots = availableData.flatMap(({ from, to, break_time }) => {
      const start = moment(from, 'HH:mm');
      const end = moment(to, 'HH:mm');
      const breakStart = break_time ? moment(break_time.start, 'HH:mm') : null;
      const breakEnd = break_time ? moment(break_time.end, 'HH:mm') : null;

      const times = [];
      while (start.isBefore(end)) {
        if (breakStart && start.isBetween(breakStart, breakEnd, null, '[)')) {
          start.add(15, 'minutes');
          continue;
        }

        times.push(start.format('HH:mm'));
        start.add(30, 'minutes'); // Adjust time slot interval as needed
      }

      return times;
    });

    setTimeSlots(slots);
  };

  return (
    <>
      <Stack justifyContent={'space-between'} flexDirection={'row'} mx={1.5} my={1}>
        <IconButton
          aria-label="close"
          onClick={onClose(false)}
          sx={(theme) => ({
            backgroundColor: theme.palette.grey[200],
            borderRadius: 50,
          })}
        >
          <FeatherIcon icon="x" />
        </IconButton>
        <Button onClick={handleUpdateTime}>
          <Typography
            sx={{
              color: '#F05123',
              fontSize: '16px',
              fontWeight: '600',
              lineHeight: '24px',
              letterSpacing: '0px',
            }}
          >
            {t('booking.selectDate.done')}
          </Typography>
        </Button>
      </Stack>
      <Divider />
      <Stack display={'flex'} direction={'column'} alignItems={'center'} justifyContent={'center'}>
        <Box sx={{ width: 'fit-content', mt: 1 }}>
          <Container maxWidth="xs">
            <LocalizationProvider dateAdapter={AdapterMoment}>
              <Typography
                sx={{ ml: 2, color: '#000', fontSize: '22px', fontWeight: 600, lineHeight: '33px' }}
              >
                {t('booking.selectDate.selectDate')}
              </Typography>

              <DateCalendar
                value={selectedDate}
                onChange={(newDate) => setSelectedDate(moment(newDate))}
                disablePast
                sx={{ mx: 2 }}
              />

              <Divider sx={{ my: 2 }} />

              <Typography
                sx={{ ml: 2, color: '#000', fontSize: '22px', fontWeight: 600, lineHeight: '33px' }}
              >
                {t('booking.selectDate.selectTime')}
              </Typography>

              <Grid2 container spacing={1} justifyContent="center" sx={{ mt: 1 }}>
                {timeSlots.length > 0 ? (
                  timeSlots.map((time) => (
                    <Grid2 item key={time}>
                      <Button
                        variant="outlined"
                        onClick={() => setSelectedTime(time)}
                        sx={{
                          minWidth: 80,
                          borderRadius: 2,
                          textTransform: 'none',
                          border:
                            selectedTime === time
                              ? `2px solid ${theme.palette.primary.main}`
                              : '1px solid #ccc',
                          color: selectedTime === time ? theme.palette.primary.main : '#000',
                          '&:hover': {
                            bgcolor: theme.palette.secondary.contrastText,
                          },
                        }}
                      >
                        {time}
                      </Button>
                    </Grid2>
                  ))
                ) : (
                  <Typography sx={{ color: '#999', mt: 2 }}>{t('booking.selectDate.noAvailableTimeSlots')}</Typography>
                )}
              </Grid2>
            </LocalizationProvider>
          </Container>
        </Box>
      </Stack>
    </>
  );
};

export default SelectDate;
