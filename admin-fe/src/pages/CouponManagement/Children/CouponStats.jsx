import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Alert } from '@mui/material';
import VoucherService from '../../../services/Voucher.services';

const CouponStats = () => {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [total, setTotal] = useState(0);
  const [lastPage, setLastPage] = useState(1);

  const loadVouchers = async (p = page, pp = perPage) => {
    setLoading(true);
    setError('');
    try {
      const json = await VoucherService.getVouchers({ page: p, per_page: pp });

      if (json?.success) {
        setVouchers(json.data || []);
        setPage(json.meta?.current_page || p);
        setPerPage(json.meta?.per_page || pp);
        setTotal(json.meta?.total || 0);
        setLastPage(json.meta?.last_page || 1);
      } else {
        setVouchers([]);
        setTotal(0);
        setLastPage(1);
        setError(json?.message || 'Unable to load vouchers');
      }
    } catch (e) {
      setVouchers([]);
      setTotal(0);
      setLastPage(1);
      setError(e?.message || 'Unable to load vouchers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVouchers(1, perPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Box>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" alignItems="center" gap={2}>
          <Typography variant="h6">E‑Voucher List</Typography>
          <Box ml="auto" display="flex" alignItems="center" gap={1}>
            <span>Per page:</span>
            <select
              value={perPage}
              onChange={(e) => { const pp = Number(e.target.value); setPage(1); setPerPage(pp); loadVouchers(1, pp); }}
            >
              {[10, 20, 50, 100].map(v => <option key={v} value={v}>{v}</option>)}
            </select>
            <span>Total: {total}</span>
          </Box>
        </Box>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Code</TableCell>
                <TableCell>Value</TableCell>
                <TableCell>Total Used</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {vouchers.map(v => (
                <TableRow key={v.id || v.voucher_code}>
                  <TableCell><Typography variant="body2" fontFamily="monospace">{v.voucher_code}</Typography></TableCell>
                  <TableCell>{v.value}</TableCell>
                  <TableCell>
                    <Typography variant="body2" color={v.times_used > 0 ? 'primary' : 'text.secondary'}>
                      {v.times_used || 0}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && vouchers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} align="center">No data</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box display="flex" alignItems="center" gap={2} p={2}>
          <Button onClick={() => { if (page > 1) loadVouchers(page - 1, perPage); }} disabled={page <= 1}>Prev</Button>
          <span>Page {page}/{lastPage}</span>
          <Button onClick={() => { if (page < lastPage) loadVouchers(page + 1, perPage); }} disabled={page >= lastPage}>Next</Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default CouponStats;
