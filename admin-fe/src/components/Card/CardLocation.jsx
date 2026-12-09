// components/LocationCard.jsx
import React, { useState } from 'react';
import {
  Card,
  CardHeader,
  CardContent,
  IconButton,
  Stack,
  Typography,
  Menu,
  MenuItem,
  Box,
  Popover,
  Button,
} from '@mui/material';
import { IOSSwitch } from '../../themes/styled/SwitchIosStyled';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import { MapPin } from 'feather-icons-react';
import { Phone } from 'feather-icons-react';
import { Mail } from 'feather-icons-react';
import DirectionsOutlinedIcon from '@mui/icons-material/DirectionsOutlined';
import { get } from 'lodash';
import { LocationServices, RosterServices } from '../../services';
import { useNotification } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { pathRoutes } from '../../constants/breadcrumbPaths';
import moment from 'moment';
import { usePermissions } from '../../context/PermissionContext';
import { useTranslation } from 'react-i18next';

export default function LocationCard({ location, fetchLocations, setErrorModalOpen }) {
  const { notification } = useNotification();
  const { canView, canManage } = usePermissions();
  const canViewDetail = canView('locations', 'detail-page');
  const canDelete = canManage('locations', 'delete');
  const canEdit = canManage('locations', 'edit');
  const canEnable = canManage('locations', 'enable');
  const { t } = useTranslation('global');

  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [popoverAnchor, setPopoverAnchor] = useState(null);
  const [selectedLocationId, setSelectedLocationId] = useState(null);

  const open = Boolean(anchorEl);

  const handleMenuOpen = e => {
    e.stopPropagation();
    e.preventDefault();
    setAnchorEl(e.currentTarget);
  };
  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleUpateLocation = async (id = '', values) => {
    try {
      const isActive = get(values, 'status') === 'ACTIVE';

      // Nếu đang chuyển từ ACTIVE sang INACTIVE thì kiểm tra booking
      if (isActive) {
        const hasBookings = await checkLocationBookings(id);
        if (hasBookings) {
          setErrorModalOpen(true);
          return;
        }
      }

      const response = await LocationServices.updateLocations(id, {
        ...values,
        status: isActive ? 'INACTIVE' : 'ACTIVE',
      });

      notification({ message: 'Update location success', severity: 'success' });
      fetchLocations();
    } catch (error) {
      notification({ message: 'Update location failed', severity: 'error' });
    }
  };

  const handleCardClick = () => {
    if (canViewDetail) {
      navigate(pathRoutes.dynamicRoutes['locations/:id'].getPath(get(location, 'id')));
    }
  };

  const handleMenuClick = e => {
    e.stopPropagation();
    e.preventDefault();
  };

  const checkLocationBookings = async locationId => {
    try {
      const today = moment(new Date()).format('YYYY-MM-DD'); // Lấy ngày hiện tại theo format YYYY-MM-DD
      const threeMonthsLater = moment(new Date()).add(3, 'months').format('YYYY-MM-DD'); // Lấy ngày 3 tháng sau
      const response = await RosterServices.getListDataForBookingId({
        location_id: locationId,
        start_date: today,
        end_date: threeMonthsLater,
      });

      const bookings = response?.data?.data?.data?.service_bookings || [];

      return bookings.length > 0;
    } catch (error) {
      return false;
    }
  };

  const handleDeleteLocation = async locationId => {
    try {
      // Kiểm tra xem location có booking không
      const hasBookings = await checkLocationBookings(locationId);

      if (hasBookings) {
        setErrorModalOpen(true);
        return;
      }

      // Nếu không có booking thì mở popover xác nhận xóa
      setSelectedLocationId(locationId);
      // Tìm button Delete để làm anchor cho popover
      const deleteButton = document.querySelector(`[data-location-id="${locationId}"]`);
      setPopoverAnchor(deleteButton || document.activeElement);
    } catch (error) {
      setErrorModalOpen(true);
    }
  };

  const handleClosePopover = () => {
    setPopoverAnchor(null);
    setSelectedLocationId(null);
  };

  const handleConfirmDelete = async (id = '') => {
    try {
      const response = await LocationServices.deleteLocation(id);
      if (response === 'Location deleted successfully') {
        notification({ message: 'Location deleted successfully', severity: 'success' });
        fetchLocations();
        handleClosePopover();
        return;
      }
      notification({ message: response, severity: 'error' });
      return;
    } catch (error) {
      notification({ message: 'An unexpected error occurred!', severity: 'error' });
    }
  };

  const { address, contact } = location;
  return (
    <>
      <Card
        sx={{
          borderRadius: 2,
          backgroundColor: '#FFF',
          border: '1px solid #EBEBEB',
          px: '12px',
          py: '8px',
          display: 'flex',
          flexDirection: 'column',
          gap: '22px',
          width: '100%',
          cursor: canViewDetail ? 'pointer' : 'default',
        }}
        onClick={handleCardClick}
      >
        <CardHeader
          sx={{
            p: 0,
            '& .MuiCardHeader-action': {
              m: 0
            }
          }}
          title={
            <Stack direction="column">
              <Typography
                sx={{
                  fontSize: 20,
                  fontWeight: 600,
                  lineClamp: 2,
                  overflow: 'hidden',
                  // height: '62px',
                  height: '32px',
                }}
                variant="h6"
                component="div"
              >
                {get(location, 'name')}
              </Typography>
              {/* <Typography
              sx={{ fontSize: 12, fontWeight: 400 }}
              variant="subtitle2"
              color="text.secondary"
            >
              {`EDS Salon`}
            </Typography> */}
              <Stack
                sx={{
                  color: get(location, 'status') === 'ACTIVE' ? 'success.main' : 'error.main',
                  fontSize: 12,
                  alignItems: 'center',
                  mt: 2,
                  gap: 1,
                  flexDirection: 'row',
                }}
              >
                <FiberManualRecordIcon fontSize="inherit" />
                <Typography variant="body2">
                  {get(location, 'status') === 'ACTIVE' ? 'Active' : 'Inactive'}
                </Typography>
              </Stack>
            </Stack>
          }
          action={
            <Stack direction="row" alignItems="center" spacing={2} >
              {/* Toggle */}
              {canEnable && <IOSSwitch
                sx={{ m: 1 }}
                checked={get(location, 'status') === 'ACTIVE'}
                onClick={e => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleUpateLocation(get(location, 'id', ''), location);
                }}
                onChange={e => {
                  handleUpateLocation(get(location, 'id', ''), location);
                }}
              />}
              {/* Menu */}


              {(canEdit || canDelete) &&
                <>
                  <IconButton size="small" onClick={handleMenuOpen} sx={{
                    m: 0,
                    ml: 0,
                    p: 0
                  }}>
                    <MoreVertIcon fontSize="small" />
                  </IconButton>
                </>
              }
              <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleMenuClose}
                onClick={handleMenuClick}
                sx={{
                  '& .MuiPaper-root': {
                    width: '150px',
                  },
                }}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                {canEdit && (
                  <MenuItem
                    onClick={e => {
                      e.stopPropagation();
                      e.preventDefault();
                      handleMenuClose();
                      navigate(
                        pathRoutes.dynamicRoutes['locations/:id'].getPath(get(location, 'id'))
                      );
                    }}
                  >
                    {t('common.actions.edit', 'Edit')}
                  </MenuItem>
                )}
                {canDelete && (
                  <MenuItem
                    onClick={e => {
                      e.stopPropagation();
                      e.preventDefault();
                      handleDeleteLocation(get(location, 'id', ''));
                      handleMenuClose();
                    }}
                    data-location-id={get(location, 'id', '')}
                  >
                    {t('location.delete.action')}
                  </MenuItem>
                )}
              </Menu>

            </Stack>
          }
        />

        <CardContent sx={{ p: 0 }}>
          <div onClick={handleCardClick}>
            {/* Active status */}

            {/* Address */}
            <Stack
              direction="row"
              alignItems="flex-start"
              justifyContent="space-between"
              spacing={1}
              mb={2}
            >
              <Stack direction="row" alignItems="flex-start" sx={{ gap: '8px', flex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', pt: '2px' }}>
                  <MapPin size={18} color="#666666" />
                </Box>
                <Typography
                  fontWeight={500}
                  variant="body2"
                  sx={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    lineHeight: '1.4',
                  }}
                  className='line-clamp-1'
                >
                  {address.street},{address.state}, {address.city}, {address.country}
                </Typography>
              </Stack>
            </Stack>

            {/* Phone */}
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              mb={2}
            >
              <Stack direction="row" alignItems="center" sx={{ gap: '8px' }}>
                <Phone size={18} color="#666666" />
                <Typography fontWeight={500} variant="body2">
                  {contact.phone_number}
                </Typography>
              </Stack>
            </Stack>

            {/* Email */}
            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
              <Stack direction="row" alignItems="center" sx={{ gap: '8px' }}>
                <Mail size={18} color="#666666" />
                <Typography fontWeight={500} variant="body2">
                  {contact.email}
                </Typography>
              </Stack>
            </Stack>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Popover */}
      <Popover
        open={Boolean(popoverAnchor)}
        anchorEl={popoverAnchor}
        onClose={handleClosePopover}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
      >
        <Box sx={{ p: 2, minWidth: 200 }}>
          <Typography variant="body1" sx={{ mb: 2 }}>
            {t('location.delete.confirm')}
          </Typography>
          <Stack direction="row" spacing={2}>
            <Button
              variant="contained"
              color="error"
              size="small"
              onClick={() => handleConfirmDelete(selectedLocationId)}
            >
              {t('location.delete.action')}
            </Button>
            <Button variant="outlined" size="small" onClick={handleClosePopover}>
              {t('common.actions.cancel')}
            </Button>
          </Stack>
        </Box>
      </Popover>
    </>
  );
}
