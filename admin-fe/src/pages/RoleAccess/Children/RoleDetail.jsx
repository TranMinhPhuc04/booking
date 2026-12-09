import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { Box, Paper, IconButton, Chip, Typography, Button, Popover, Stack } from '@mui/material';
import { Home, ChevronRight, Save, ArrowBack } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { RolesService } from '../../../services/Roles.services';
import PermissionManager from '../../../components/PermissionManager';
import { Trash } from 'feather-icons-react';
import { Delete } from '@mui/icons-material';
import { useNotification } from '../../../context/NotificationContext';

const RoleDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // State cho popover confirm delete
  const [deleteAnchorEl, setDeleteAnchorEl] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Hook cho notification
  const { notification } = useNotification();

  const breadcrumb = useMemo(
    () => (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <IconButton size="small" color="primary">
          <Home fontSize="small" />
        </IconButton>
        <ChevronRight fontSize="small" color="action" />
        <Typography variant="body2" color="text.secondary">
          Tools
        </Typography>
        <ChevronRight fontSize="small" color="action" />
        <Typography variant="body2" color="text.secondary">
          Role access
        </Typography>
        <ChevronRight fontSize="small" color="action" />
        <Chip
          label={`Role ${id}`}
          size="small"
          sx={{ backgroundColor: '#F36F40', color: 'white', fontWeight: 600 }}
        />
      </Box>
    ),
    [id]
  );

  const [permissionData, setPermissionData] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentPermissions, setCurrentPermissions] = useState({});

  useEffect(() => {
    const fetchPermissions = async () => {
      try {
        setLoading(true);
        const res = await RolesService.getPermissionByRoleId(id);
        console.log('RoleDetail API Response:', res);
        console.log('Permissions Data:', res.data.data.data.permissions);
        setPermissionData(res.data.data.data.permissions);
      } catch (error) {
        console.error('Error fetching permissions:', error);
      } finally {
        console.log('Setting loading to false');
        setLoading(false);
      }
    };

    fetchPermissions();
  }, [id]);

  // Function để save permissions
  const handleSavePermissions = useCallback(async () => {
    try {
      setSaving(true);

      console.log('Saving permissions:', currentPermissions);

      // Gọi API để cập nhật permissions
      const response = await RolesService.updatePermissionForRoleId(id, {
        permissions: currentPermissions,
      });

      // Kiểm tra response và hiển thị thông báo
      if (response?.data?.success) {
        notification({
          message: response.data.message || 'Role permissions updated successfully',
          severity: 'success',
          duration: 3000,
        });
      } else {
        throw new Error('Failed to update permissions');
      }
    } catch (error) {
      console.error('Error saving permissions:', error);
      notification({
        message: 'Failed to update role permissions. Please try again.',
        severity: 'error',
        duration: 4000,
      });
    } finally {
      setSaving(false);
    }
  }, [id, notification, currentPermissions]);

  // Handler cho việc mở popover confirm delete
  const handleDeleteClick = useCallback(event => {
    setDeleteAnchorEl(event.currentTarget);
  }, []);

  // Handler cho việc đóng popover confirm delete
  const handleDeleteClose = useCallback(() => {
    setDeleteAnchorEl(null);
  }, []);

  // Handler cho việc xác nhận xóa role
  const handleConfirmDelete = useCallback(async () => {
    try {
      setIsDeleting(true);
      const response = await RolesService.deleteRole(id);

      // Hiển thị thông báo thành công
      notification({
        message: 'Role deleted successfully',
        severity: 'success',
        duration: 3000,
      });

      // Navigate về trang role access sau khi xóa thành công
      navigate('/tools/role-access');
    } catch (error) {
      console.error('Error deleting role:', error);
      notification({
        message: 'Failed to delete role. Please try again.',
        severity: 'error',
        duration: 4000,
      });
    } finally {
      setIsDeleting(false);
      setDeleteAnchorEl(null);
    }
  }, [id, navigate, notification]);

  if (loading) {
    return (
      <Box
        sx={{
          p: 3,
          backgroundColor: '#fafafa',
          minHeight: '100vh',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Typography>Loading permissions...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, backgroundColor: '#fafafa', minHeight: '100vh', margin: '0 auto' }}>
      <Box>
        <Paper sx={{ p: 3, mb: 3, borderRadius: 2, maxWidth: '824px' }}>
          {/* Role management */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <IconButton
                onClick={() => navigate('/tools/role-access')}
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
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#181D27' }}>
                Role management
              </Typography>
            </Box>
            <Box>
              <Button
                variant="text"
                startIcon={<Delete />}
                className="mr-2"
                onClick={handleDeleteClick}
                disabled={isDeleting}
                sx={{
                  fontWeight: 600,
                  color: '#F04438',
                  '&:hover': {
                    background: 'unset',
                    color: '#F04438',
                  },
                }}
              >
                {isDeleting ? 'Deleting...' : 'Delete role'}
              </Button>
              <Button
                variant="contained"
                startIcon={<Save />}
                onClick={handleSavePermissions}
                disabled={saving}
                sx={{
                  backgroundColor: '#F36F40',
                  '&:hover': { backgroundColor: '#E55A2B' },
                  fontWeight: 600,
                }}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </Box>
          </Box>
        </Paper>
        <PermissionManager permissions={permissionData} onDataChange={setCurrentPermissions} />
      </Box>

      {/* Popover confirm delete */}
      <Popover
        open={Boolean(deleteAnchorEl)}
        anchorEl={deleteAnchorEl}
        onClose={handleDeleteClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        PaperProps={{
          sx: {
            p: 2,
            minWidth: 300,
            borderRadius: 2,
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
          },
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#181D27', mb: 1 }}>
            Confirm Delete Role
          </Typography>
          <Typography variant="body2" sx={{ color: '#6B7280', mb: 3 }}>
            Are you sure you want to delete this role? This action cannot be undone.
          </Typography>
          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button
              variant="outlined"
              onClick={handleDeleteClose}
              disabled={isDeleting}
              sx={{
                borderColor: '#D1D5DB',
                color: '#6B7280',
                '&:hover': {
                  borderColor: '#9CA3AF',
                  backgroundColor: '#F9FAFB',
                },
              }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              sx={{
                backgroundColor: '#F04438',
                '&:hover': {
                  backgroundColor: '#D92D20',
                },
                '&:disabled': {
                  backgroundColor: '#FCA5A5',
                },
              }}
            >
              {isDeleting ? 'Deleting...' : 'Delete Role'}
            </Button>
          </Stack>
        </Box>
      </Popover>
    </Box>
  );
};

export default RoleDetail;
