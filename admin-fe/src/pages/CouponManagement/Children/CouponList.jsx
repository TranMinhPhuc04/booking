import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  InputAdornment,
  Grid2 as Grid,
  Card,
  CardContent,
} from '@mui/material';
import {
  Search as SearchIcon,
  Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Phone as PhoneIcon,
} from '@mui/icons-material';
import CouponService from '../../../services/Coupon.services';
import formatCurrency from '../../../utils/formatCurrency';
import moment from 'moment';
import { useTenant } from '../../../context/TenantContext';


const CouponList = () => {
  const [phone, setPhone] = useState('');
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [showAllCoupons, setShowAllCoupons] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [total, setTotal] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const { tenantId } = useTenant();
  // Load tất cả coupons khi component mount
  useEffect(() => {
    // tự load khi tenantId đổi hoặc đổi trang/số dòng
    loadAllCoupons(page, perPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId, page, perPage]);

  const loadAllCoupons = async (p = 1, pp = 20) => {
    setLoading(true);
    setError('');
    try {
      const res = await CouponService.getAllCoupons({ page: p, per_page: pp });
      const response = res.data ?? res; // hỗ trợ cả 2 kiểu
      if (response?.success) {
        setCoupons(response.coupons || []);
        setTotal(response.pagination?.total || 0);
        setLastPage(response.pagination?.last_page || 1);
      } else {
        setError('Unable to load coupon list');
        setCoupons([]);
        setTotal(0);
        setLastPage(1);
      }
    } catch (e) {
      setError(e?.message || 'Error loading coupon list');
      setCoupons([]);
      setTotal(0);
      setLastPage(1);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!phone.trim()) {
      setError('Please enter phone number');
      return;
    }

    setLoading(true);
    setError('');



    try {
      const response = showAllCoupons
        ? await CouponService.getAllCouponsByPhone(phone)
        : await CouponService.getCouponsByPhone(phone);


      if (response.success) {
        const couponData = showAllCoupons ? response.all_coupons : response.coupons;
        setCoupons(couponData || []);
      } else {
        setError('No coupons found');
        setCoupons([]);
      }
    } catch (error) {
      console.error('❌ Error fetching coupons:', error);
      setError('Error loading coupon data: ' + error.message);
      setCoupons([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (couponCode) => {
    try {
      const response = await CouponService.getCouponDetail(couponCode);
      if (response.success) {
        setSelectedCoupon(response.coupon);
        setDetailDialogOpen(true);
      }
    } catch (error) {
      setError('Error getting coupon details');
    }
  };

  const getStatusChip = (coupon) => {
    if (coupon.is_used) {
      return <Chip label="Used" color="default" size="small" />;
    }
    if (coupon.is_available) {
      return <Chip label="Available" color="success" size="small" />;
    }
    return <Chip label="Unavailable" color="error" size="small" />;
  };

  const getTotalAmount = () => {
    if (showAllCoupons) {
      return coupons.reduce((total, coupon) => {
        return total + (coupon.is_available ? coupon.amount : 0);
      }, 0);
    }
    return coupons.reduce((total, coupon) => total + coupon.amount, 0);
  };

  const [applyOpen, setApplyOpen] = useState(false);
  const [applyTarget, setApplyTarget] = useState(null);
  const [applyAmount, setApplyAmount] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');

  // mở dialog apply
  const openApply = (coupon) => {
    setApplyTarget(coupon);
    setApplyAmount('');
    setApplyError('');
    setApplyOpen(true);
  };

  // gọi API apply
  const doApply = async () => {
    if (!applyTarget) return;
    const val = Number(applyAmount);
    if (!val || val <= 0) { setApplyError('Amount phải > 0'); return; }
    if (val > Number(applyTarget.amount)) { setApplyError('Amount vượt giá trị coupon'); return; }

    setApplying(true);
    setApplyError('');
    try {
      const res = await CouponService.applyCoupon(applyTarget.coupon_code, val);
      if (res?.success) {
        setApplyOpen(false);
        loadAllCoupons(page, perPage);
      } else {
        setApplyError(res?.message || 'Apply thất bại');
      }
    } catch (e) {
      console.error('applyCoupon error', e);
      setApplyError(e?.message || 'Apply thất bại');
    } finally {
      setApplying(false);
    }
  };

  return (
    <Box>
      {/* Search Section */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">
            Search Coupons
          </Typography>
          <Button
            variant="outlined"
            onClick={() => { setPage(1); }}
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <SearchIcon />}
          >
            Load All
          </Button>
        </Box>

        <Grid container spacing={2} alignItems="center">
          <Grid xs={12} md={6}>
            <TextField
              fullWidth
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter customer phone number"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PhoneIcon />
                  </InputAdornment>
                ),
              }}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </Grid>

          <Grid xs={12} md={3}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => setShowAllCoupons(!showAllCoupons)}
              color={showAllCoupons ? 'primary' : 'default'}
            >
              {showAllCoupons ? 'All Coupons' : 'Available Only'}
            </Button>
          </Grid>

          <Grid xs={12} md={3}>
            <Button
              fullWidth
              variant="contained"
              onClick={handleSearch}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <SearchIcon />}
            >
              Search
            </Button>
          </Grid>
        </Grid>

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </Paper>

      {/* Stats Cards */}
      {coupons.length > 0 && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Coupons
                </Typography>
                <Typography variant="h4">
                  {coupons.length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Value
                </Typography>
                <Typography variant="h4" color="primary">
                  {formatCurrency(getTotalAmount())}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Available Coupons
                </Typography>
                <Typography variant="h4" color="success.main">
                  {coupons.filter(c => c.is_available && !c.is_used).length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Coupon Table */}
      {coupons.length > 0 && (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Coupon Code</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Created Date</TableCell>
                  <TableCell>Reason</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {coupons.map((coupon) => (
                  <TableRow key={coupon.id}>
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace">
                        {coupon.coupon_code}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2" fontWeight="medium">
                          {coupon.customer_name}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {coupon.customer_phone}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium" color="primary">
                        {formatCurrency(coupon.amount)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {getStatusChip(coupon)}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {moment(coupon.created_at).format('DD/MM/YYYY HH:mm')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 200 }}>
                        {coupon.reason}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        onClick={() => handleViewDetail(coupon.coupon_code)}
                        color="primary"
                      >
                        <VisibilityIcon />
                      </IconButton>
                      <Button
                        size="small"
                        variant="outlined"
                        sx={{ ml: 1 }}
                        onClick={() => openApply(coupon)}
                        disabled={coupon.is_used || !coupon.is_available}
                      >
                        Apply
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        sx={{ ml: 1 }}
                        onClick={async () => {
                          if (!window.confirm('Xóa coupon này?')) return;
                          try {
                            const res = await CouponService.deleteCoupon(coupon.id);
                            if (res?.success) {
                              loadAllCoupons(page, perPage);
                            } else {
                              setError(res?.message || 'Xóa thất bại');
                            }
                          } catch (e) {
                            setError(e?.message || 'Xóa thất bại');
                          }
                        }}
                        disabled={coupon.is_used}  // chặn xóa nếu đã used
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Thêm controls phân trang dưới bảng */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12 }}>
        <div>
          Per page:{' '}
          <select
            value={perPage}
            onChange={(e) => { setPage(1); setPerPage(Number(e.target.value)); }}
          >
            {[10, 20, 50, 100].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div style={{ marginLeft: 'auto' }}>Total: {total}</div>
        <button onClick={() => setPage(prev => Math.max(1, prev - 1))} disabled={page <= 1}>
          Prev
        </button>
        <span>Page {page}/{lastPage}</span>
        <button onClick={() => setPage(prev => Math.min(lastPage, prev + 1))} disabled={page >= lastPage}>
          Next
        </button>
      </div>

      {/* Detail Dialog */}
      <Dialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Coupon Details</DialogTitle>
        <DialogContent>
          {selectedCoupon && (
            <Box sx={{ pt: 1 }}>
              <Grid container spacing={2}>
                <Grid xs={12} md={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Coupon Code
                  </Typography>
                  <Typography variant="body1" fontFamily="monospace">
                    {selectedCoupon.coupon_code}
                  </Typography>
                </Grid>

                <Grid xs={12} md={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Amount
                  </Typography>
                  <Typography variant="h6" color="primary">
                    {formatCurrency(selectedCoupon.amount)}
                  </Typography>
                </Grid>

                <Grid xs={12} md={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Customer
                  </Typography>
                  <Typography variant="body1">
                    {selectedCoupon.customer_name}
                  </Typography>
                </Grid>

                <Grid xs={12} md={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Phone Number
                  </Typography>
                  <Typography variant="body1">
                    {selectedCoupon.customer_phone}
                  </Typography>
                </Grid>

                <Grid xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Email
                  </Typography>
                  <Typography variant="body1">
                    {selectedCoupon.customer_email || 'N/A'}
                  </Typography>
                </Grid>

                <Grid xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Reason
                  </Typography>
                  <Typography variant="body1">
                    {selectedCoupon.reason}
                  </Typography>
                </Grid>

                <Grid xs={12} md={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Status
                  </Typography>
                  {getStatusChip(selectedCoupon)}
                </Grid>

                <Grid xs={12} md={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Expiry Date
                  </Typography>
                  <Typography variant="body1">
                    {selectedCoupon.expired_at
                      ? moment(selectedCoupon.expired_at).format('DD/MM/YYYY HH:mm')
                      : 'No limit'
                    }
                  </Typography>
                </Grid>

                {selectedCoupon.used_at && (
                  <Grid xs={12}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Used Date
                    </Typography>
                    <Typography variant="body1">
                      {moment(selectedCoupon.used_at).format('DD/MM/YYYY HH:mm')}
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailDialogOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Apply Coupon Dialog */}
      <Dialog open={applyOpen} onClose={() => setApplyOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Apply Coupon</DialogTitle>
        <DialogContent>
          {applyTarget && (
            <Box sx={{ pt: 1 }}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                Code: <b>{applyTarget.coupon_code}</b>
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                Available: <b>{formatCurrency(applyTarget.amount)}</b>
              </Typography>
              <TextField
                fullWidth
                label="Amount to deduct"
                type="number"
                value={applyAmount}
                onChange={(e) => setApplyAmount(e.target.value)}
                inputProps={{ min: 0, step: '0.01' }}
              />
              {applyError && <Alert severity="error" sx={{ mt: 2 }}>{applyError}</Alert>}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApplyOpen(false)} disabled={applying}>Cancel</Button>
          <Button onClick={doApply} variant="contained" disabled={applying}>
            {applying ? <CircularProgress size={18} /> : 'Apply'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CouponList;
