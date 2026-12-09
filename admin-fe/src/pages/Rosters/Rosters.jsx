import {
  Avatar,
  Box,
  Button,
  Card,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import React, { useEffect, useRef, useState } from 'react';
import Grid from '@mui/material/Grid2';
import RosterServices from '../../services/Rosters.services';
import { useTitle } from '../../hooks';
import { filter, get, isEmpty, map } from 'lodash';
import AvatarComponent from '../../components/Roster/AvatarComponent';
import { daysOrder, formatDay, formatTime } from '../../helpers';
import CheckIcon from '@mui/icons-material/Check';
import { green, grey, pink } from '@mui/material/colors';
import ClearIcon from '@mui/icons-material/Clear';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import { LocationServices } from '../../services';

import DrawerConfirmComponent from '../../components/Roster/DrawerConfirmComponent';
import Notification from '../../components/Notification/Notification';
import formatCurrency from '../../utils/formatCurrency';

const Rosters = () => {
  useTitle('Rosters Management');
  const [listRoster, setListRoster] = useState([]);
  const [locations, setLocations] = useState([]);
  const [filterLocation, setFilterLocation] = useState();
  const notificationRef = useRef(null);
  const [confirmDrawer, setConfirmDrawer] = useState({
    open: false,
    booking: null,
  });

  useEffect(() => {
    handleGetAllRoster();
  }, [confirmDrawer.open]);
  useEffect(() => {
    handleGetAllLocations();
  }, []);

  const handleGetAllLocations = async () => {
    try {
      const response = await LocationServices.getAllLocations();
      if (isEmpty(response)) {
        setLocations([]);
        return;
      }
      setLocations(response);
    } catch (error) {
      console.error(error);
    }
  };

  const handleGetAllRoster = async () => {
    try {
      const response = await RosterServices.getListRoster();
      setListRoster(response || []);
    } catch (error) {
      console.log(error);
    }
  };
  const renderWorkHours = roster => {
    const workHours = get(roster, 'work_hours', {});
    const breakTime = get(roster, 'break_time', {});

    return map(daysOrder, day => {
      const dayData = get(workHours, day, {});
      const dayBreak = get(breakTime, day, 'Not specified');

      return (
        <Box sx={{ mb: 1 }} key={day}>
          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
            {day}: {''}
            {get(dayData, 'status') === 'on'
              ? `${get(dayData, 'hours', 'Not specified')} (Break: ${dayBreak || 'Not specified'})`
              : 'Off'}
          </Typography>
        </Box>
      );
    });
  };

  const getStatusAvatar = status => {
    switch (status) {
      case 'Approved':
        return { icon: <CheckIcon />, color: green[500] };
      case 'Rejected':
        return { icon: <ClearIcon />, color: pink[500] };
      case 'Pending':
      default:
        return { icon: <AutorenewIcon />, color: grey[500] };
    }
  };
  const bookingFilteredLocations = filter(listRoster, booking => {
    const matchLocation = !filterLocation || get(booking, 'location_id') === filterLocation;

    return matchLocation;
  });
  const toggleDrawer = (open, booking) => event => {
    if (event.type === 'keydown' && (event.key === 'Tab' || event.key === 'Shift')) {
      return;
    }

    setConfirmDrawer({ open: open, booking });
  };


  const renderListBooking = listBooking => {
    if (listBooking == null) {
      return <>Empty</>;
    }
    return (
      <List sx={{ width: '100%', maxWidth: 360, bgcolor: 'background.paper' }}>
        {map(listBooking, (booking, index) => {
          const status = get(booking, 'status_request', 'Pending');
          const { icon, color } = getStatusAvatar(status);
          const appointmentDay = formatDay(get(booking, 'appointment_time', ''));
          const fromTime = formatTime(get(booking, 'from_time', ''));
          const toTime = formatTime(get(booking, 'to_time', ''));
          return (
            <ListItem alignItems="flex-start" key={index}>
              <ListItemAvatar>
                <Avatar sx={{ bgcolor: color }}>{icon}</Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={`${get(booking, 'first_name')} ${get(booking, 'last_name')}`}
                secondary={
                  <React.Fragment>
                    <Typography
                      component="span"
                      variant="body2"
                      sx={{ color: 'text.primary', display: 'inline' }}
                    >
                      {`${appointmentDay}: ${fromTime} - ${toTime}`}
                    </Typography>

                    <Typography>{get(booking, 'service_name')}</Typography>
                    <Typography>Note: {get(booking, 'booking_note')}</Typography>
                    <Typography
                      variant="subtitle2"
                      gutterBottom
                      sx={{ color: 'text.primary', display: 'inline' }}
                    >
                      Rev: {formatCurrency(Number(get(booking, 'price')))}
                    </Typography>
                  </React.Fragment>
                }
              />
              <Button onClick={toggleDrawer(true, booking)}>open</Button>
            </ListItem>
          );
        })}
      </List>
    );
  };
  const renderRosterCard = () =>
    map(bookingFilteredLocations, roster => {
      return (
        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={get(roster, 'roster_id')}>
          <Card
            sx={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              p: 2,
            }}
          >
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
              <AvatarComponent roster={roster} />
              <Box>
                <Typography variant="h6" fontWeight="bold">
                  {get(roster, 'name')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {get(roster, 'location_name', 'N/A')}
                </Typography>
              </Box>
            </Stack>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="body2" fontWeight="bold">
              Work hours:
            </Typography>
            {renderWorkHours(roster)}

            <Divider sx={{ my: 2 }} />
            <Typography variant="body2" fontWeight="bold">
              Bookings:
            </Typography>
            {renderListBooking(get(roster, 'service_bookings'))}
          </Card>
        </Grid>
      );
    });

  return (
    <Box sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Rosters
        </Typography>
      </Box>

      {/* Search and Filter */}
      <Stack direction="row" spacing={2} mb={4}>
        <TextField
          label="Filter by Location/Branch"
          variant="outlined"
          select
          value={filterLocation}
          onChange={e => setFilterLocation(e.target.value)}
          sx={{ width: 200 }}
          defaultValue={''}
        >
          <MenuItem value="">All</MenuItem>
          {map(locations, (location, index) => (
            <MenuItem value={get(location, 'id')} key={index}>
              {get(location, 'name')}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      {/* Roster Cards */}
      <Grid container spacing={3}>
        {renderRosterCard()}
      </Grid>

      <DrawerConfirmComponent
        setConfirmDrawer={setConfirmDrawer}
        confirmDrawer={confirmDrawer}
        notificationRef={notificationRef}
      />
      <Notification
        ref={notificationRef}
        open={false}
        onClose={() => { }}
        message=""
        severity="info"
      />
    </Box>
  );
};

export default Rosters;
