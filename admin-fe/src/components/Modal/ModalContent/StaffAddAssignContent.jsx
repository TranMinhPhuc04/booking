import {
  Box,
  Button,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  IconButton,
  Select,
  MenuItem,
  FormControl,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import PersonIcon from '@mui/icons-material/Person';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import editPenIcon from './../../../assets/icon/edit-pen.png';
import { LocationServices, RosterServices } from '../../../services';
import { get } from 'lodash';
import { useSelector } from 'react-redux';
import moment from 'moment';
import { useDispatch } from 'react-redux';
import { fetchRosterData } from '../../../store/reducers/roster.reducer';

const styleButton = {
  backgroundColor: 'orange.main',
  color: 'white',
  padding: '6px 25px',
  borderRadius: '10px',
  fontWeight: '600',
  fontSize: '16px',
  minWidth: '120px',
  boxShadow: '0px 1px 2px 1px rgba(7, 71, 163, 0.08)',
  '&:hover': {
    backgroundColor: 'orange.main',
  },
};

const StaffAddAssignContent = ({ timeFrom, timeTo, bookingData, schedule, handleCloseModal }) => {
  const dispatch = useDispatch();
  const { therapistDetail, dateDetail, bookingScheduleDetail, startDate, endDate } = useSelector(
    state => get(state, 'RosterReducer', {})
  );
  const [expanded, setExpanded] = useState(false);
  const [selectedTimes, setSelectedTimes] = useState({});
  const [selectedTherapist, setSelectedTherapist] = useState(null);
  const [locationValue, setLocationValue] = useState('');
  const [listLocation, setListLocation] = useState([]);
  const [listTherapist, setListTherapist] = useState([]);
  useEffect(() => {
    LocationServices.getAllLocations().then(res => {
      setListLocation(res);
    });
  }, []);
  useEffect(() => {
    if (locationValue) {
      RosterServices.getAvailableTherapistsByConditions({
        // format dateDetail to YYYY-MM-DD
        date: moment(dateDetail).format('YYYY-MM-DD'),
        location_id: locationValue,
        service_id: schedule.service_id,
        from_time: schedule.from_time,
        to_time: schedule.to_time,
      }).then(res => {
        setListTherapist(res.available_therapists);
      });
    }
  }, [dateDetail, locationValue]);

  const handleChange = panel => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  const handleLocationChange = event => {
    setLocationValue(event.target.value);
  };

  const handleTimeSelect = (staffId, time, date, toTime) => {
    setSelectedTimes(prev => ({
      ...prev,
      [staffId]: {
        time,
        date,
        toTime,
      },
    }));
  };

  const renderWorkingHours = (workingHours, staffId) => {
    if (typeof workingHours === 'string') {
      return (
        <Typography
          variant="body2"
          sx={{ color: '#6D6D6D', fontSize: '14px', textAlign: 'center' }}
        >
          {workingHours}
        </Typography>
      );
    }

    if (workingHours.length === 0) {
      return (
        <Typography
          variant="body2"
          sx={{ color: '#6D6D6D', fontSize: '14px', textAlign: 'center' }}
        >
          No working hours assigned
        </Typography>
      );
    }
    const isTimeSelected = (time, date) =>
      selectedTimes[staffId]?.time === time && selectedTimes[staffId]?.date === date;

    return (
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {workingHours.map(schedule => {
          const timeSlots = [];
          const currentTime = moment(schedule.from);
          const endTime = moment(schedule.to);
          while (currentTime.isBefore(endTime)) {
            timeSlots.push({
              time: currentTime.format('HH:mm'),
              date: moment(schedule.to).format('DD MMM YY'),
            });
            currentTime.add(1, 'hour');
          }
          return timeSlots.map(slot => {
            return (
              <Box
                key={`${schedule.date}-${slot.time}`}
                onClick={() => {
                  setSelectedTherapist(staffId);
                  handleTimeSelect(staffId, slot.time, slot.date, schedule.to);
                }}
                sx={{
                  padding: '2px 16px',
                  borderRadius: '5px',
                  border: '1px solid #D1D1D6',
                  backgroundColor: isTimeSelected(slot.time, slot.date) ? '#F05123' : 'transparent',
                  color: isTimeSelected(slot.time, slot.date) ? 'white' : 'inherit',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    backgroundColor: isTimeSelected(slot.time, slot.date) ? '#F05123' : '#F0512310',
                  },
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    fontSize: '11px',
                    fontWeight: '500',
                    lineHeight: '1.2',
                    textAlign: 'center',
                  }}
                >
                  {slot.time}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ display: 'block', textAlign: 'center', fontSize: '8px' }}
                >
                  {slot.date}
                </Typography>
              </Box>
            );
          });
        })}
      </Box>
    );
  };

  const handleConfirmNewTherapist = () => {
    /**
     * 
            "booking_id": "9e8b99b9-bde5-48a6-9651-072e415b5035",
            "therapist_id": "ab7d94bf-3333-48ca-8b66-16f30774a357",
            "service_id": "9e88016c-0349-407a-ad4e-4e31cc5e5695",
            "price": 100.5,
            "status": "Waiting",
            "status_request": "Rejected",
            "cancel_reason": "customerRequest",
            "finish_service": 0,
            "payment_service_method": null,
            "from_time": "2025-03-29 14:57:00",
            "to_time": "2025-03-29 16:57:00",
            "booking_note": null
     * 
     */
    RosterServices.confirmServiceBooking(bookingData.service_booking_id, {
      booking_id: bookingData.booking_id,
      therapist_id: selectedTherapist,
      service_id: schedule.service_id,
      price: bookingData.price,
      status: bookingData.status,
      status_request: 'Approved',
      // kết hợp date và time lại tạo thành from_time định dạng "YYYY-MM-DD HH:mm:ss"
      // này là data đang sai "18 Apr 25 13:00" đổi lại 2025-04-18 13:00:00
      from_time: moment(
        selectedTimes[selectedTherapist]?.date +
          ' ' +
          selectedTimes[selectedTherapist]?.time +
          ':00'
      ).format('YYYY-MM-DD HH:mm:ss'),
      to_time: selectedTimes[selectedTherapist]?.toTime,
    }).then(res => {
      dispatch(
        fetchRosterData({
          startDate,
          endDate,
          location_id: locationValue, // 💥 truyền location đang chọn vào đây
        })
      );
      handleCloseModal();
    });
  };

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          backgroundColor: '#' + therapistDetail.color,
          padding: '10px',
          borderRadius: '12px',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <Box
            sx={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              backgroundColor: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PersonIcon sx={{ fontSize: 14 }} />
          </Box>
          <Typography
            variant="h5"
            component="h4"
            sx={{
              fontSize: '14px',
            }}
          >
            {therapistDetail.therapist_name}
          </Typography>
          <Typography
            variant="body1"
            component="p"
            sx={{
              fontSize: '12px',
            }}
          >
            {timeFrom} - {timeTo}
          </Typography>
        </Box>
        <IconButton>
          <img width={20} height={20} src={editPenIcon} alt="edit-pen" />
        </IconButton>
      </Box>
      <Box
        sx={{
          marginTop: '15px',
        }}
      >
        <Box
          sx={{
            backgroundColor: 'green.light',
            padding: '10px 15px',
            marginBottom: '15px',
            borderLeft: '3px solid #F05123',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Typography
              sx={{
                fontWeight: '600',
              }}
            >
              {bookingData.name}
            </Typography>
            {/* {bookingData.isVIP && <Typography sx={{
              fontWeight: "700",
              fontStyle: "italic",
              fontSize: "14px",
              backgroundColor: "orange.lighter",
              borderRadius: "12px",
              padding: "2px 7px 2px 5px",
              color: 'white'
            }}>VIP</Typography>} */}
          </Box>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              padding: '0px 12px',
              border:
                bookingData.status === 'Confirmed' ? '1px solid #34C759' : '1px solid #6D6D6D',
              color: bookingData.status === 'Confirmed' ? '#34C759' : '#6D6D6D',
              backgroundColor: bookingData.status === 'Confirmed' ? 'unset' : '#6D6D6D66',
              fontWeight: '600',
              borderRadius: '4px',
              fontSize: '12px',
              width: 'max-content',
              marginBottom: '5px',
            }}
          >
            {bookingData.status}
          </Box>
          <Typography
            sx={{
              fontSize: '11px',
            }}
          >
            {bookingData.phone}
          </Typography>
          <Typography
            sx={{
              fontSize: '11px',
            }}
          >
            {bookingData.email}
          </Typography>
          <Typography
            sx={{
              fontWeight: '600',
              fontSize: '12px',
            }}
          >
            {moment(bookingData.from_time).format('HH:mm A')} -{' '}
            {moment(bookingData.to_time).format('HH:mm A')}
          </Typography>
          <Typography
            sx={{
              color: '#6D6D6D',
              fontSize: '12px',
            }}
          >
            {bookingData.service?.name} with {therapistDetail.therapist_name}
          </Typography>
          <Typography
            sx={{
              fontSize: '12px',
              fontWeight: '600',
            }}
          >
            ${bookingData.price}
          </Typography>
        </Box>
      </Box>
      <Box>
        <Typography variant="h5" component="h5" sx={{ mb: 1 }}>
          Location
        </Typography>
        <FormControl fullWidth>
          <Select
            value={locationValue}
            onChange={handleLocationChange}
            displayEmpty
            sx={{
              backgroundColor: 'white',
              borderRadius: '12px',
              '& .MuiOutlinedInput-notchedOutline': {
                border: '1px solid #D1D1D6',
              },
              '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderColor: '#F05123',
              },
              '& .MuiSelect-select': {
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px',
              },
            }}
            renderValue={selected => {
              if (!selected) {
                return (
                  <Box
                    sx={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#6D6D6D' }}
                  >
                    <LocationOnIcon sx={{ color: '#F05123', fontSize: 24 }} />
                    <Typography>Select location</Typography>
                  </Box>
                );
              }

              const location = listLocation.find(loc => loc.id === selected);
              return (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <LocationOnIcon sx={{ color: '#F05123', fontSize: 24 }} />
                  <Box>
                    <Typography sx={{ fontSize: '14px', fontWeight: '500' }}>
                      {location.name}
                    </Typography>
                    <Typography sx={{ fontSize: '12px', color: '#6D6D6D' }}>
                      {`${get(location, 'address.street')}, ${get(location, 'address.state')}, ${get(location, 'address.city')}, ${get(location, 'address.country')}`}
                    </Typography>
                  </Box>
                </Box>
              );
            }}
          >
            {listLocation.map(location => (
              <MenuItem
                key={location.id}
                value={location.id}
                sx={{
                  '&.Mui-selected': {
                    backgroundColor: '#F0512310',
                  },
                  '&.Mui-selected:hover': {
                    backgroundColor: '#F0512320',
                  },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <LocationOnIcon sx={{ color: '#F05123', fontSize: 24 }} />
                  <Box>
                    <Typography sx={{ fontSize: '14px', fontWeight: '500' }}>
                      {location.name}
                    </Typography>
                    <Typography sx={{ fontSize: '12px', color: '#6D6D6D' }}>
                      {`${get(location, 'address.street')}, ${get(location, 'address.state')}, ${get(location, 'address.city')}, ${get(location, 'address.country')}`}
                    </Typography>
                  </Box>
                </Box>
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      <Box sx={{ mt: 2 }}>
        <Typography variant="h5" component="h5" sx={{ mb: 1 }}>
          Staff
        </Typography>
        {listTherapist?.map(therapist => {
          return (
            <Accordion
              key={therapist.id}
              expanded={expanded === `panel${therapist.id}`}
              onChange={handleChange(`panel${therapist.id}`)}
              sx={{
                boxShadow: 'none',
                '&:before': {
                  display: 'none',
                },
                mb: 1,
                borderRadius: '12px !important',
                overflow: 'hidden',
              }}
            >
              <AccordionSummary
                expandIcon={
                  expanded === `panel${therapist.id}` ? <ExpandLessIcon /> : <ExpandMoreIcon />
                }
                sx={{
                  backgroundColor: therapist.backgroundColor,
                  '& .MuiAccordionSummary-content': {
                    margin: '12px 0',
                  },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Box
                    sx={{
                      width: '30px',
                      height: '30px',
                      backgroundColor: '#FF9B6A',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography sx={{ color: 'white', fontWeight: '500' }}>
                      {therapist.first_name.charAt(0)}
                    </Typography>
                  </Box>
                  <Typography variant="h5" sx={{ fontSize: '16px', fontWeight: '500' }}>
                    {therapist.first_name} {therapist.last_name}
                  </Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 2, pb: 2, px: 2 }}>
                {renderWorkingHours(
                  therapist.availability[bookingScheduleDetail.date],
                  therapist.id
                )}
              </AccordionDetails>
            </Accordion>
          );
        })}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2, mb: 2 }}>
        <Button
          onClick={() => {
            handleConfirmNewTherapist();
          }}
          variant="contained"
          sx={styleButton}
        >
          Confirm
        </Button>
      </Box>
    </>
  );
};

export default StaffAddAssignContent;
