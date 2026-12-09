import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid2 as Grid,
  Paper,
  MenuItem,
  IconButton,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Menu,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  Fab,
  Zoom,
} from '@mui/material';
import { MoreVert, Search } from '@mui/icons-material';
import { customerService } from '../../services/Customer.services';
import { useTenant } from '../../context/TenantContext';
import Container from '../../components/Container/Container';
import { DataGrid } from '@mui/x-data-grid';
import { useLocation } from '../../context/LocationContext';
import { keyBy } from 'lodash';
import { Phone } from 'feather-icons-react';
import { MessageCircle } from 'feather-icons-react';
import { useNotification } from '../../context/NotificationContext';
import { Trash2 } from 'feather-icons-react';
import { Edit3 } from 'feather-icons-react';
import { useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import ModalCreateCustomer from './Children/ModalCreateCustomer';
import DragAndDrop from '../../components/DragAndDrop/DragAndDrop';
import { Pagination } from '@mui/material';

const CustomerManagement = () => {
  const navigate = useNavigate();
  // --- VIEW MODE ---
  const tenantId = useTenant();
  const { locations } = useLocation();
  const dataLocation = keyBy(locations, 'id');

  // --- CUSTOMERS LIST ---
  const [customers, setCustomers] = useState([]);
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 10,
  });
  const [totalRows, setTotalRows] = useState(0);

  // --- CREATE NEW CUSTOMER ---
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const { notification } = useNotification();
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);

  const [searchText, setSearchText] = useState('');
  const [anchorEl, setAnchorEl] = useState(null);
  const [columnVisibility, setColumnVisibility] = useState({
    id: true,
    full_name: true,
    location_id: true,
    email: true,
    phone_number: true,
    action: true,
    member_score: false,
    date_of_birth: false,
    gender: false,
    created_at: false,
    medical_notes: false,
    preferred_services: false,
    classification: false,
    service_source: false,
    member_tier: false,
    total_spent: false,
  });

  const [draggedHeader, setDraggedHeader] = useState(null);
  const [dragOverHeader, setDragOverHeader] = useState(null);
  const [headerOrder, setHeaderOrder] = useState([
    'id',
    'full_name',
    'location_id',
    'email',
    'phone_number',
    'action',
    'member_score',
    'date_of_birth',
    'gender',
    'created_at',
    'medical_notes',
    'preferred_services',
    'classification',
    'service_source',
    'member_tier',
    'total_spent',
  ]);

  const [filterValues, setFilterValues] = useState({});

  const [sortConfig, setSortConfig] = useState({
    field: null,
    direction: 'asc',
  });

  const handleDragStart = (e, header) => {
    setDraggedHeader(header);
    e.target.style.opacity = '0.5';
    e.target.style.backgroundColor = '#F36F40';
    e.target.style.color = 'white';
  };

  const handleDragOver = (e, header) => {
    e.preventDefault();
    if (header !== draggedHeader) {
      setDragOverHeader(header);
    }
  };

  const handleDragEnter = (e, header) => {
    if (header !== draggedHeader) {
      e.target.style.backgroundColor = '#FDD1B3';
      e.target.style.transform = 'scale(1.02)';
    }
  };

  const handleDragLeave = e => {
    e.target.style.backgroundColor = '';
    e.target.style.transform = 'scale(1)';
  };

  const handleDrop = (e, targetHeader) => {
    e.preventDefault();

    if (!draggedHeader || draggedHeader === targetHeader) {
      return;
    }

    const newHeaderOrder = [...headerOrder];
    const draggedIndex = newHeaderOrder.indexOf(draggedHeader);
    const targetIndex = newHeaderOrder.indexOf(targetHeader);

    newHeaderOrder.splice(draggedIndex, 1);
    newHeaderOrder.splice(targetIndex, 0, draggedHeader);

    setHeaderOrder(newHeaderOrder);
    setDraggedHeader(null);
    setDragOverHeader(null);

    // Reset styles
    e.target.style.backgroundColor = '';
    e.target.style.transform = 'scale(1)';
  };

  const handleDragEnd = e => {
    e.target.style.opacity = '1';
    e.target.style.backgroundColor = '';
    e.target.style.color = '';
    e.target.style.transform = 'scale(1)';
    setDraggedHeader(null);
    setDragOverHeader(null);
  };

  const handleDeleteColumn = field => {
    setHeaderOrder(prev => prev.filter(item => item !== field));
    setColumnVisibility(prev => ({
      ...prev,
      [field]: false,
    }));
  };

  const handleFilter = field => {
    // Mở menu filter cho field tương ứng
    setAnchorEl(document.querySelector(`[data-field="${field}"]`));
  };

  const handleSort = field => {
    setSortConfig(prevConfig => ({
      field,
      direction: prevConfig.field === field && prevConfig.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleMoreClose = () => {
    setAnchorEl(null);
  };

  // Helper function để xử lý giá trị null
  const renderCellValue = value => {
    return value === null || value === undefined || value === '' ? 'N/A' : value;
  };

  const allColumns = [
    {
      field: 'id',
      headerName: 'Customer ID',
      flex: 0.7,
      minWidth: 100,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="id"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'full_name',
      headerName: 'Full Name',
      flex: 1,
      minWidth: 150,
      renderCell: params => {
        const firstName = params.row.first_name || '';
        const lastName = params.row.last_name || '';
        return renderCellValue(firstName && lastName ? `${firstName} ${lastName}` : null);
      },
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="full_name"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'location_id',
      headerName: 'Location',
      flex: 0.8,
      minWidth: 120,
      renderCell: params => renderCellValue(dataLocation[params.value]?.name),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="location_id"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1.2,
      minWidth: 180,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="email"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'phone_number',
      headerName: 'Phone Number',
      flex: 1,
      renderCell: params => (
        <Box className="flex items-center w-full">
          <Box className="w-[100px] text-left">
            <Typography noWrap>{params.row.phone_number}</Typography>
          </Box>
          <Box className="flex gap-1 ml-auto">
            <IconButton size="small" disabled>
              <MessageCircle size={18} color="#9E9E9E" />
            </IconButton>
            <IconButton size="small" disabled>
              <Phone size={18} color="#9E9E9E" />
            </IconButton>
          </Box>
        </Box>
      ),
      cellClassName: 'flex justify-center items-center',
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="phone_number"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'action',
      headerName: 'Action',
      flex: 0.6,
      minWidth: 100,
      cellClassName: 'flex justify-center items-center',
      renderCell: params => (
        <Box className="flex justify-center items-center gap-2">
          <IconButton
            size="small"
            onClick={e => {
              e.stopPropagation();
              handleDelete(params.row.id);
            }}
            sx={{
              color: 'gray',
            }}
          >
            <Trash2 />
          </IconButton>
        </Box>
      ),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="action"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'member_score',
      headerName: 'Member Score',
      flex: 0.7,
      minWidth: 120,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="member_score"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'date_of_birth',
      headerName: 'Date of Birth',
      flex: 0.8,
      minWidth: 120,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="date_of_birth"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'gender',
      headerName: 'Gender',
      flex: 0.6,
      minWidth: 100,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="gender"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'created_at',
      headerName: 'Created At',
      flex: 1,
      minWidth: 150,
      renderCell: params => {
        if (!params.value) return renderCellValue(null);
        return new Date(params.value).toLocaleDateString();
      },
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="created_at"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'medical_notes',
      headerName: 'Medical Notes',
      flex: 1,
      minWidth: 150,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="medical_notes"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'preferred_services',
      headerName: 'Preferred Services',
      flex: 1,
      minWidth: 150,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="preferred_services"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'classification',
      headerName: 'Classification',
      flex: 0.8,
      minWidth: 130,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="classification"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'service_source',
      headerName: 'Service Source',
      flex: 0.8,
      minWidth: 130,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="service_source"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'member_tier',
      headerName: 'Member Tier',
      flex: 0.7,
      minWidth: 120,
      renderCell: params => renderCellValue(params.value),
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="member_tier"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
    {
      field: 'total_spent',
      headerName: 'Total Spent',
      flex: 1,
      minWidth: 120,
      renderCell: params => {
        if (!params.value) return renderCellValue(null);
        return `$${params.value}`;
      },
      renderHeader: params => (
        <DragAndDrop
          type="header"
          field="total_spent"
          headerName={params.colDef.headerName}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onSort={handleSort}
          dragOverHeader={dragOverHeader}
        />
      ),
    },
  ];

  // Sắp xếp lại các cột theo thứ tự trong headerOrder
  const orderedColumns = headerOrder
    .map(field => allColumns.find(col => col.field === field))
    .filter(col => col && columnVisibility[col.field]);

  // 2. When selectedBrand changes: fetch customers + fetch locations

  const fetchCustomers = async () => {
    try {


      const data = await customerService.getCustomers(
        paginationModel.page + 1,
        paginationModel.pageSize
      );
      setCustomers(data?.data || []);
      setTotalRows(data?.total || 0);
    } catch (error) {
      console.error('Error fetching customers:', error);
      notification({ message: 'Failed to fetch customers', severity: 'error' });
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [tenantId]);

  useEffect(() => {
    fetchCustomers();
  }, [paginationModel.page, paginationModel.pageSize]);

  const handleDelete = customerId => {
    setCustomerToDelete(customerId);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    try {
      setLoading(true);
      await customerService.deleteCustomer(customerToDelete);
      fetchCustomers(); // Refresh the list
      notification({ message: 'Customer deleted successfully', severity: 'success' });
    } catch (error) {
      notification({
        message: error.response?.data?.message || 'Failed to delete customer',
        severity: 'error',
      });
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
      setCustomerToDelete(null);
    }
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setCustomerToDelete(null);
  };

  const handleMoreClick = event => {
    setAnchorEl(event.currentTarget);
  };

  const handleColumnToggle = columnName => {
    setColumnVisibility(prev => ({
      ...prev,
      [columnName]: !prev[columnName],
    }));
  };

  const handleClearFilters = () => {
    setSearchText('');
    // Reset lại các cột về mặc định
    setColumnVisibility({
      id: true,
      full_name: true,
      location_id: true,
      email: true,
      phone_number: true,
      action: true,
      member_score: false,
      date_of_birth: false,
      gender: false,
      created_at: false,
      medical_notes: false,
      preferred_services: false,
      classification: false,
      service_source: false,
      member_tier: false,
      total_spent: false,
    });
  };

  const filteredCustomers = customers.filter(customer => {
    const searchLower = searchText.toLowerCase();
    const fullName = `${customer.first_name} ${customer.last_name}`.toLowerCase();
    const email = (customer.email || '').toLowerCase();

    return !searchText || fullName.includes(searchLower) || email.includes(searchLower);
  });

  // Sắp xếp dữ liệu
  const sortedCustomers = React.useMemo(() => {
    if (!sortConfig.field) return filteredCustomers;

    return [...filteredCustomers].sort((a, b) => {
      if (a[sortConfig.field] < b[sortConfig.field]) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (a[sortConfig.field] > b[sortConfig.field]) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [filteredCustomers, sortConfig]);

  return (
    <>
      <Container maxWidth="80% !important">
        <Box
          sx={{
            mb: 2,
            display: 'flex',
            gap: 2,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <TextField
              placeholder="Search by name or email..."
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              size="small"
              sx={{ width: 300 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
                endAdornment: searchText && (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setSearchText('')} edge="end" size="small">
                      <Search />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <IconButton onClick={handleMoreClick}>
              <MoreVert />
            </IconButton>
          </Box>

          <Button
            variant="outlined"
            onClick={handleClearFilters}
            sx={{
              borderColor: '#F36F40',
              color: '#F36F40',
              '&:hover': {
                borderColor: '#F36F40',
                backgroundColor: 'rgba(243, 111, 64, 0.08)',
              },
            }}
          >
            Clear Filters
          </Button>
        </Box>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMoreClose}
          PaperProps={{
            style: {
              maxHeight: 300,
              width: 200,
            },
          }}
        >
          {allColumns.map(column => (
            <MenuItem key={column.field} onClick={() => handleColumnToggle(column.field)}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={columnVisibility[column.field]}
                    onChange={() => handleColumnToggle(column.field)}
                  />
                }
                label={column.headerName}
              />
            </MenuItem>
          ))}
        </Menu>

        <Paper
          sx={{
            width: '100%',
            overflow: 'hidden',
            borderRadius: '8px',
            boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
          }}
        >
          <Box sx={{ width: '100%', height: '100%' }}>
            <DataGrid
              rows={sortedCustomers}
              columns={orderedColumns}
              initialState={{
                pagination: { paginationModel },
              }}
              pageSizeOptions={[5, 10, 25]}
              disableColumnMenu
              autoHeight
              onRowClick={params => navigate(`/tools/customer-management/${params.row.id}`)}
              sx={{
                border: 0,
                '& .MuiDataGrid-main': {
                  // Đảm bảo nội dung không bị tràn
                  overflow: 'unset',
                },
                '& .MuiDataGrid-columnHeaders': {
                  backgroundColor: '#FDD1B3',
                  color: '#333',
                  fontWeight: 'bold',
                },
                '& .MuiDataGrid-columnHeader': {
                  backgroundColor: '#FDD1B3',
                },
                '& .MuiDataGrid-columnHeaderTitle': {
                  fontWeight: 'bold',
                },
                '& .MuiDataGrid-filler': {
                  backgroundColor: '#FDD1B3',
                },
                '& .MuiDataGrid-row': {
                  background: '#FFF6ED',
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: '#FFE4D6',
                  },
                },
                '& .MuiDataGrid-cell': {
                  borderRight: 'none',
                },
                '& .MuiDataGrid-footerContainer': {
                  backgroundColor: '#fff',
                  borderTop: '1px solid rgba(224, 224, 224, 1)',
                },
                '& .MuiTablePagination-root': {
                  marginRight: '0px',
                },
              }}
              getRowId={row => row.id}
              pagination
              paginationMode="server"
              paginationModel={paginationModel}
              onPaginationModelChange={setPaginationModel}
              rowCount={totalRows}
            />
          </Box>
        </Paper>
      </Container>
      <Zoom timeout={500} unmountOnExit in={true}>
        <Fab
          sx={{
            position: 'fixed',
            bottom: {
              md: 20,
              xs: 100,
            },
            right: 20,
            transition: 'all 0.5s ease',
            backgroundColor: '#F36F40',
            '&:hover': {
              bgcolor: '#F36F40',
            },
          }}
          onClick={() => setCreateModalOpen(true)}
          aria-label="add"
        >
          <AddIcon sx={{ color: '#fff' }} />
        </Fab>
      </Zoom>

      <ModalCreateCustomer
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => {
          // Refresh customer list after successful creation
          const fetchCustomers = async () => {
            try {
              const res = await customerService.getCustomers();
              setCustomers(res.data?.data?.data?.data || []);
            } catch (err) {
              console.error('Fetch customers failed:', err);
            }
          };
          fetchCustomers();
        }}
      />

      <Dialog open={deleteDialogOpen} onClose={handleCloseDeleteDialog} maxWidth="xs" fullWidth>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this customer? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDeleteDialog} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            color="error"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default CustomerManagement;
