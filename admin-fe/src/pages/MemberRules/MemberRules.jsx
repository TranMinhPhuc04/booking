// src/pages/MemberRules.jsx
import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Select,
  MenuItem,
  Button,
  TableContainer,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Grid2 as Grid,
  Divider
} from '@mui/material';
import { Edit, Delete, Save, Cancel } from '@mui/icons-material';
import { httpClient } from '../../utils/settings';

export default function MemberRules() {
  const [viewMode, setViewMode] = useState('list');
  const [brands, setBrands] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState('');
  const [rules, setRules] = useState([]);
  const [loadingList, setLoadingList] = useState(false);

  const [locations, setLocations] = useState([]);
  const [loadingLoc, setLoadingLoc] = useState(false);

  const [selectedRule, setSelectedRule] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [editErrors, setEditErrors] = useState({});

  const [createOpen, setCreateOpen] = useState(false);
  const [createData, setCreateData] = useState({
    name: '',
    points_multiplier: 1,
    expiration_date: '',
    conversion_rate: 0,
    upgrade_condition: 0,
    location_id: '',
  });
  const [createErrors, setCreateErrors] = useState({});

  // 1. Load tenants (brands)
  useEffect(() => {
    (async () => {
      try {
        const res = await httpClient.get('/api/tenant-management/me/tenants');
        const list = Array.isArray(res.data) ? res.data : [];
        setBrands(list);
        if (list.length > 0) {
          const firstId = list[0].tenant_id;
          setSelectedBrand(firstId);
          localStorage.setItem('X-Tenant-ID', firstId);
        }
      } catch (e) {
        console.error('Error loading tenants:', e);
      }
    })();
  }, []);

  // 2. Load rules when brand changes
  useEffect(() => {
    if (!selectedBrand) return;
    (async () => {
      setLoadingList(true);
      try {
        localStorage.setItem('X-Tenant-ID', selectedBrand);
        const res = await httpClient.get('/api/member-rules');
        const data = res.data;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data?.data?.data)
              ? data.data.data
              : [];
        setRules(list);
      } catch (e) {
        console.error('Error loading rules:', e);
      } finally {
        setLoadingList(false);
      }
    })();
  }, [selectedBrand]);

  // 3. Load locations when brand changes
  useEffect(() => {
    if (!selectedBrand) return;
    (async () => {
      setLoadingLoc(true);
      try {
        localStorage.setItem('X-Tenant-ID', selectedBrand);
        const res = await httpClient.get('/api/locations');
        const payload = res.data?.data?.data?.locations;
        setLocations(Array.isArray(payload) ? payload : []);
      } catch (e) {
        console.error('Error loading locations:', e);
      } finally {
        setLoadingLoc(false);
      }
    })();
  }, [selectedBrand]);

  // 4. Handlers
  const validate = (data, setErrors) => {
    const errs = {};
    if (data.points_multiplier == null || isNaN(data.points_multiplier)) {
      errs.points_multiplier = 'Phải là số';
    }
    if (data.conversion_rate == null || isNaN(data.conversion_rate)) {
      errs.conversion_rate = 'Phải là số';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRowClick = async (id) => {
    setLoadingDetail(true);
    try {
      localStorage.setItem('X-Tenant-ID', selectedBrand);
      const res = await httpClient.get(`/api/member-rules/${id}`);
      const detail = res.data?.data?.data || {};
      setSelectedRule(detail);
      setEditData({
        ...detail,
        location_id: detail.location_id || '',
      });
      setIsEditing(false);
      setEditErrors({});
      setViewMode('detail');
    } catch (e) {
      console.error('Error fetching detail:', e);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleBack = () => {
    setViewMode('list');
    setSelectedRule(null);
    setIsEditing(false);
  };

  const handleSaveCreate = async () => {
    if (!validate(createData, setCreateErrors)) return;
    try {
      localStorage.setItem('X-Tenant-ID', selectedBrand);
      await httpClient.post('/api/member-rules', createData);
      // reload list
      const res = await httpClient.get('/api/member-rules');
      const list = Array.isArray(res.data) ? res.data : res.data?.data?.data || [];
      setRules(list);
      setCreateOpen(false);
      setCreateData({
        name: '',
        points_multiplier: 1,
        expiration_date: '',
        conversion_rate: 0,
        upgrade_condition: 0,
        location_id: '',
      });
      setCreateErrors({});
    } catch (e) {
      console.error('Error creating rule:', e);
    }
  };
  const handleSaveEdit = async () => {
    if (!validate(editData, setEditErrors)) return;
    try {
      localStorage.setItem('X-Tenant-ID', selectedBrand);
      await httpClient.put(`/api/member-rules/${selectedRule.id}`, editData);
      // reload list
      const res = await httpClient.get('/api/member-rules');
      const list = Array.isArray(res.data) ? res.data : res.data?.data?.data || [];
      setRules(list);
      handleBack();
    } catch (e) {
      console.error('Error saving edit:', e);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Xóa rule này?')) return;
    try {
      localStorage.setItem('X-Tenant-ID', selectedBrand);
      await httpClient.delete(`/api/member-rules/${id}`);
      const res = await httpClient.get('/api/member-rules');
      const list = Array.isArray(res.data) ? res.data : res.data?.data?.data || [];
      setRules(list);
      handleBack();
    } catch (e) {
      console.error('Error deleting rule:', e);
    }
  };

  // 5. Render
  return (
    <Box p={3}>
      {viewMode === 'list' ? (
        <>
          <Typography variant="h4" mb={2}>Member Rules</Typography>

          {brands.length > 0 && (
            <Select
              value={selectedBrand}
              onChange={e => setSelectedBrand(e.target.value)}
              sx={{ mb: 2, minWidth: 200 }}
            >
              {brands.map(b => (
                <MenuItem key={b.tenant_id} value={b.tenant_id}>
                  {b.name}
                </MenuItem>
              ))}
            </Select>
          )}

          <Button
            variant="contained"
            onClick={() => setCreateOpen(true)}
            sx={{ mb: 2, ml: brands.length ? 2 : 0 }}
          >
            + Add New Rule
          </Button>

          {loadingList ? (
            <CircularProgress />
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>No.</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Points Multiplier</TableCell>
                    <TableCell>Upgrade Condition</TableCell>
                    <TableCell>Location</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rules.map((r, i) => (
                    <TableRow key={r.id} hover>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell
                        onClick={() => handleRowClick(r.id)}
                        sx={{ cursor: 'pointer' }}
                      >
                        {r.name}
                      </TableCell>
                      <TableCell>{r.points_multiplier}</TableCell>
                      <TableCell>{r.upgrade_condition}</TableCell>
                      <TableCell>
                        {locations.find(l => l.id === r.location_id)?.name || '–'}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => handleRowClick(r.id)}>
                          <Edit fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => handleDelete(r.id)}>
                          <Delete fontSize="small" color="error" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* Create Dialog */}
          <Dialog open={createOpen} onClose={() => setCreateOpen(false)} fullWidth maxWidth="sm">
            <DialogTitle>Add Member Rule</DialogTitle>
            <DialogContent dividers>
              <TextField
                fullWidth
                label="Name"
                margin="dense"
                value={createData.name}
                onChange={e => setCreateData(d => ({ ...d, name: e.target.value }))}
              />
              <TextField
                fullWidth
                label="Points Multiplier"
                type="number"
                required
                margin="dense"
                inputProps={{ min: 0, step: '0.01' }}
                value={createData.points_multiplier}
                onChange={e => setCreateData(d => ({
                  ...d,
                  points_multiplier: Number(e.target.value)
                }))}
                error={!!createErrors.points_multiplier}
                helperText={createErrors.points_multiplier}
              />
              <TextField
                fullWidth
                label="Expiration Date"
                type="date"
                margin="dense"
                InputLabelProps={{ shrink: true }}
                value={createData.expiration_date}
                onChange={e => setCreateData(d => ({
                  ...d,
                  expiration_date: e.target.value
                }))}
              />
              <TextField
                fullWidth
                label="Conversion Rate"
                type="number"
                required
                margin="dense"
                inputProps={{ min: 0, step: '0.01' }}
                value={createData.conversion_rate}
                onChange={e => setCreateData(d => ({
                  ...d,
                  conversion_rate: Number(e.target.value)
                }))}
                error={!!createErrors.conversion_rate}
                helperText={createErrors.conversion_rate}
              />
              <TextField
                fullWidth
                label="Upgrade Condition"
                type="number"
                margin="dense"
                inputProps={{ min: 0, step: '1' }}
                value={createData.upgrade_condition}
                onChange={e => setCreateData(d => ({
                  ...d,
                  upgrade_condition: Number(e.target.value)
                }))}
              />
              <Typography variant="caption" color="text.secondary" display="block">
                Ví dụ: tổng chi tiêu để upgrade, ví dụ 5,000,000 VND
              </Typography>

              <Box display="flex" alignItems="center" mt={2}>
                <Select
                  fullWidth
                  value={createData.location_id}
                  onChange={e => setCreateData(d => ({
                    ...d,
                    location_id: e.target.value
                  }))}
                  displayEmpty
                  disabled={loadingLoc}
                >
                  <MenuItem value="" disabled>-- Chọn Location --</MenuItem>
                  {locations.map(loc => {


                    return (
                      <MenuItem key={loc.id} value={loc.id}>
                        {loc.name}
                      </MenuItem>
                    )
                  })}
                </Select>
                {loadingLoc && <CircularProgress size={20} sx={{ ml: 2 }} />}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button variant="contained" onClick={handleSaveCreate}>Save</Button>
            </DialogActions>
          </Dialog>
        </>
      ) : (
        // Detail & Edit View
        <>
          <Box display="flex" justifyContent="space-between" mb={2}>
            <Button onClick={handleBack}>← Back</Button>
            <Box>
              {!isEditing ? (
                <Button startIcon={<Edit />} variant="outlined" onClick={() => setIsEditing(true)}>
                  Edit
                </Button>
              ) : (
                <>
                  <Button startIcon={<Save />} variant="contained" onClick={handleSaveEdit}>
                    Save
                  </Button>
                  <Button
                    startIcon={<Cancel />}
                    variant="outlined"
                    onClick={() => {
                      setIsEditing(false);
                      setEditData(selectedRule);
                      setEditErrors({});
                    }}
                  >
                    Cancel
                  </Button>
                </>
              )}
            </Box>
          </Box>

          {loadingDetail ? (
            <CircularProgress />
          ) : (
            selectedRule && (
              <Grid container spacing={2}>
                {/* BASIC INFO */}
                <Grid item xs={12} md={6} lg={4}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="subtitle2">BASIC INFO</Typography>
                    <Divider sx={{ mb: 1 }} />
                    {!isEditing ? (
                      <>
                        <Typography><strong>Name:</strong> {selectedRule.name}</Typography>
                        <Typography><strong>Points Multiplier:</strong> {selectedRule.points_multiplier}</Typography>
                      </>
                    ) : (
                      <>
                        <TextField
                          fullWidth
                          label="Name"
                          margin="dense"
                          value={editData.name || ''}
                          onChange={e => setEditData(d => ({ ...d, name: e.target.value }))}
                        />
                        <TextField
                          fullWidth
                          label="Points Multiplier"
                          type="number"
                          required
                          margin="dense"
                          inputProps={{ min: 0, step: '0.01' }}
                          value={editData.points_multiplier || 0}
                          onChange={e => setEditData(d => ({
                            ...d,
                            points_multiplier: Number(e.target.value)
                          }))}
                          error={!!editErrors.points_multiplier}
                          helperText={editErrors.points_multiplier}
                        />
                      </>
                    )}
                  </Paper>
                </Grid>

                {/* DATES & RATES */}
                <Grid item xs={12} md={6} lg={4}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="subtitle2">DATES & RATES</Typography>
                    <Divider sx={{ mb: 1 }} />
                    {!isEditing ? (
                      <>
                        <Typography><strong>Expiration Date:</strong> {selectedRule.expiration_date || '–'}</Typography>
                        <Typography><strong>Conversion Rate:</strong> {selectedRule.conversion_rate}</Typography>
                      </>
                    ) : (
                      <>
                        <TextField
                          fullWidth
                          label="Expiration Date"
                          type="date"
                          margin="dense"
                          InputLabelProps={{ shrink: true }}
                          value={editData.expiration_date || ''}
                          onChange={e => setEditData(d => ({
                            ...d,
                            expiration_date: e.target.value
                          }))}
                        />
                        <TextField
                          fullWidth
                          label="Conversion Rate"
                          type="number"
                          required
                          margin="dense"
                          inputProps={{ min: 0, step: '0.01' }}
                          value={editData.conversion_rate || 0}
                          onChange={e => setEditData(d => ({
                            ...d,
                            conversion_rate: Number(e.target.value)
                          }))}
                          error={!!editErrors.conversion_rate}
                          helperText={editErrors.conversion_rate}
                        />
                      </>
                    )}
                  </Paper>
                </Grid>

                {/* CONDITIONS */}
                <Grid item xs={12} md={6} lg={4}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="subtitle2">CONDITIONS</Typography>
                    <Divider sx={{ mb: 1 }} />
                    {!isEditing ? (
                      <Typography><strong>Upgrade Condition:</strong> {selectedRule.upgrade_condition}</Typography>
                    ) : (
                      <TextField
                        fullWidth
                        label="Upgrade Condition"
                        type="number"
                        required
                        margin="dense"
                        inputProps={{ min: 0, step: '1' }}
                        value={editData.upgrade_condition || 0}
                        onChange={e => setEditData(d => ({
                          ...d,
                          upgrade_condition: Number(e.target.value)
                        }))}
                      />
                    )}
                  </Paper>
                </Grid>

                {/* META */}
                <Grid item xs={12} md={6} lg={4}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="subtitle2">META</Typography>
                    <Divider sx={{ mb: 1 }} />
                    {!isEditing ? (
                      <Typography>
                        <strong>Location:</strong> {locations.find(l => l.id === selectedRule.location_id)?.name || 'All'}
                      </Typography>
                    ) : (
                      <>
                        <Select
                          fullWidth
                          value={editData.location_id}
                          onChange={e => setEditData(d => ({
                            ...d,
                            location_id: e.target.value
                          }))}
                          disabled={loadingLoc}
                          margin="dense"
                        >
                          {locations.map(loc => (
                            <MenuItem key={loc.id} value={loc.id}>
                              {loc.name}
                            </MenuItem>
                          ))}
                        </Select>
                        {loadingLoc && <CircularProgress size={20} sx={{ mt: 1 }} />}
                      </>
                    )}
                  </Paper>
                </Grid>
              </Grid>
            )
          )}
        </>
      )}
    </Box>
  );
}
