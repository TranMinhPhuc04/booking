import React, { useEffect, useRef, useState } from 'react';
import { useTitle } from '../../../hooks';
import { useNavigate } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import RosterServices, { convertBookingDataFromBooking } from '../../../services/Rosters.services';
import {
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import FeatherIcon from 'feather-icons-react';
import { filter, find, get, isEmpty, map, reduce, reject, size, sumBy } from 'lodash';
import moment from 'moment';
import { TherapistServices } from '../../../services';
import { useFormik } from 'formik';
import { NOTIFICATION_UPDATE_BOOKING } from '../../../helpers';
import { Notification } from '../../../components';

const calculateSumService = listService => {
  return sumBy(listService, service => {
    return Number.parseFloat(get(service, 'price'));
  });
};

const formatServiceTime = appointments => {
  if (!appointments || appointments.length === 0) return '';
  // Convert time strings to moment objects
  const times = map(appointments, appt => ({
    from: moment(appt.from_time),
    to: moment(appt.to_time),
    duration: Number.parseInt(appt.service.duration, 10),
  }));
  // Find earliest start time and latest end time
  const startTime = moment.min(times.map(t => t.from));
  const endTime = moment.max(times.map(t => t.to));
  // Calculate total duration
  const totalDuration = times.reduce((sum, t) => sum + t.duration, 0);
  return `${startTime.format('hh:mma')} - ${endTime.format('hh:mma')} (${totalDuration} mins)`;
};

const EditBooking = () => {
  useTitle('Edit Booking');

  const navigate = useNavigate();
  const { bookingId, therapistId } = useParams();
  const [booking, setBooking] = useState();
  const [reassignTherapist, setReassignTherapist] = useState();
  const [listService, setlistService] = useState();
  const [listTherapist, setListTherapist] = useState([]);
  const notificationRef = useRef(null);

  const changeTherapist = (therapistNewId, newListTherapist = listTherapist) => {
    const newAssignTherapist = find(newListTherapist, therapist => therapist.id === therapistNewId);
    setReassignTherapist(newAssignTherapist);
  };

  useEffect(() => {
    handleDetailBooking();
  }, []);

  const onUpdateBooking = async (request = null) => {
    try {
      const response = await RosterServices.confirmBooking(
        bookingId,
        convertBookingDataFromBooking(
          { ...booking.booking, therapists: listService },
          reassignTherapist
        )
      );
      if (notificationRef.current) {
        if (response === NOTIFICATION_UPDATE_BOOKING.SUCCESS) {
          resetForm();
          notificationRef.current.showNotification(response, 'success');
          navigate(-1);
          return;
        }
        notificationRef.current.showNotification(response, 'error');
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    handleChange({
      target: {
        name: 'booking_note',
        value: get(booking, 'booking.booking_note', ''),
      },
    });
  }, [booking]);
  const handleSubmitBooking = async values => {
    return await onUpdateBooking({ service_booking_note: values.booking_note });
  };
  const formik = useFormik({
    initialValues: {
      therapist_id: '',
      booking_note: '',
    },
    validationSchema: null,
    onSubmit: handleSubmitBooking,
  });
  const { values, handleChange, touched, handleSubmit, handleBlur, resetForm } = formik;
  const handleDetailBooking = async () => {
    try {
      const response = await RosterServices.getDetailBooking(bookingId);
      setBooking(response || null);
      const listService = filter(
        get(response, 'service_details'),
        service => get(service, 'therapist.id') === therapistId
      );
      setlistService(listService);
      handleGetAllTherapists(response);
    } catch (error) {
      console.log(error);
    }
  };
  const handleGetAllTherapists = async book => {
    try {
      const response = await TherapistServices.getListTherapist(get(book, 'booking.location_id'));
      if (!isEmpty(response)) {
        setListTherapist(response);
        changeTherapist(therapistId, response);
      } else {
        setListTherapist([]);
      }
    } catch (error) {
      console.log(error);
    }
  };
  const handleChangeTherapist = async event => {
    changeTherapist(event.target.value);
  };
  const handleMinusService = minusService => {
    const listServiceNew = reject(listService, service => service.id === minusService.id);
    setlistService(listServiceNew);
  };
  return (
    <>
      <Box sx={{ py: 2 }}>
        <Stack direction={'row'} mb={2} justifyContent={'space-between'} alignItems={'center'}>
          <IconButton
            aria-label="close"
            onClick={() => navigate(-1)}
            sx={theme => ({
              borderRadius: 50,
            })}
          >
            <FeatherIcon icon="arrow-left" />
          </IconButton>
          <Button variant="text" color="#F05123" onClick={handleSubmit} sx={{ color: '#F05123' }}>
            Save
          </Button>
        </Stack>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
            Edit booking
          </Typography>
        </Box>
        <Divider />
        <Typography mb={1} mt={2} variant="h5" fontWeight={'semibold'}>
          Customer name:
        </Typography>
        <Stack direction={'row'}>
          <FeatherIcon icon="book" />
          <Box ml={1}>
            <Typography variant="body1" fontWeight={'bold'}>
              {get(booking, 'booking.first_name')} {get(booking, 'booking.last_name')}
            </Typography>
            <Typography variant="body1">Tel: {get(booking, 'booking.phone')}</Typography>
            <Chip
              label="Confirmed"
              color="success"
              variant="outlined"
              size="small"
              sx={theme => ({ borderWidth: '1px', py: 1, fontStyle: 'italic' })}
            />
          </Box>
        </Stack>
        <Divider sx={{ my: 2 }} />
        <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
          <Box>
            <Typography variant="body1">
              {moment(get(booking, 'booking.appointment_time')).format('dddd DD MMM, yyyy')}
            </Typography>
            <Typography variant="body1">{formatServiceTime(listService)}</Typography>
          </Box>
          <IconButton
            sx={theme => ({
              borderRadius: 50,
            })}
          >
            <FeatherIcon icon="calendar" />
          </IconButton>
        </Stack>
        <Typography variant="h5" gutterBottom>
          Reassign to staff:
        </Typography>
        <FormControl fullWidth>
          <Select
            id="reassign-staff"
            value={get(reassignTherapist, 'id', '')}
            onChange={handleChangeTherapist}
          >
            {map(listTherapist, (therapist, index) => (
              <MenuItem key={index} value={get(therapist, 'id', '')}>
                {get(therapist, 'name', '')}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Divider sx={{ my: 2 }} />
        <Typography variant="h5" gutterBottom>
          Service:
        </Typography>
        {map(listService, (service, index) => {
          return (
            <Stack
              key={index}
              direction={'row'}
              justifyContent={'space-between'}
              alignItems={'center'}
              mb={2}
            >
              <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
                <IconButton
                  sx={theme => ({
                    borderRadius: 50,
                    mr: 0.5,
                  })}
                  onClick={() => handleMinusService(service)}
                >
                  <FeatherIcon icon="minus-circle" />
                </IconButton>
                <Box>
                  <Typography variant="body1">{get(service, 'service.name')}</Typography>
                  <Typography
                    variant="body2"
                    sx={theme => ({
                      color: theme.palette.grey[500],
                    })}
                  >
                    {moment(get(service, 'from_time')).format('hh:mma')} -{' '}
                    {moment(get(service, 'to_time')).format('hh:mma')} with{' '}
                    {get(reassignTherapist, 'first_name')}
                  </Typography>
                </Box>
              </Stack>
              <Typography variant="body1">${get(service, 'price')}</Typography>
            </Stack>
          );
        })}
        <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
          <Typography
            variant="body2"
            sx={theme => ({
              color: theme.palette.grey[500],
            })}
          >
            Discount
          </Typography>
          <Typography
            variant="body2"
            sx={theme => ({
              color: theme.palette.grey[500],
            })}
          >
            $50.00
          </Typography>
        </Stack>
        <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
          <Typography
            variant="body2"
            sx={theme => ({
              color: theme.palette.grey[500],
            })}
          >
            Deposit
          </Typography>
          <Typography
            variant="body2"
            sx={theme => ({
              color: theme.palette.grey[500],
            })}
          >
            ${get(booking, 'deposit_amount', size(listService) * 50)}
          </Typography>
        </Stack>
        <Stack direction={'row'} justifyContent={'space-between'} alignItems={'center'}>
          <Typography variant="body1" sx={theme => ({})} fontWeight={'bold'}>
            Total
          </Typography>
          <Typography variant="body1" sx={theme => ({})} fontWeight={'bold'}>
            ${calculateSumService(listService)}
          </Typography>
        </Stack>
        <Divider sx={{ my: 2 }} />
        <Typography variant="h4" gutterBottom>
          Booking notes
        </Typography>
        <TextField
          fullWidth
          id="outlined-multiline-static"
          multiline
          placeholder="No booking note."
          rows={3}
          value={values.booking_note}
          onChange={handleChange}
          onBlur={handleBlur}
          name="notes"
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <FeatherIcon icon="edit" />
                </InputAdornment>
              ),
            },
          }}
        />
        <Divider sx={{ my: 2 }} />
        <Typography variant="h4" gutterBottom>
          Add comments
        </Typography>
        <TextField
          fullWidth
          id="outlined-multiline-static"
          multiline
          placeholder="Lorem Ipsum"
          rows={3}
          name="notes"
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <FeatherIcon icon="edit" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>
      <Notification
        ref={notificationRef}
        open={false}
        onClose={() => {}}
        message=""
        severity="info"
      />
    </>
  );
};

export default EditBooking;
