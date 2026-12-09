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
  Chip,
  Popover,
  Button,
  Box,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import { get } from 'lodash';
import { Services } from '../../services';
import { useNotification } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { pathRoutes } from '../../constants/breadcrumbPaths';
import { IOSSwitch } from '../../themes/styled/SwitchIosStyled';
import { Tag } from 'feather-icons-react';
import { Clock } from 'feather-icons-react';
import formatCurrency from '../../utils/formatCurrency';
import { Tab } from '../Icons/Tab';
import { NOTIFICATION_DELETE_SERVICE, NOTIFICATION_UPDATE_SERVICE } from '../../helpers';
import { usePermissions } from '../../context/PermissionContext';

const tagColorMap = {
  Popular: 'info',
  Discount: 'secondary',
  New: 'success',
};

const visibilityColorMap = {
  public: 'grey',
  private: 'grey',
};

const serviceTypeColorMap = {
  treatment: 'primary',
  'touch-up': 'secondary',
};

const TagList = ({ tags = [] }) => {
  return (
    <Stack direction="row" spacing={1}>
      {tags.map(t => (
        <Chip key={t} label={t} size="small" color={tagColorMap[t] || 'default'} />
      ))}
    </Stack>
  );
};

export default function CardService({ service, serviceCategory, handleGetAllServices }) {
  const { notification } = useNotification();
  const { canManage, canView } = usePermissions();
  const canDelete = canManage('services', 'delete');
  const canEdit = canManage('services', 'edit');
  const canEnable = canManage('services', 'enable');
  const canViewPageDetail = canView('services', 'detail-page');
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [deleteConfirmAnchor, setDeleteConfirmAnchor] = useState(null);

  const open = Boolean(anchorEl);

  const handleMenuOpen = e => {
    setAnchorEl(e.currentTarget);
  };
  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleDeleteService = async (id = '') => {
    try {
      const response = await Services.deleteServices(id);
      if (response === NOTIFICATION_DELETE_SERVICE.SUCCESS) {
        notification({ message: response, severity: 'success' });
        handleGetAllServices();
        setDeleteConfirmAnchor(null);
        return;
      }
      notification({ message: NOTIFICATION_DELETE_SERVICE.ERROR, severity: 'error' });
      handleGetAllServices();
      setDeleteConfirmAnchor(null);
      return;
    } catch (error) {
      console.error('Error creating service:', error);
      notification({ message: 'An unexpected error occurred!', severity: 'error' });
    }
  };

  const handleUpateService = async (id = '', values) => {
    try {
      const isActive = get(values, 'status') === 'ACTIVE';
      const response = await Services.updateServices(id, {
        ...values,
        status: isActive ? 'INACTIVE' : 'ACTIVE',
      });

      if (response === NOTIFICATION_UPDATE_SERVICE.SUCCESS) {
        notification({ message: response, severity: 'success' });
        handleGetAllServices();
      } else {
        notification({ message: response, severity: 'error' });
      }
    } catch (error) {
      console.error('Error updating location:', error);
      notification({ message: 'An unexpected error occurred!', severity: 'error' });
    }
  };

  const handleDeleteClick = e => {
    e.stopPropagation();
    setDeleteConfirmAnchor(e.currentTarget);
    handleMenuClose();
  };

  const handleConfirmDelete = () => {
    handleDeleteService(get(service, 'id', ''));
  };

  const handleCancelDelete = () => {
    setDeleteConfirmAnchor(null);
  };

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
          cursor: canViewPageDetail ? 'pointer' : 'default',
        }}
        onClick={() => {
          if (canViewPageDetail) {
            navigate(`/tools/services/${get(service, 'id', '')}`);
          }
        }}
      >
        <CardHeader
          sx={{
            p: 0,
            minHeight: '100px',
            alignItems: 'start',
            '& .MuiCardHeader-action': { pr: '12px' },
          }}
          title={
            <Stack direction="column">
              <Typography
                className="line-clamp-2 mr-4 text-xl font-semibold"
                variant="h6"
                component="div"
              >
                {get(service, 'name')}
              </Typography>
              <Stack
                sx={{
                  color: get(service, 'status') === 'ACTIVE' ? 'success.main' : 'error.main',
                  fontSize: 12,
                  alignItems: 'center',
                  gap: 1,
                  flexDirection: 'row',
                }}
              >
                <FiberManualRecordIcon fontSize="inherit" />
                <Typography variant="body2">
                  {get(service, 'status') === 'ACTIVE' ? 'Active' : 'Inactive'}
                </Typography>
              </Stack>

              {get(service, 'is_complementary') && (
                <Stack direction="row" alignItems="center" sx={{ gap: '8px', my: 0.5 }}>
                  <Chip
                    label={'Complementary'}
                    size="small"
                    color={tagColorMap['Discount'] || 'default'}
                  />
                </Stack>
              )}
              {get(service, 'service_type') && (
                <Stack direction="row" alignItems="center" sx={{ gap: '8px', my: 0.5 }}>
                  <Chip
                    label={get(service, 'service_type') === 'treatment' ? 'Treatment' : 'Touch-up'}
                    size="small"
                    color={serviceTypeColorMap[get(service, 'service_type')] || 'default'}
                  />
                </Stack>
              )}
              <Stack direction="row" alignItems="center" sx={{ gap: '8px' }}>
                <Tab />
                <Typography fontWeight={500} variant="body2">
                  {get(serviceCategory, 'name')}
                </Typography>
              </Stack>
            </Stack>
          }
          action={
            <Stack direction="column" alignItems="flex-end" spacing={1}>
              <Stack direction="row" alignItems="center" spacing={1}>
                {canEnable && (
                  <IOSSwitch
                    sx={{ m: 1 }}
                    checked={get(service, 'status') === 'ACTIVE'}
                    onClick={e => {
                      e.stopPropagation();
                    }}
                    onChange={() => {
                      handleUpateService(get(service, 'id', ''), service);
                    }}
                  />
                )}
                {(canDelete || canEdit) && (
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
                )}
              </Stack>

              {get(service, 'visibility') && (
                <Chip
                  label={get(service, 'visibility') === 'public' ? 'Public' : 'Private'}
                  size="small"
                  color={visibilityColorMap[get(service, 'visibility')] || 'grey'}
                />
              )}
              <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={e => {
                  e.stopPropagation();
                  handleMenuClose();
                }}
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
                      navigate(
                        pathRoutes.dynamicRoutes['services/edit/:id'].getPath(get(service, 'id')),
                        {
                          state: service,
                        }
                      );
                    }}
                  >
                    Edit
                  </MenuItem>
                )}
                {canDelete && <MenuItem onClick={handleDeleteClick}>Delete</MenuItem>}
              </Menu>
            </Stack>
          }
        />

        <CardContent sx={{ p: '0 !important' }}>
          <Box>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              mb={2}
            >
              <Stack direction="row" alignItems="center" sx={{ gap: '8px' }}>
                <Tag size={18} color="#666666" />
                <Typography fontWeight={500} variant="body2">
                  Tags
                </Typography>
              </Stack>
              <TagList tags={get(service, 'tag', [])} />
            </Stack>

            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              mb={2}
            >
              <Stack direction="row" alignItems="center" sx={{ gap: '8px' }}>
                <Clock size={18} color="#666666" />
                <Typography fontWeight={500} variant="body2">
                  Duration
                </Typography>
              </Stack>
              <Typography fontWeight={500} variant="body2">
                {get(service, 'duration')} mins
              </Typography>
            </Stack>

            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              mb={2}
            >
              <Stack direction="row" alignItems="center" sx={{ gap: '8px' }}>
                <Clock size={18} color="#666666" />
                <Typography fontWeight={500} variant="body2">
                  Price
                </Typography>
              </Stack>
              <Typography fontWeight={500} variant="body2">
                {formatCurrency(get(service, 'price'))}
              </Typography>
            </Stack>
            {get(service, 'discount') && (
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={1}
                mb={2}
              >
                <Stack direction="row" alignItems="center" sx={{ gap: '8px' }}>
                  <Clock size={18} color="#666666" />
                  <Typography fontWeight={500} variant="body2">
                    Discount
                  </Typography>
                </Stack>
                <Typography fontWeight={500} variant="body2">
                  ${formatCurrency(get(service, 'discount'))}
                </Typography>
              </Stack>
            )}
          </Box>
        </CardContent>
      </Card>

      {/* Delete Confirmation Popover */}
      <Popover
        open={Boolean(deleteConfirmAnchor)}
        anchorEl={deleteConfirmAnchor}
        onClose={handleCancelDelete}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        PaperProps={{
          sx: {
            borderRadius: '8px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
            p: 2,
            minWidth: '280px',
          },
        }}
      >
        <Box>
          <Typography variant="h6" fontWeight={600} mb={1}>
            Delete Service
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Are you sure you want to delete "{get(service, 'name')}"? This action cannot be undone.
          </Typography>
          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button
              variant="outlined"
              onClick={handleCancelDelete}
              sx={{
                textTransform: 'none',
                borderRadius: '6px',
              }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={handleConfirmDelete}
              sx={{
                textTransform: 'none',
                borderRadius: '6px',
              }}
            >
              Delete
            </Button>
          </Stack>
        </Box>
      </Popover>
    </>
  );
}
