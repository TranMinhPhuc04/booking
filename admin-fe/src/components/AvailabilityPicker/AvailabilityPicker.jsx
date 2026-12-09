import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  MenuItem,
  TextField,
  Typography,
  Grid2 as Grid,
} from '@mui/material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';

const AvailabilityPicker = ({ values, setFieldValue }) => {
  const [selectedDate, setSelectedDate] = useState(null);
  const [fromTime, setFromTime] = useState('');
  const [toTime, setToTime] = useState('');
  const [breakStart, setBreakStart] = useState('');
  const [breakEnd, setBreakEnd] = useState('');
  const [vacationReason, setVacationReason] = useState('');
  const [status, setStatus] = useState('on');

  const handleAddTimeSlot = () => {
    if (!selectedDate || !fromTime || !toTime) return;

    const dateStr = selectedDate.format('YYYY-MM-DD');
    const newSlot = {
      from: fromTime,
      to: toTime,
      status,
      break_time:
        breakStart && breakEnd ? { start: breakStart, end: breakEnd } : null,
      vacation: vacationReason || null,
    };

    const updatedAvailability = {
      ...values.availability,
      [dateStr]: {
        ...values.availability[dateStr],
        hours: [...(values.availability[dateStr]?.hours || []), newSlot],
      },
    };

    setFieldValue('availability', updatedAvailability);
    resetForm();
  };

  const resetForm = () => {
    setFromTime('');
    setToTime('');
    setBreakStart('');
    setBreakEnd('');
    setVacationReason('');
  };

  const handleRemoveTimeSlot = (date, index) => {
    const updatedHours = [...values.availability[date].hours];
    updatedHours.splice(index, 1);

    const updatedAvailability = {
      ...values.availability,
      [date]: { ...values.availability[date], hours: updatedHours },
    };

    if (updatedHours.length === 0) {
      delete updatedAvailability[date];
    }

    setFieldValue('availability', updatedAvailability);
  };

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Availability Hours
        </Typography>
        <Divider sx={{ mb: 2 }} />

        <Grid container spacing={2}>
          <Grid size={12}>
            <LocalizationProvider dateAdapter={AdapterMoment}>
              <DatePicker
                label="Select Date"
                value={selectedDate}
                onChange={setSelectedDate}
                renderInput={(params) => <TextField {...params} fullWidth />}
              />
            </LocalizationProvider>
          </Grid>
          <Grid size={6}>
            <TextField
              fullWidth
              label="From Time"
              type="time"
              value={fromTime}
              onChange={(e) => setFromTime(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid size={6}>
            <TextField
              fullWidth
              label="To Time"
              type="time"
              value={toTime}
              onChange={(e) => setToTime(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid size={6}>
            <TextField
              select
              fullWidth
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <MenuItem value="on">on</MenuItem>
              <MenuItem value="off">off</MenuItem>
            </TextField>
          </Grid>
        <Grid container spacing={2} xs={12} md={6}>
  <Grid item xs={6}>
    <TextField
      fullWidth
      label="Break Start"
      type="time"
      value={breakStart}
      onChange={(e) => setBreakStart(e.target.value)}
      InputLabelProps={{ shrink: true }}
      disabled={status === 'off'}
      sx={{ minWidth: '100%' }}
    />
  </Grid>
  <Grid item xs={6}>
    <TextField
      fullWidth
      label="Break End"
      type="time"
      value={breakEnd}
      onChange={(e) => setBreakEnd(e.target.value)}
      InputLabelProps={{ shrink: true }}
      disabled={status === 'off'}
      sx={{ minWidth: '100%' }}
    />
  </Grid>
</Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              label="Vacation Reason"
              value={vacationReason}
              onChange={(e) => setVacationReason(e.target.value)}
              disabled={status === 'on'}
            />
          </Grid>
        </Grid>

        <Button
          variant="contained"
          onClick={handleAddTimeSlot}
          fullWidth
          sx={{ mt: 1 }}
        >
          Add Time Slot
        </Button>

        {Object.keys(values.availability || {}).map((date) => (
          <Box key={date} sx={{ mt: 3 }}>
            <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 'bold' }}>
              {new Date(date).toLocaleDateString()}
            </Typography>
            {values.availability[date]?.hours?.map((slot, index) => (
              <Box
                key={`${date}-${index}`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  mb: 1,
                  p: 2,
                  backgroundColor: '#f8f9fa',
                  borderRadius: 1,
                  boxShadow: 1,
                }}
              >
                <Box sx={{ flex: 1 }}>
                  <Typography fontWeight="medium">
                    {slot.from} - {slot.to} (
                    {slot.status === 'on' ? 'Available' : 'Unavailable'})
                  </Typography>
                  {slot.break_time && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 1 }}
                    >
                      Break: {slot.break_time.start} - {slot.break_time.end}
                    </Typography>
                  )}
                  {slot.vacation && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 1 }}
                    >
                      Vacation Reason: {slot.vacation}
                    </Typography>
                  )}
                </Box>
                <Button
                  color="error"
                  variant="outlined"
                  size="small"
                  onClick={() => handleRemoveTimeSlot(date, index)}
                >
                  Remove
                </Button>
              </Box>
            ))}
          </Box>
        ))}
      </CardContent>
    </Card>
  );
};

export default AvailabilityPicker;
