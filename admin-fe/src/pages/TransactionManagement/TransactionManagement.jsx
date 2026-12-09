import { useState, useEffect } from 'react';
import { useTitle } from '../../hooks';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  Select,
  MenuItem,
  TableRow,
  Paper,
} from '@mui/material';
import { httpBookingClient, httpClient } from '../../utils/settings';
import { DataGrid } from '@mui/x-data-grid';
import moment from 'moment';
import LocationServices from '../../services/Location.services';
import formatCurrency from '../../utils/formatCurrency';
import { useTenant } from '../../context/TenantContext';
import { usePermissions } from '../../context/PermissionContext';


const TransactionManagement = () => {
  useTitle('TransactionManagement');
  const [transactions, setTransactions] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [allLocations, setAllLocations] = useState({});
  const { tenantId } = useTenant(); // Assuming you have a way to get tenantId

  const { canView } = usePermissions();
  const canViews = canView('transactions', 'all');

  const columns = [
    { field: 'booking_code', headerName: 'Booking Code', width: 150 },
    { field: 'customer_name', headerName: 'Customer Name', width: 250 },
    {
      field: 'location_id',
      headerName: 'Location',
      width: 150,
      valueGetter: (value) => {
        return allLocations[value]?.name;
      },
    },
    {
      field: 'payment_method',
      headerName: 'Payment Method',
      width: 250,
    },
    {
      field: 'payment_status',
      headerName: 'Payment Status',
      width: 250,
    },
    {
      field: 'deposit_amount',
      headerName: 'Deposit Amount',
      width: 200,
      valueGetter: (value) => {
        return formatCurrency(value);
      },
    },
    {
      field: 'balance',
      headerName: 'Balance',
      type: 'number',
      valueGetter: (value) => {
        return formatCurrency(value);
      },
    },
    {
      field: 'total_bill',
      headerName: 'Total Bill',
      valueGetter: (value) => {
        return formatCurrency(value);
      },
    },
    {
      field: 'booking_created_at',
      headerName: 'Booking Created At',
      valueGetter: (value) => {
        return moment(value).format('DD/MM/YYYY HH:mm');
      },
      width: 250,
    },
  ];

  const handleGetAllLocations = async () => {
    const allLocations = await LocationServices.getAllLocations();
    // use hashmap to change array to object
    const hashMap = allLocations.reduce((acc, curr) => {
      acc[curr.id] = curr;
      return acc;
    }, {});
    setAllLocations(hashMap);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await httpBookingClient.get('/getBookingTransactions', {
          params: {
            page: page,
            per_page: perPage,
          },
        });
        setLastPage(res.data.last_page);
        setTransactions(res.data.data);
      } catch (err) {
        console.error('Error while fetching transactions:', err);
      }
    };

    fetchData();
  }, [page, perPage, tenantId]);

  useEffect(() => {

    handleGetAllLocations();
  }, [tenantId]);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 4 }}>
        Transaction Management
      </Typography>
      {canViews && (
        <Paper sx={{ width: '100%' }}>
          <DataGrid
            getRowId={row => row.booking_code}
            rows={transactions || []}
            columns={columns}
            pageSizeOptions={[10, 20]}
            paginationModel={{ page: page - 1, pageSize: perPage }}
            rowCount={lastPage * perPage}
            onPaginationModelChange={model => {
              setPage(model.page + 1);
              setPerPage(model.pageSize);
            }}
            paginationMode="server"
            sx={{ border: 0 }}
          />
        </Paper>
      )}
    </Box>
  );
};

export default TransactionManagement;
