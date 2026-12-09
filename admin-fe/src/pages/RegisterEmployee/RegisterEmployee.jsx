import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  OutlinedInput,
  Paper,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';

import { httpClient } from '../../utils/settings';
import { Notification } from '../../components';
import { useTenant } from '../../context/TenantContext';
export default function RegisterEmployee() {
  const notificationRef = useRef(null);
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const [therapistId, setTherapistId] = useState('');
  const [tenants, setTenants] = useState([]);
  const [therapists, setTherapists] = useState([]);

  const { tenantId } = useTenant();

  // ✅ Load danh sách tenant (brand)
  useEffect(() => {
    httpClient.get('/api/tenant/all').then(res => {
      setTenants(res.data || []);
    });
  }, [tenantId]);

  // ✅ Load danh sách therapist theo tenant đã chọn
  useEffect(() => {
    if (!tenantId) return;

    const headers = { headers: { 'X-Tenant-ID': tenantId } };

    httpClient.get('/api/employee/therapists-unregistered', headers).then(res => {
      setTherapists(res.data || []);
    });
  }, [tenantId]);

  // ✅ Gửi form đăng ký
  const handleSubmit = async () => {
    const payload =
      role === 'sale'
        ? {
          role,
          email,
          password,
          first_name: firstName,
          last_name: lastName,
          tenant_id: tenantId,
        }
        : {
          role,
          email,
          password,
          therapist_id: therapistId,
          tenant_id: tenantId,
        };

    try {
      await httpClient.post('/api/employee/register', payload);
      window.location.reload(); // Reload page to update user list
      notificationRef.current.showNotification('Register success', 'success');
    } catch (err) {
      console.error('❌ Register failed', err);
      notificationRef.current.showNotification('Register failed', 'error');
    }
  };

  return (
    <Box sx={{ width: '100%', flex: 1 }}>
      <Typography variant="h4" gutterBottom>
        Register Sale / Therapist
      </Typography>

      <Paper sx={{ p: 3, width: '100%' }}>
        {/* Role Selection */}
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Role</InputLabel>
          <Select
            value={role}
            onChange={e => {
              setRole(e.target.value);
              setTherapistId('');
            }}
            input={<OutlinedInput label="Role" />}
          >
            <MenuItem value="sale">Sale</MenuItem>
            <MenuItem value="therapist">Therapist</MenuItem>
          </Select>
        </FormControl>


        {/* Fields riêng cho Therapist */}
        {role === 'therapist' && (
          <FormControl fullWidth sx={{ mb: 2 }} disabled={!tenantId}>
            <InputLabel>Select Therapist</InputLabel>
            <Select
              value={therapistId}
              onChange={e => {
                setTherapistId(e.target.value);
                // Lấy email mặc định theo therapist đã chọn
                const selected = therapists.find(t => t.id === e.target.value);
                setEmail(selected?.contact?.email || '');
              }}
              input={<OutlinedInput label="Select Therapist" />}
            >
              {therapists.length === 0 ? (
                <MenuItem disabled>No available therapist</MenuItem>
              ) : (
                therapists.map(t => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.first_name} {t.last_name}
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>
        )}

        {/* Common Fields */}
        <TextField
          fullWidth
          label="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          sx={{ mb: 2 }}
          disabled={role === 'therapist'}
          // Nếu là therapist thì hiển thị email của therapist đã chọn, không cho sửa
          placeholder={role === 'therapist' ? 'Select therapist to auto-fill email' : ''}
        />
        <TextField
          fullWidth
          type="password"
          label="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          sx={{ mb: 2 }}
        />

        {/* Select Brand (Tenant) */}
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Select Tenant</InputLabel>
          <Select
            value={tenantId}
            onChange={e => {
              setTenantId(e.target.value);
              localStorage.setItem('X-Tenant-ID', e.target.value);
              setTherapistId(''); // Reset therapist khi đổi brand
            }}
            input={<OutlinedInput label="Select Tenant" />}
          >
            {tenants.map(t => (
              <MenuItem key={t.tenant_id} value={t.tenant_id}>
                {t.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Fields riêng cho Sale */}
        {role === 'sale' && (
          <>
            <TextField
              fullWidth
              label="First Name"
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Last Name"
              value={lastName}
              onChange={e => setLastName(e.target.value)}
              sx={{ mb: 2 }}
            />
          </>
        )}


        <Button variant="contained" fullWidth onClick={handleSubmit}>
          Register
        </Button>
      </Paper>
      <Notification
        ref={notificationRef}
        open={false}
        onClose={() => { }}
        message=""
        severity="info"
      />
    </Box>
  );
}
