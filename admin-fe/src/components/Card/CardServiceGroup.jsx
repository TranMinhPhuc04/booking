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
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  Popover,
  Button,
  Box,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { HairRemoval, Twilio } from '../Icons';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { get } from 'lodash';
import { CategoryServices } from '../../services';
import { useNotification } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { NOTIFICATION_DELETE_CATEGORY } from '../../helpers';
import { usePermissions } from '../../context/PermissionContext';

export default function CardServiceGroup({ service, subServices, getAllCategory }) {
  const { notification } = useNotification();
  const { canManage } = usePermissions();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [deleteConfirmAnchor, setDeleteConfirmAnchor] = useState(null);
  const canDelete = canManage('service_groups', 'delete');
  const canEdit = canManage('service_groups', 'edit');
  const open = Boolean(anchorEl);

  const handleMenuOpen = e => {
    setAnchorEl(e.currentTarget);
  };
  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleDeleteServiceGroup = async (id = '') => {
    try {
      const response = await CategoryServices.deleteCategory(id);
      if (response === NOTIFICATION_DELETE_CATEGORY.SUCCESS) {
        notification({ message: response, severity: 'success' });
        getAllCategory();
        handleMenuClose();
        setDeleteConfirmAnchor(null);
        return;
      }
      notification({ message: NOTIFICATION_DELETE_CATEGORY.ERROR, severity: 'error' });
      setDeleteConfirmAnchor(null);
      return;
    } catch (error) {
      console.error('Error creating service:', error);
      notification({ message: 'An unexpected error occurred!', severity: 'error' });
    }
  };

  const handleDeleteClick = e => {
    e.stopPropagation();
    setDeleteConfirmAnchor(e.currentTarget);
    handleMenuClose();
  };

  const handleConfirmDelete = () => {
    handleDeleteServiceGroup(get(service, 'id', ''));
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
          minHeight: '100px',
          flexDirection: 'column',
          gap: '22px',
          width: '100%',
          cursor: 'pointer',
        }}
      >
        <CardHeader
          sx={{ p: 0, alignItems: 'start' }}
          title={
            <Stack direction="column">
              <Stack direction="row" alignItems="center" sx={{ gap: '8px' }}>
                <HairRemoval />
                <Typography fontWeight={500} variant="body2">
                  {get(service, 'name')}
                </Typography>
                {get(service, 'visibility') && (
                  <Chip
                    size="small"
                    label={get(service, 'visibility') === 'public' ? 'Public' : 'Private'}
                    sx={{
                      height: 22,
                      ml: 1,
                      borderRadius: '6px',
                      fontSize: '12px',
                      textTransform: 'capitalize',
                      backgroundColor:
                        get(service, 'visibility') === 'public'
                          ? 'rgba(34, 197, 94, 0.12)'
                          : 'rgba(2, 132, 199, 0.12)',
                      color:
                        get(service, 'visibility') === 'public'
                          ? 'rgb(21, 128, 61)'
                          : 'rgb(3, 105, 161)',
                    }}
                  />
                )}
              </Stack>
            </Stack>
          }
          action={
            <Stack direction="row" alignItems="center" spacing={1}>
              {canEdit && (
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
              {(canDelete || canEdit) && (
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
                        navigate(`/tools/services-group/${get(service, 'id')}`, {
                          state: service,
                        });
                        handleMenuClose();
                      }}
                    >
                      Edit
                    </MenuItem>
                  )}
                  {canDelete && <MenuItem onClick={handleDeleteClick}>Delete</MenuItem>}
                </Menu>
              )}
            </Stack>
          }
        />

        <CardContent sx={{ p: '0 !important' }}>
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
                {subServices?.length} Services
              </Typography>
            </AccordionSummary>

            <AccordionDetails>
              <List disablePadding>
                {!subServices || subServices.length === 0 ? (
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
                  subServices.map(service => (
                    <ListItem
                      key={service.id}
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
                        primary={get(service, 'name')}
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
            Delete Service Group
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
