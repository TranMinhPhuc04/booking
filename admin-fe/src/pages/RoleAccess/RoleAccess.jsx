import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  InputAdornment,
  Tabs,
  Tab,
  IconButton,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { Search, Add, Edit, Home, ChevronRight } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { getDynamicRoutePath } from '../../constants/breadcrumbPaths';
import { useTitle, useDebounce } from '../../hooks';
import ModalAddRole from './Children/ModalAddRole';
import TableUserPermissions from './Children/TableUserPermissions';
import { RolesService } from '../../services/Roles.services';
import { useNotification } from '../../context/NotificationContext';
import { get } from 'lodash';
import { useTranslation } from 'react-i18next';

const formatDate = isoString => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  };
  return `${date.toLocaleString('en-US', options)}`;
};

const RoleAccess = () => {
  useTitle('Role Access');
  const { t } = useTranslation('global');
  const tRole = (key, def) => t(`roleAccess.editAccess.${key}`, { defaultValue: def });
  const [searchTerm, setSearchTerm] = useState('');
  const [staffSearchTerm, setStaffSearchTerm] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState('all');
  const [activeTab, setActiveTab] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [roles, setRoles] = useState([]);
  const { notification } = useNotification();
  const navigate = useNavigate();

  // Debounce search term to avoid calling API on every keystroke
  const debouncedStaffSearchTerm = useDebounce(staffSearchTerm, 500);

  // Handle edit access
  const handleEditAccess = useCallback(
    ({ staff, permissions }) => {
      navigate('/tools/role-access/account', {
        state: {
          activeTab: 1, // Staff access tab
          showEditAccess: true,
          selectedStaff: { staff, permissions },
        },
      });
    },
    [navigate]
  );

  const handleGetAllRoles = useCallback(async () => {
    const response = await RolesService.getAllRole();
    console.log(response);
    const apiRoles = Array.isArray(response?.data?.data.data) ? response.data.data.data : [];
    console.log(apiRoles);
    setRoles(apiRoles);
  }, []);

  useEffect(() => {
    handleGetAllRoles();
  }, [handleGetAllRoles]);

  const rolesData = useMemo(() => {
    const mapped = roles.map((role, index) => ({
      id: role.id,
      index: index + 1,
      roleName: role.name,
      users: Array.isArray(role.users) ? role.users.length : (role.user_count ?? 0),
      createdAt: formatDate(role.created_at),
      lastUpdated: formatDate(role.updated_at),
    }));

    const filtered = searchTerm
      ? mapped.filter(r => `${r.roleName}`.toLowerCase().includes(searchTerm.toLowerCase()))
      : mapped;
    return filtered;
  }, [roles, searchTerm]);


  const handleClickEdit = row => {
    if (!row?.id) return;
    const path = getDynamicRoutePath('role-access/:id', row.id);
    if (!path) return;
    navigate(path);
  };

  const columns = [
    {
      field: 'index',
      headerName: '#',
      flex: 0.1,
      minWidth: 60,
      maxWidth: 80,
      headerAlign: 'center',
      align: 'center',
      renderCell: params => (
        <Typography
          variant="body2"
          sx={{
            fontSize: '14px',
            fontWeight: 400,
            color: '#535862',
            lineHeight: '20px',
          }}
        >
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'roleName',
      headerName: 'Role name',
      flex: 0.5,
      minWidth: 200,
      headerAlign: 'left',
      align: 'left',
      renderCell: params => (
        <Typography
          variant="body2"
          sx={{
            fontSize: '14px',
            fontWeight: 500,
            color: '#181D27',
            lineHeight: '20px',
          }}
        >
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'users',
      headerName: 'Users',
      flex: 0.2,
      minWidth: 80,
      maxWidth: 120,
      headerAlign: 'center',
      align: 'center',
      renderCell: params => (
        <Typography
          variant="body2"
          sx={{
            fontSize: '14px',
            fontWeight: 400,
            color: '#535862',
            lineHeight: '20px',
          }}
        >
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'createdAt',
      headerName: 'Created at',
      flex: 0.3,
      minWidth: 180,
      headerAlign: 'left',
      align: 'left',
      renderCell: params => (
        <Typography
          variant="body2"
          sx={{
            fontSize: '14px',
            fontWeight: 400,
            color: '#535862',
            lineHeight: '20px',
          }}
        >
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'lastUpdated',
      headerName: 'Last updated',
      flex: 0.3,
      minWidth: 180,
      headerAlign: 'left',
      align: 'left',
      renderCell: params => (
        <Typography
          variant="body2"
          sx={{
            fontSize: '14px',
            fontWeight: 400,
            color: '#535862',
            lineHeight: '20px',
          }}
        >
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'actions',
      headerName: '',
      flex: 0.5,
      minWidth: 80,
      maxWidth: 100,
      sortable: false,
      renderCell: params => (
        <Box
          sx={{ display: 'flex', justifyContent: 'flex-end', width: '100%', paddingRight: '24px' }}
        >
          <IconButton
            size="small"
            sx={{
              padding: '6px',
              borderRadius: '6px',
              '&:hover': {
                backgroundColor: 'rgba(0, 0, 0, 0.04)',
              },
            }}
            onClick={() => handleClickEdit(params.row)}
          >
            <Edit
              sx={{
                fontSize: '16px',
                color: '#A4A7AE',
                '&:hover': {
                  color: '#717680',
                },
              }}
            />
          </IconButton>
        </Box>
      ),
    },
  ];

  const handleTabChange = (_, newValue) => {
    setActiveTab(newValue);
  };

  const handleSearchChange = event => {
    setSearchTerm(event.target.value);
  };

  const handleAddRole = () => {
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
  };

  const handleSaveRole = async roleData => {
    try {
      const payload = {
        name: roleData.roleName,
        is_super_admin: !!roleData.fullAccess,
      };
      const res = await RolesService.createNewRole(payload);
      console.log(res.data.message);
      if (get(res, 'data.message') === 'Role created successfully') {
        notification({ message: 'Create role successfully', severity: 'success', duration: 1500 });
        await handleGetAllRoles();
        setModalOpen(false);
      } else {
        notification({ message: 'Create role failed', severity: 'error', duration: 2000 });
      }
    } catch {
      notification({ message: 'Create role failed', severity: 'error', duration: 2000 });
    }
  };

  return (
    <Box sx={{ p: 3, minHeight: '100vh' }}>
      {/* Page Header */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
        {/* Tab Buttons and Controls */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 3,
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            sx={{
              '& .MuiTabs-indicator': {
                backgroundColor: '#F36F40',
              },
            }}
          >
            <Tab
              label={tRole('page.tabs.roleManagement', 'Role management')}
              sx={{
                backgroundColor: activeTab === 0 ? 'white' : 'transparent',
                borderRadius: '6px',
                marginRight: '4px',
                fontWeight: 600,
                color: activeTab === 0 ? '#F36F40' : '#717680',
                '&.Mui-selected': {
                  color: '#F36F40',
                },
              }}
            />
            <Tab
              label={tRole('page.tabs.staffAccess', 'Staff access')}
              sx={{
                backgroundColor: activeTab === 1 ? 'white' : 'transparent',
                borderRadius: '6px',
                fontWeight: 600,
                color: activeTab === 1 ? '#F36F40' : '#717680',
                '&.Mui-selected': {
                  color: '#F36F40',
                },
              }}
            />
          </Tabs>

          {/* Search and Filter Controls for Staff Access */}
          {activeTab === 1 && (
            <Box
              sx={{
                display: 'flex',
                gap: 2,
                flexWrap: 'wrap',
                '& > *': {
                  minWidth: { xs: '100%', sm: 'auto' },
                },
                '@media (max-width: 600px)': {
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  width: '100%',
                },
              }}
            >
              <TextField
                placeholder={tRole('page.filters.searchByName', 'Search by name')}
                value={staffSearchTerm}
                onChange={e => setStaffSearchTerm(e.target.value)}
                size="small"
                sx={{
                  width: { xs: '100%', sm: 320 },
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '8px',
                    '& fieldset': {
                      borderColor: '#D5D7DA',
                    },
                  },
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                }}
              />
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  border: '1px solid #D5D7DA',
                  borderRadius: '8px',
                  width: { xs: '100%', sm: 320, height: '35px' },
                  backgroundColor: 'white',
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={{
                    px: 2,
                    py: 1.5,
                    backgroundColor: '#FAFAFA',
                    borderRight: '1px solid #D5D7DA',
                    minWidth: 'fit-content',
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: '14px',
                      color: '#535862',
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tRole('page.filters.roleLabel', 'Role')}
                  </Typography>
                </Box>
                <FormControl
                  size="small"
                  sx={{
                    flex: 1,
                    '& .MuiInputBase-root': {
                      border: 'none',
                      '& fieldset': {
                        border: 'none',
                      },
                      '&:hover fieldset': {
                        border: 'none',
                      },
                      '&.Mui-focused fieldset': {
                        border: 'none',
                      },
                    },
                  }}
                >
                  <Select
                    value={staffRoleFilter}
                    onChange={e => setStaffRoleFilter(e.target.value)}
                    displayEmpty
                    sx={{
                      '& .MuiSelect-select': {
                        py: 1.5,
                        px: 2,
                        fontSize: '14px',
                        color: '#181D27',
                      },
                      '& .MuiOutlinedInput-notchedOutline': {
                        border: 'none',
                      },
                    }}
                  >
                    <MenuItem value="all">{tRole('page.filters.allRoles', 'All roles')}</MenuItem>
                    {roles.map(role => (
                      <MenuItem key={role.id} value={role.name}>
                        {role.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Box>
          )}
        </Box>

        {/* Search and Add Button - Only show for Role management tab */}
        {activeTab === 0 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <TextField
              placeholder={tRole('page.filters.searchByRoleName', 'Search by role name')}
              value={searchTerm}
              onChange={handleSearchChange}
              size="small"
              sx={{
                width: 230,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '8px',
                  '& fieldset': {
                    borderColor: '#D5D7DA',
                  },
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleAddRole}
              sx={{
                backgroundColor: '#F36F40',
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 600,
                '&:hover': {
                  backgroundColor: '#E55A2B',
                },
              }}
            >
              {tRole('page.actions.addRole', 'Add Role')}
            </Button>
          </Box>
        )}
      </Paper>

      {/* Data Table */}
      {activeTab === 0 ? (
        <Paper sx={{ borderRadius: '12px', overflow: 'hidden', boxShadow: 'none' }}>
          <DataGrid
            rows={rolesData}
            columns={columns}
            getRowId={row => row.id}
            disableRowSelectionOnClick
            disableColumnMenu
            hideFooter
            autoHeight
            sx={{
              border: 0,
              '& .MuiDataGrid-columnHeaders': {
                backgroundColor: '#FAFAFA',
                borderBottom: '1px solid #E9EAEB',
                minHeight: '48px !important',
              },
              '& .MuiDataGrid-columnHeader': {
                backgroundColor: '#FAFAFA',
                color: '#717680',
                fontWeight: 600,
                fontSize: '12px',
                lineHeight: '18px',
                padding: '12px 24px',
                '&:focus': {
                  outline: 'none',
                },
              },
              '& .MuiDataGrid-columnHeaderTitle': {
                fontWeight: 600,
                fontSize: '12px',
                lineHeight: '18px',
                color: '#717680',
              },
              '& .MuiDataGrid-cell': {
                borderBottom: '1px solid #E9EAEB',
                padding: '16px 24px',
                '&:focus': {
                  outline: 'none',
                },
              },
              '& .MuiDataGrid-cell[data-field="actions"]': {
                padding: '0px !important',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              },
              '& .MuiDataGrid-cell:last-of-type': {
                padding: '0px !important',
              },
              '& .MuiDataGrid-row': {
                '&:hover': {
                  backgroundColor: 'transparent',
                },
              },
              '& .MuiDataGrid-row:nth-of-type(even)': {
                backgroundColor: 'transparent',
              },
              '& .MuiDataGrid-row:nth-of-type(odd)': {
                backgroundColor: 'transparent',
              },
            }}
          />
        </Paper>
      ) : (
        <TableUserPermissions
          searchTerm={debouncedStaffSearchTerm}
          roleFilter={staffRoleFilter}
          onEditAccess={handleEditAccess}
        />
      )}

      {/* Modal Add Role */}
      <ModalAddRole open={modalOpen} onClose={handleCloseModal} onSave={handleSaveRole} />
    </Box>
  );
};

export default RoleAccess;
