import {
  Box,
  Typography,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  OutlinedInput,
  Button,
  Chip,
  Grid2 as Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { httpClient } from '../../utils/settings';
import RegisterEmployee from '../RegisterEmployee';
import { Notification } from '../../components';
import { useTenant } from '../../context/TenantContext';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import ModalRestPassword from './ResetPassForBrand/ResetPassForBrand';

export default function BrandManagement() {
  const notificationRef = useRef(null);
  const [users, setUsers] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedUserRole, setSelectedUserRole] = useState('');
  const [selectedTenants, setSelectedTenants] = useState([]);
  const [assignedTenants, setAssignedTenants] = useState([]);
  const { tenantId } = useTenant();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [openResetPassword, setOpenResetPassword] = useState(false);
  const selectedUser = users.find(u => u.id === selectedUserId);

  // Fetch user list (sale + admin)
  useEffect(() => {
    httpClient.get('/api/tenant-management/users').then(res => {
      setUsers(res.data || []);
    });
  }, [tenantId]);

  // Fetch all tenants
  useEffect(() => {
    httpClient.get('/api/tenant/all').then(res => {
      setTenants(res.data || []);
    });
  }, [tenantId]);

  // When user selected → fetch assigned tenants
  useEffect(() => {
    if (!selectedUserId) return;

    const role = users.find(u => u.id === selectedUserId)?.role;
    setSelectedUserRole(role);

    httpClient
      .get('/api/tenant-management/me/tenants', {
        params: { user_id: selectedUserId },
      })
      .then(res => setAssignedTenants(res.data || []));
  }, [selectedUserId, tenantId]);

  // Assign tenants
  const handleAssign = async () => {
    if (!selectedUserId || selectedTenants.length === 0) return;

    const url =
      selectedUserRole === 'admin'
        ? `/api/tenant-management/admins/${selectedUserId}/tenants`
        : `/api/tenant-management/sales/${selectedUserId}/tenants`;

    await httpClient.post(url, { tenant_ids: selectedTenants });
    setSelectedTenants([]);

    const res = await httpClient.get('/api/tenant-management/me/tenants', {
      params: { user_id: selectedUserId },
    });
    setAssignedTenants(res.data || []);
    notificationRef.current.showNotification('Assign brand successfully', 'success');
  };

  // Unassign tenant
  const handleUnassign = async tenantId => {
    const url =
      selectedUserRole === 'admin'
        ? `/api/tenant-management/admins/${selectedUserId}/tenants/${tenantId}`
        : `/api/tenant-management/sales/${selectedUserId}/tenants/${tenantId}`;

    await httpClient.delete(url);

    setAssignedTenants(prev => prev.filter(t => t.tenant_id !== tenantId));
    notificationRef.current.showNotification('Unassign brand successfully', 'success');
  };

  return (
    <>
      <Box p={3}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            gap: 3,
            alignItems: 'flex-start',
            width: '100%',
          }}
        >
          {/* Brand Management Section */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h4" gutterBottom>
              Brand Management for Sale / Admin
            </Typography>

            <Paper sx={{ p: 3, mb: 3 }}>
              {/* User Selection */}
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Select User</InputLabel>
                <Select
                  value={selectedUserId}
                  onChange={e => setSelectedUserId(e.target.value)}
                  input={<OutlinedInput label="Select User" />}
                >
                  {users.map(u => {
                    const role = u.role || 'unknown';
                    const email = u.email || 'No email';
                    const name = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
                    return (
                      <MenuItem key={u.id} value={u.id}>
                        {name || '[Unnamed]'} – {role} | {email}
                      </MenuItem>
                    );
                  })}
                </Select>
              </FormControl>

              {/* Tenant Selection */}
              <FormControl fullWidth>
                <InputLabel>Select Brand</InputLabel>
                <Select
                  multiple
                  value={selectedTenants}
                  onChange={e => setSelectedTenants(e.target.value)}
                  input={<OutlinedInput label="Select Brand" />}
                  renderValue={selected => (
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                      {selected.map(id => {
                        const name = tenants.find(t => t.tenant_id === id)?.name || id;
                        return <Chip key={id} label={name} />;
                      })}
                    </Box>
                  )}
                >
                  {tenants.map(tenant => (
                    <MenuItem key={tenant.tenant_id} value={tenant.tenant_id}>
                      {tenant.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Box display={"flex"} alignItems={"center"} gap={2} sx={{ mt: 2 }}>
                <Button
                  onClick={handleAssign}
                  variant="contained"
                  disabled={!selectedUserId || selectedTenants.length === 0}
                >
                  Assign Brand
                </Button>
                {selectedUser && selectedUser?.role !== "admin" && <Button
                  variant="contained"
                  sx={{ backgroundColor: '#F36F40' }}
                  disabled={!selectedUserId}
                  onClick={() => setOpenResetPassword(true)}
                >
                  Reset Password
                </Button>}
              </Box>
            </Paper>

            {/* Assigned Tenants */}
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Assigned Brand
              </Typography>
              <Grid container spacing={1}>
                {assignedTenants.map(t => (
                  <Grid item key={t.tenant_id}>
                    <Chip
                      label={t.name}
                      onDelete={() => handleUnassign(t.tenant_id)}
                      color="primary"
                    />
                  </Grid>
                ))}
              </Grid>
            </Paper>
          </Box>

          {/* Register Employee Section */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <RegisterEmployee />
          </Box>
        </Box>
      </Box>
      <Notification
        ref={notificationRef}
        open={false}
        onClose={() => { }}
        message=""
        severity="info"
      />
      {/* Table Users */}
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h5" gutterBottom>
          Registered Users
        </Typography>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell
                  sx={{
                    background: '#F36F40',
                    color: 'white',
                    fontWeight: 700,
                    border: '1px solid black',
                  }}
                >
                  First Name
                </TableCell>
                <TableCell
                  sx={{
                    background: '#F36F40',
                    color: 'white',
                    fontWeight: 700,
                    border: '1px solid black',
                  }}
                >
                  Last Name
                </TableCell>
                <TableCell
                  sx={{
                    background: '#F36F40',
                    color: 'white',
                    fontWeight: 700,
                    border: '1px solid black',
                  }}
                >
                  Email
                </TableCell>
                <TableCell
                  sx={{
                    background: '#F36F40',
                    color: 'white',
                    fontWeight: 700,
                    border: '1px solid black',
                  }}
                >
                  Role
                </TableCell>
                <TableCell
                  sx={{
                    background: '#F36F40',
                    color: 'white',
                    fontWeight: 700,
                    border: '1px solid black',
                  }}
                >
                  Tenants
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map(user => (
                <TableRow key={user.id}>
                  <TableCell sx={{ background: '#FFF3ED', border: '1px solid black' }}>
                    {user.first_name || 'N/A'}
                  </TableCell>
                  <TableCell sx={{ background: '#FFF3ED', border: '1px solid black' }}>
                    {user.last_name || 'N/A'}
                  </TableCell>
                  <TableCell sx={{ background: '#FFF3ED', border: '1px solid black' }}>
                    {user.email}
                  </TableCell>
                  <TableCell sx={{ background: '#FFF3ED', border: '1px solid black' }}>
                    <Chip
                      label={user.role}
                      color={
                        user.role === 'admin'
                          ? 'error'
                          : user.role === 'sale'
                            ? 'primary'
                            : 'secondary'
                      }
                      size="small"
                    />
                  </TableCell>
                  <TableCell sx={{ background: '#FFF3ED', border: '1px solid black' }}>
                    {user.tenants && user.tenants.length > 0 ? (
                      <>
                        {user.tenants.slice(0, 3).map((tenant, index) => (
                          <Chip
                            key={index}
                            label={tenant.name}
                            variant="outlined"
                            size="small"
                            sx={{
                              mr: 0.5,
                              mb: 0.5,
                              color: '#F36F40',
                              borderColor: '#F36F40',
                              background: 'rgba(243,111,64,0.08)',
                              fontWeight: 600,
                            }}
                          />
                        ))}
                        {user.tenants.length > 3 && (
                          <Tooltip
                            title={
                              <Box>
                                {user.tenants.slice(3).map((tenant, idx) => (
                                  <Typography key={idx} variant="body2">
                                    {tenant.name}
                                  </Typography>
                                ))}
                              </Box>
                            }
                            arrow
                          >
                            <Chip
                              label={`+${user.tenants.length - 3} more`}
                              variant="outlined"
                              size="small"
                              sx={{
                                mr: 0.5,
                                mb: 0.5,
                                cursor: 'pointer',
                                fontWeight: 700,
                                color: '#F36F40',
                                borderColor: '#F36F40',
                                background: 'rgba(243,111,64,0.08)',
                              }}
                              color="warning"
                            />
                          </Tooltip>
                        )}
                      </>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No tenants assigned
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      <ModalRestPassword
        open={openResetPassword}
        onClose={() => setOpenResetPassword(false)}
        email={selectedUser?.email || ''}
      />
    </>
  );
}
