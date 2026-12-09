import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Switch,
  FormControl,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  IconButton,
  Autocomplete,
} from '@mui/material';
import {
  PersonOutline as PersonOutlineIcon,
  MailOutline as MailOutlineIcon,
  ExpandMore,
  ArrowBack,
  Close,
} from '@mui/icons-material';
import { map, get, isEqual } from 'lodash';
import SelectMultiple from '../../../components/Select/SelectMultiple';
import UserCheckIcon from '../../../assets/svg/user-check-01.svg';
import { RolesService } from '../../../services/Roles.services';
import PermissionManager from '../../../components/PermissionManager';
import useDebounce from '../../../hooks/useDebounce';
import { useNotification } from './../../../context/NotificationContext';
import { useLocation } from '../../../context/LocationContext';
import { usePermissions } from '../../../context/PermissionContext';
import { useTranslation } from 'react-i18next';

const EditAccess = ({ staff, onBack }) => {
  const { notification } = useNotification();
  const { t, i18n } = useTranslation('global');
  const tKey = (key, def) => t(`roleAccess.editAccess.${key}`, { defaultValue: def });

  // Object state để quản lý tất cả thông tin staff
  const [staffState, setStaffState] = useState({
    isActive: staff?.staff?.status === 'ACTIVE',
    name: staff?.staff?.name || '',
    email: staff?.staff?.email || '',
    role:
      typeof staff?.staff?.role === 'string'
        ? staff?.staff?.role
        : staff?.staff?.role?.display_name || staff?.staff?.role?.name || 'No Role',
  });

  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [modalRole, setModalRole] = useState(
    staff?.staff?.role?.display_name || staff?.staff?.role?.name || staff?.staff?.role || 'No Role'
  );
  const [isSaving, setIsSaving] = useState(false);
  const [currentPermissions, setCurrentPermissions] = useState(staff?.permissions || {});
  const [initialPermissions, setInitialPermissions] = useState(staff?.permissions || {});
  const [roles, setRoles] = useState([]);
  const [roleSearchTerm, setRoleSearchTerm] = useState('');
  const [selectedLocationIds, setSelectedLocationIds] = useState([]);
  const [initialLocationIds, setInitialLocationIds] = useState([]);

  const { locations } = useLocation();
  const { canManage } = usePermissions();

  const canManageLocations = canManage('locations', 'assign_location_to_employee');

  const debouncedSearchTerm = useDebounce(roleSearchTerm, 500);

  const hasPermissionChanged = useMemo(
    () => !isEqual(currentPermissions, initialPermissions),
    [currentPermissions, initialPermissions]
  );

  const hasLocationChanged = useMemo(() => {
    const currentSorted = [...selectedLocationIds].sort();
    const initialSorted = [...initialLocationIds].sort();
    return !isEqual(currentSorted, initialSorted);
  }, [selectedLocationIds, initialLocationIds]);

  const isSaveDisabled = isSaving || (!hasPermissionChanged && !hasLocationChanged);

  // Handle Save
  const handleSave = async () => {
    try {
      setIsSaving(true);

      if (!hasPermissionChanged && !hasLocationChanged) return;

      // Gọi API theo OR logic: chỉ gọi cái nào thay đổi
      if (hasPermissionChanged) {
        const saveData = { permissions: currentPermissions };
        await RolesService.updatePermissionForUserId(staff.staff.id, saveData);
      }

      // Chỉ gọi locations nếu có quyền và có thay đổi locations
      if (canManageLocations && hasLocationChanged) {
        try {
          await RolesService.applyLocations(staff.staff.id, selectedLocationIds);
        } catch (locationError) {
          console.error('Failed to apply locations:', locationError);
          notification({
            message: tKey(
              'notifications.permissionsLocationsPartial',
              'Permissions saved but failed to update locations. Please try again.'
            ),
            severity: 'warning',
            duration: 4000,
          });
          return;
        }
      }

      notification({
        message:
          hasPermissionChanged && hasLocationChanged
            ? tKey(
                'notifications.permissionsAndLocationsSuccess',
                'Permissions and locations updated successfully!'
              )
            : hasPermissionChanged
            ? tKey('notifications.permissionsSuccess', 'Permissions updated successfully!')
            : tKey('notifications.locationsSuccess', 'Locations updated successfully!'),
        severity: 'success',
        duration: 3000,
      });
      // Cập nhật lại trạng thái gốc sau khi lưu thành công
      if (hasPermissionChanged) {
        setInitialPermissions(currentPermissions);
      }
      if (hasLocationChanged) {
        setInitialLocationIds(selectedLocationIds);
      }
    } catch (error) {
      console.error('Failed to save permissions:', error);
      notification({
        message: tKey('notifications.permissionsError', 'Failed to save permissions. Please try again.'),
        severity: 'error',
        duration: 4000,
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Handle update role
  const handleUpdateRole = async () => {
    try {
      const selectedRole = roles.find(role => role.name === modalRole);
      if (!selectedRole) {
        notification({
          message: tKey('notifications.roleInvalid', 'Please select a valid role'),
          severity: 'warning',
          duration: 3000,
        });
        return;
      }

      await RolesService.updateUserRole(staff.staff.id, selectedRole.id);

      notification({
        message: tKey('notifications.roleSuccess', 'Role updated successfully!'),
        severity: 'success',
        duration: 3000,
      });
      setStaffState(prev => ({ ...prev, role: modalRole }));
      setIsRoleModalOpen(false);
      
      window.location.reload();
    } catch (error) {
      console.error('Failed to update role:', error);
      notification({
        message: tKey('notifications.roleError', 'Failed to update role. Please try again.'),
        severity: 'error',
        duration: 4000,
      });
    }
  };

  // Fetch roles khi search term thay đổi
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const response = await RolesService.getAllRole(debouncedSearchTerm);
        const apiRoles = Array.isArray(response?.data?.data?.data) ? response.data.data.data : [];
        setRoles(apiRoles);
      } catch (error) {
        console.error('Error fetching roles:', error);
        setRoles([]);
      }
    };

    fetchRoles();
  }, [debouncedSearchTerm]);

  // Đồng bộ lại khi staff thay đổi - sử dụng data từ props
  useEffect(() => {
    if (!staff) return;

    // Cập nhật staff state
    setStaffState({
      isActive: staff?.staff?.status === 'ACTIVE',
      name: staff?.staff?.name || '',
      email: staff?.staff?.email || '',
      role:
        typeof staff?.staff?.role === 'string'
          ? staff?.staff?.role
          : staff?.staff?.role?.display_name || staff?.staff?.role?.name || 'No Role',
      locations: staff?.staff?.locations || [],
    });

    setModalRole(
      staff?.staff?.role?.display_name ||
        staff?.staff?.role?.name ||
        staff?.staff?.role ||
        'No Role'
    );

    // Sử dụng permissions từ props nếu có
    if (staff?.permissions && Object.keys(staff.permissions).length > 0) {
      setCurrentPermissions(staff.permissions);
      setInitialPermissions(staff.permissions);
    }

    // Sử dụng locations từ props nếu có
    if (staff?.staff?.locations && Array.isArray(staff.staff.locations) && staff.staff.locations.length > 0) {
      const locationIds = staff.staff.locations.map(loc => loc.id || loc);
      setSelectedLocationIds(locationIds);
      setInitialLocationIds(locationIds);
    }
  }, [staff]);

  // Chỉ fetch từ API nếu thiếu permissions hoặc locations (fallback cho reload scenario)
  useEffect(() => {
    const fetchMissingData = async () => {
      if (!staff?.staff?.id) return;

      const needsPermissions = !staff?.permissions || Object.keys(staff.permissions).length === 0;
      const needsLocations =
        !staff?.staff?.locations || !Array.isArray(staff.staff.locations) || staff.staff.locations.length === 0;

      // Chỉ fetch nếu thiếu data
      if (!needsPermissions && !needsLocations) return;

      try {
        const response = await RolesService.getPermissionByUserId(staff.staff.id);
        const responseData = response?.data?.data;

        if (needsPermissions && responseData?.permissions) {
          setCurrentPermissions(responseData.permissions);
          setInitialPermissions(responseData.permissions);
        }

        if (needsLocations && responseData?.locations && Array.isArray(responseData.locations)) {
          const locationIds = responseData.locations.map(loc => loc.id);
          setSelectedLocationIds(locationIds);
          setInitialLocationIds(locationIds);
        }
      } catch (error) {
        console.error('Failed to fetch user permissions and locations:', error);
        notification({
          message: 'Failed to load user permissions and locations.',
          severity: 'error',
          duration: 4000,
        });
      }
    };

    fetchMissingData();
  }, [staff?.staff?.id, staff?.permissions, staff?.staff?.locations, notification]);

  // Handle change locations
  const handleChangeLocations = event => {
    const newLocationIds = event.target.value;
    setSelectedLocationIds(newLocationIds);
  };

  // Prepare locations options for SelectMultiple/SelectSingle
  const locationsOptions = map(locations, location => ({
    value: get(location, 'id', ''),
    label: get(location, 'name', ''),
  }));

  return (
    <Box sx={{ maxWidth: 1043, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {onBack && (
            <IconButton
              onClick={onBack}
              sx={{
                padding: '8px',
                borderRadius: '6px',
                '&:hover': {
                  backgroundColor: 'rgba(0, 0, 0, 0.04)',
                },
              }}
            >
              <ArrowBack sx={{ fontSize: '20px', color: '#A4A7AE' }} />
            </IconButton>
          )}
          <Typography variant="h4" sx={{ fontSize: '30px', fontWeight: 600, color: '#181D27' }}>
            {staffState.name}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            onClick={onBack}
            sx={{
              borderColor: '#D5D7DA',
              color: '#414651',
              fontSize: '12px',
              fontWeight: 500,
              textTransform: 'none',
              padding: '5px 14px',
              borderRadius: '8px',
            }}
          >
            {tKey('actions.cancel', 'Cancel')}
          </Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={isSaveDisabled}
            sx={{
              backgroundColor: '#e04f16',
              fontSize: '14px',
              fontWeight: 500,
              textTransform: 'none',
              padding: '5px 14px',
              borderRadius: '8px',
              '&:hover': {
                backgroundColor: '#c73c0d',
              },
              '&:disabled': {
                backgroundColor: '#D5D7DA',
                color: '#717680',
              },
            }}
          >
            {isSaving ? tKey('actions.saving', 'Saving...') : tKey('actions.save', 'Save')}
          </Button>
        </Box>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Active Toggle - Hidden */}
      {/* <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
        <Typography variant="body2" sx={{ fontSize: '14px', fontWeight: 500, color: '#414651' }}>
          {tKey('labels.active', 'Active')}
        </Typography>
        <Switch
          checked={staffState.isActive}
          onChange={e => setStaffState(prev => ({ ...prev, isActive: e.target.checked }))}
          sx={{
            '& .MuiSwitch-switchBase.Mui-checked': {
              color: '#e04f16',
              '& + .MuiSwitch-track': {
                backgroundColor: '#e04f16',
              },
            },
          }}
        />
      </Box> */}

      {/* Login Information */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
          {/* Left - Labels (30%) */}
          <Box sx={{ width: '40%' }}>
            <Typography
              variant="body2"
              sx={{ fontSize: '14px', fontWeight: 600, color: '#414651', mb: 0.5 }}
            >
              {tKey('labels.loggedInAs.label', 'Logged in as')}
            </Typography>
            <Typography variant="body2" sx={{ fontSize: '14px', color: '#535862' }}>
              {tKey(
                'labels.loggedInAs.description',
                'Staff can access with their own username log in from any device at any time.'
              )}
            </Typography>
          </Box>

          {/* Right - Input fields (70%) */}
          <Box sx={{ width: '60%', display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              fullWidth
              value={staffState.name}
              disabled
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutlineIcon sx={{ fontSize: 20, color: '#A4A7AE' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  backgroundColor: '#FAFAFA',
                  borderRadius: '8px',
                  '& fieldset': {
                    borderColor: '#D5D7DA',
                  },
                },
              }}
            />
            <TextField
              fullWidth
              value={staffState.email}
              disabled
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <MailOutlineIcon sx={{ fontSize: 20, color: '#A4A7AE' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  backgroundColor: '#FAFAFA',
                  borderRadius: '8px',
                  '& fieldset': {
                    borderColor: '#D5D7DA',
                  },
                },
              }}
            />
          </Box>
        </Box>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Role Section */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
          {/* Left - Labels (40%) */}
          <Box sx={{ width: '40%' }}>
            <Typography
              variant="body2"
              sx={{ fontSize: '14px', fontWeight: 600, color: '#414651', mb: 0.5 }}
            >
              {tKey('labels.role.label', 'Role')}
            </Typography>
            <Typography variant="body2" sx={{ fontSize: '14px', color: '#535862' }}>
              {tKey('labels.role.description', 'Assign access levels to staff by role.')}
            </Typography>
          </Box>

          {/* Right - Text left, button right (60%) */}
          <Box sx={{ width: '60%' }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                border: '1px solid #D5D7DA',
                borderRadius: '10px',
                height: 56,
                px: 2,
              }}
            >
              <Typography sx={{ fontSize: '18px', color: '#181D27' }}>
                {typeof staffState.role === 'string'
                  ? staffState.role
                  : staffState.role?.display_name || staffState.role?.name || 'No Role'}
              </Typography>
              <Button
                variant="text"
                onClick={() => {
                  const roleName =
                    typeof staffState.role === 'string'
                      ? staffState.role
                      : staffState.role?.display_name || staffState.role?.name || 'No Role';
                  setModalRole(roleName);
                  setIsRoleModalOpen(true);
                }}
                sx={{ color: '#e04f16', textTransform: 'none', fontWeight: 600 }}
              >
                {tKey('actions.change', 'Change')}
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Change location */}
      {canManageLocations && (
        <>
          <Divider sx={{ mb: 3 }} />

          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
              {/* Left */}
              <Box sx={{ width: '40%' }}>
                <Typography
                  variant="body2"
                  sx={{ fontSize: '14px', fontWeight: 600, color: '#414651', mb: 0.5 }}
                >
                  {tKey('labels.location.label', 'Location')}
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '14px', color: '#535862' }}>
                  {tKey('labels.location.description', 'Change the staff location.')}
                </Typography>
              </Box>

              <Box sx={{ width: '60%' }}>
                <SelectMultiple
                  name="locations"
                  value={selectedLocationIds}
                  onChange={handleChangeLocations}
                  options={locationsOptions}
                  placeholder={tKey('placeholders.selectLocations', 'Select locations')}
                  disabled={staff?.staff?.roleCode === 'therapist'}
                />
              </Box>
            </Box>
          </Box>
        </>
      )}

      {/* Change role modal */}
      <Dialog
        open={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        maxWidth="xs"
        PaperProps={{
          sx: {
            borderRadius: '12px',
            width: '350px',
          },
        }}
      >
        <DialogTitle sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'left' }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '12px',
                  background: '#FAFAFA',
                  border: '1px solid #E9EAEB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '10px',
                }}
              >
                <img src={UserCheckIcon} alt="User check" style={{ width: 24, height: 24 }} />
              </Box>
              <Typography sx={{ fontWeight: 600, fontSize: '18px', color: '#181D27' }}>
                {tKey('modals.changeRole.title', 'Change role')}
              </Typography>
              <Typography sx={{ fontSize: '14px', color: '#535862' }}>
                {tKey('modals.changeRole.description', 'Change the staff role.')}
              </Typography>
            </Box>
            <IconButton
              onClick={() => setIsRoleModalOpen(false)}
              sx={{
                alignSelf: 'flex-start',
                marginTop: '4px',
              }}
            >
              <Close sx={{ color: '#98A2B3' }} />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 0, mb: 1 }}>
          <Autocomplete
            value={roles.find(role => role.name === modalRole) || null}
            onChange={(event, newValue) => {
              setModalRole(newValue?.name || '');
            }}
            onInputChange={(event, newInputValue) => {
              setRoleSearchTerm(newInputValue);
            }}
            options={roles}
            getOptionLabel={option => option.name || ''}
            renderInput={params => (
              <TextField
                {...params}
                placeholder={tKey('placeholders.searchRoles', 'Search roles...')}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    py: 1,
                    px: 2,
                    fontSize: '16px',
                    color: '#181D27',
                    '& fieldset': {
                      borderColor: '#D5D7DA',
                    },
                    '&:hover fieldset': {
                      borderColor: '#A4A7AE',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#e04f16',
                    },
                  },
                }}
              />
            )}
            renderOption={(props, option) => (
              <Box component="li" {...props}>
                {option.name}
              </Box>
            )}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 2, gap: 1 }}>
          <Button
            variant="outlined"
            onClick={() => setIsRoleModalOpen(false)}
            sx={{
              borderColor: '#D5D7DA',
              color: '#414651',
              textTransform: 'none',
              borderRadius: '8px',
              fontWeight: 500,
              flex: 1,
              '&:hover': {
                borderColor: '#a4a7ae',
                color: '#333',
              },
            }}
          >
            {tKey('actions.cancel', 'Cancel')}
          </Button>
          <Button
            variant="contained"
            onClick={handleUpdateRole}
            disabled={modalRole === staffState.role}
            sx={{
              backgroundColor: '#f36f40',
              textTransform: 'none',
              borderRadius: '8px',
              fontWeight: 500,
              flex: 1,
              '&:hover': { backgroundColor: '#d55d2f' },
              '&:disabled': {
                backgroundColor: '#D5D7DA',
                color: '#717680',
              },
            }}
          >
            {tKey('actions.update', 'Update')}
          </Button>
        </DialogActions>
      </Dialog>

      <Divider sx={{ mb: 3 }} />

      {/* Permission Manager */}
      <PermissionManager permissions={staff?.permissions} onDataChange={setCurrentPermissions} />
    </Box>
  );
};

export default EditAccess;
