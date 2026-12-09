import React, { useState } from 'react';
import {
  Card,
  CardHeader,
  Avatar,
  IconButton,
  Menu,
  MenuItem,
  CardContent,
  Typography,
  Stack,
  List,
  ListItem,
  ListItemText,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Box,
  Button,
  Popover,
} from '@mui/material';
import { Phone } from '@mui/icons-material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { IOSSwitch } from '../../themes/styled/SwitchIosStyled';
import { get, find, map } from 'lodash';
import { Timelapse } from '@mui/icons-material';
import { LocationOnOutlined } from '@mui/icons-material';
import { MessageCircle } from 'feather-icons-react';
import { Twilio } from '../Icons';
import moment from 'moment';
import { TherapistServices } from '../../services';
import { useNotification } from '../../context/NotificationContext';
import { NOTIFICATION_DELETE_THERAPIST } from '../../helpers';
import { useNavigate } from 'react-router-dom';
import { pathRoutes } from '../../constants/breadcrumbPaths';
import { useLocation } from '../../context/LocationContext';
import { orderBy } from 'lodash';
import { usePermissions } from '../../context/PermissionContext';

export default function ProfileCard({ handleGetAllTherapists, therapist, setOpenBookingModal }) {
  const { canView, canManage } = usePermissions()
  const canEdit = canManage('therapists', 'edit')
  const canDelete = canManage('therapists', 'delete')
  const canEnable = canManage('therapists', 'enable')
  const navigate = useNavigate();
  const { locations } = useLocation();
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const { notification } = useNotification();
  const [deletePopoverAnchorEl, setDeletePopoverAnchorEl] = useState(null);

  const handleMenuOpen = event => {
    setAnchorEl(event.currentTarget);
  };

  const { services } = therapist;

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  // Get today's availability
  const todayAvailability = find(get(therapist, 'availability', []), item =>
    moment(item.date).isSame(moment(), 'day')
  );

  // Get working hours for today
  const workingHours = get(todayAvailability, 'hours', []);

  // Check if therapist is working today
  const isWorkingToday = workingHours.length > 0;

  // Get formatted working time if available
  const workingTimeToday = isWorkingToday
    ? `${moment(workingHours[0].from).format('HH:mm')} - ${moment(workingHours[0].to).format('HH:mm')}`
    : 'Not working today';

  const handleOpenDeletePopover = () => {
    setDeletePopoverAnchorEl(anchorEl);
    handleMenuClose();
  };

  const handleCloseDeletePopover = () => {
    setDeletePopoverAnchorEl(null);
  };

  const handleUpdateTherapist = async (id = '', values) => {
    const isActive = get(values, 'status') === 'ACTIVE';
    try {
      const response = await TherapistServices.updateTherapist(get(therapist, 'id'), {
        first_name: get(therapist, 'first_name'),
        status: isActive ? 'INACTIVE' : 'ACTIVE',
      });

      if (response === 'Updated therapist successfully') {
        notification({ message: 'Updated therapist successfully', severity: 'success' });
        handleGetAllTherapists();
      } else if (response === 'Therapist has future bookings and cannot be set to INACTIVE') {
        setOpenBookingModal && setOpenBookingModal(true);
      }
    } catch (error) {
      notification({ message: 'Updated therapist failed', severity: 'error' });
    }
  };

  const handleDeleteTherapist = async (id = '') => {
    try {
      // Kiểm tra service_bookings trước khi xóa
      const serviceBookings = get(therapist, 'service_bookings');
      if (serviceBookings) {
        let bookings;
        try {
          bookings = JSON.parse(serviceBookings);
        } catch (e) {
          bookings = [];
        }

        // Kiểm tra có booking đang hoạt động không (chưa hoàn thành)
        const activeBookings = bookings.filter(
          booking =>
            booking.status_request !== 'Completed' &&
            booking.status_request !== 'Done' &&
            booking.status_request !== 'Rejected' &&
            booking.status_request !== 'Expired'
        );

        if (activeBookings && activeBookings.length > 0) {
          setOpenBookingModal && setOpenBookingModal(true);
          return;
        }
      }

      const response = await TherapistServices.deleteTherapist(id);
      if (response === NOTIFICATION_DELETE_THERAPIST.SUCCESS) {
        notification({ message: 'Deleted therapist successfully', severity: 'success' });
        handleGetAllTherapists();
        handleCloseDeletePopover();
        return;
      }
      notification({ message: 'Deleted therapist failed', severity: 'error' });
      handleGetAllTherapists();
      handleCloseDeletePopover();
      return;
    } catch (error) {
      console.error('Error deleting therapist:', error);
      notification({ message: 'An unexpected error occurred!', severity: 'error' });
      handleCloseDeletePopover();
    }
  };

  const sortedServices = orderBy(services, ['name'], ['asc']);

  return (
    <>
      <Card
        sx={{
          borderRadius: 2,
          backgroundColor: '#FFF',
          border: '1px solid #EBEBEB',
          padding: '12px',
          display: 'flex',
          minHeight: '180px',
          flexDirection: 'column',
          gap: '22px',
          width: '100%',
          cursor: 'pointer',
        }}
      >
        <CardHeader
          sx={{
            minHeight: '95px',
          }}
          title={
            <Stack direction="row">
              <Avatar
                src={get(therapist, 'avatar') || 'https://avatar.iran.liara.run/public/boy'}
                sx={{ width: 30, height: 30, mr: 1 }}
              />
              <Typography sx={{ fontSize: 20, fontWeight: 600 }} variant="h6" component="div">
                {get(therapist, 'first_name')} {get(therapist, 'last_name')}
              </Typography>
            </Stack>
          }
          action={
            <Stack direction="row" alignItems="center" spacing={1}>
              {/* Toggle */}
              {canEnable && <IOSSwitch
                sx={{ m: 1 }}
                checked={get(therapist, 'status') === 'ACTIVE'}
                onChange={() => handleUpdateTherapist(get(therapist, 'id', ''), therapist)}
              />}
              {/* Menu */}
              {(canEdit || canDelete) && <>
                <IconButton
                  sx={{ m: 0, p: 0 }}
                  size="small"
                  onClick={e => {
                    e.stopPropagation();
                    handleMenuOpen(e);
                  }}
                >
                  <MoreVertIcon fontSize="small" />
                </IconButton>
              </>}
              <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleMenuClose}
                sx={{
                  '& .MuiPaper-root': {
                    width: '150px',
                  },
                }}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                {canEdit &&
                  <MenuItem
                    onClick={() => {
                      navigate(
                        pathRoutes.dynamicRoutes['therapists/:id'].getPath(get(therapist, 'id'))
                      );
                    }}
                  >
                    Edit
                  </MenuItem>}
                {canDelete && <MenuItem
                  onClick={e => {
                    e.stopPropagation();
                    handleOpenDeletePopover();
                  }}
                >
                  Delete
                </MenuItem>}
              </Menu>
              <Popover
                open={Boolean(deletePopoverAnchorEl)}
                anchorEl={deletePopoverAnchorEl}
                onClose={handleCloseDeletePopover}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'right',
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'right',
                }}
              >
                <Box sx={{ p: 2, maxWidth: 280 }}>
                  <Stack spacing={2}>
                    <Typography variant="body2" textAlign="center" color="text.secondary">
                      Do you want to delete this therapist?
                    </Typography>

                    <Stack direction="row" spacing={1}>
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={handleCloseDeletePopover}
                        sx={{
                          borderColor: '#F36F40',
                          color: '#F36F40',
                          '&:hover': {
                            borderColor: '#F36F40',
                            backgroundColor: 'rgba(243, 111, 64, 0.1)',
                          },
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        fullWidth
                        variant="contained"
                        onClick={() => handleDeleteTherapist(get(therapist, 'id', ''))}
                        sx={{
                          bgcolor: '#F36F40',
                          '&:hover': {
                            bgcolor: '#e55a2b',
                          },
                        }}
                      >
                        Delete
                      </Button>
                    </Stack>
                  </Stack>
                </Box>
              </Popover>
            </Stack>
          }
        />

        <CardContent sx={{ pt: 0 }}>
          {/* Thông tin liên hệ */}
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            mb={1}
          >
            <Stack direction="row" alignItems="center" spacing={1} mb={1}>
              <Phone fontSize="small" color="action" />
              <Typography variant="body2">{get(therapist, 'contact.phone_number')}</Typography>
            </Stack>

          </Stack>

          {/* Loại & giờ làm */}
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            mb={1}
          >
            <Stack direction="row" alignItems="center" spacing={1} mb={1}>
              <Timelapse fontSize="small" color="action" />
              <Typography variant="body2">
                {get(therapist, 'working_type') === 'parttime' ? 'Part-time' : 'Full-time'}
              </Typography>
            </Stack>
            <Typography variant="body2">{workingTimeToday}</Typography>
          </Stack>

          {/* Địa điểm */}
          <Stack direction="row" alignItems="center" spacing={1} mb={2}>
            <LocationOnOutlined fontSize="small" color="action" />
            <Typography variant="body2">
              {(() => {
                const therapistLocationIds = get(therapist, 'locations', []);
                if (!therapistLocationIds || therapistLocationIds.length === 0) {
                  return 'N/A';
                }

                const therapistLocations = therapistLocationIds
                  .map(locationId => {
                    const location = find(locations, { id: locationId });
                    return location ? location.name : null;
                  })
                  .filter(Boolean);

                return therapistLocations.length > 0 ? therapistLocations.join(', ') : 'N/A';
              })()}
            </Typography>
          </Stack>

          {/* Accordion dịch vụ */}
          <Accordion sx={{ boxShadow: 'none', padding: '0 !important' }}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls="services-content"
              id="services-header"
              sx={{
                '&.MuiAccordionSummary-root': {
                  padding: '0 !important',
                },
              }}
            >
              <Twilio />
              <Typography variant="subtitle1" className="ml-2">
                {services?.length} Services
              </Typography>
            </AccordionSummary>

            <AccordionDetails>
              <List disablePadding>
                {!sortedServices || sortedServices.length === 0 ? (
                  <ListItem disableGutters>
                    <ListItemText
                      primary="No services available"
                      primaryTypographyProps={{
                        variant: 'body2',
                        sx: {
                          fontSize: '20px',
                          color: 'black',
                          fontStyle: 'italic',
                        },
                      }}
                    />
                  </ListItem>
                ) : (
                  map(sortedServices, (service, idx) => (
                    <ListItem
                      key={idx}
                      disableGutters
                      sx={{
                        '&::before': {
                          content: '"•"',
                          color: 'text.secondary',
                          marginRight: '8px',
                          fontWeight: '500',
                          fontSize: '18px',
                        },
                      }}
                    >
                      <ListItemText
                        primary={service?.name}
                        primaryTypographyProps={{
                          variant: 'body2',
                          sx: { color: 'text.primary' },
                        }}
                      />
                    </ListItem>
                  ))
                )}
              </List>
            </AccordionDetails>
          </Accordion>
        </CardContent>
      </Card>

      {/* Popover xác nhận xóa therapist */}
    </>
  );
}
