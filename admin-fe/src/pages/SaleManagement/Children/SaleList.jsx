import React, { useState, useMemo, useEffect } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import Box from '@mui/material/Box';
import { useNavigate } from 'react-router-dom';
import { pathRoutes } from '../../../constants/breadcrumbPaths';
import { SaleManagementServices } from '../../../services/SaleManagement.services';
import { Select, MenuItem, FormControl, Drawer, Typography, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import FilterListIcon from '@mui/icons-material/FilterList';
import formatCurrency from '../../../utils/formatCurrency';
import { useTenant } from '../../../context/TenantContext';
import { useLocation } from '../../../context/LocationContext';

// Helper component for Filter Chips
const FilterChips = ({ chips, onRemove }) => (
  <div className="flex flex-wrap gap-1 mt-2">
    {chips.map((chip, index) => (
      <span
        key={index}
        className="inline-flex items-center px-3 py-1 rounded-md bg-orange-100 border border-orange-200 text-orange-700 text-sm cursor-pointer hover:bg-orange-200"
        onClick={() => onRemove && onRemove(index)}
      >
        {chip}
        {onRemove && <span className="ml-1 text-orange-600">×</span>}
      </span>
    ))}
  </div>
);

const kpiRangeOptions = [
  { label: 'All KPI ranges', value: '' },
  { label: 'Achieved', value: 'Achieved' },
  { label: 'Not achieved', value: 'Not achieved' },
  { label: 'Nearly Achieved', value: 'Nearly Achieved' },
];

const activeStatusOptions = [
  { label: 'All', value: '' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Inactive', value: 'INACTIVE' },
];
const monthOptions = [
  { label: 'All Months', value: '' },
  ...Array.from({ length: 12 }, (_, i) => ({
    label: (i + 1).toString().padStart(2, '0'),
    value: (i + 1).toString().padStart(2, '0'),
  })),
];
const yearOptions = [
  { label: 'All Years', value: '' },
  ...Array.from({ length: 5 }, (_, i) => {
    const year = 2023 + i;
    return { label: year.toString(), value: year.toString() };
  }),
];

const SaleList = () => {
  const { tenantId } = useTenant();
  const { locations } = useLocation();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState([]);
  const [statusValue, setStatusValue] = useState('');
  const [activeStatus, setActiveStatus] = useState([]);
  const [activeStatusValue, setActiveStatusValue] = useState('');
  const [month, setMonth] = useState(''); // Default to empty = "All Months"
  const [year, setYear] = useState(''); // Default to empty = "All Years"
  const [location, setLocation] = useState([]);
  const [locationValue, setLocationValue] = useState(''); // Default to empty = "All locations"
  const [kpiRange, setKpiRange] = useState([]);
  const [kpiRangeValue, setKpiRangeValue] = useState(''); // Default to empty = "All KPI ranges"
  const [tab, setTab] = useState('assigned'); // Mặc định là assigned

  // Applied filters state (chỉ filter khi nhấn Apply)
  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    status: [],
    month: '',
    year: '',
    location: [],
    kpiRange: [],
  });

  // Helper function to add value to array and clear dropdown
  const addToArrayAndClear = (value, array, setArray, setValue) => {
    if (value === '') {
      // Khi chọn "All" (empty string) - clear tất cả selections
      setArray([]);
    } else if (value && !array.includes(value)) {
      // Add new value nếu chưa có trong array
      setArray([...array, value]);
    }
    setValue('');
  };
  const [openModalEdit, setOpenModalEdit] = useState(false);
  const [openInviteModal, setOpenInviteModal] = useState(false);
  const [openFilterDrawer, setOpenFilterDrawer] = useState(false);
  const navigate = useNavigate();

  const [listSale, setListSale] = useState([]);
  const [loading, setLoading] = useState(false);

  // Handlers cho tab switching
  const handleTabChange = newTab => {
    setTab(newTab);
  };

  // Apply filters function (chỉ cho advanced filters, search đã real-time)
  const handleApplyFilters = () => {
    setAppliedFilters(prev => ({
      ...prev,
      status: status,
      month: month,
      year: year,
      location: location,
      kpiRange: kpiRange,
    }));
    setOpenFilterDrawer(false);
  };

  // Clear all filters function
  const handleClearFilters = () => {
    setStatus([]);
    setStatusValue('');
    setMonth('');
    setYear('');
    setLocation([]);
    setLocationValue('');
    setKpiRange([]);
    setKpiRangeValue('');
    setAppliedFilters({
      search: '',
      status: [],
      month: '',
      year: '',
      location: [],
      kpiRange: [],
    });
    setOpenFilterDrawer(false);
  };

  const handleGetAllListSale = async () => {
    try {
      setLoading(true);
      const params = {
        assignment: tab === 'assigned' ? 'assigned' : 'unassigned',
      };
      const res = await SaleManagementServices.getAllSaleList(params);

      // Xử lý data khác nhau cho assigned và unassigned
      if (tab === 'assigned') {
        setListSale(res.data.data.data);
      } else {
        // Với unassigned, data nằm trong salesWithoutKpi
        setListSale(res.data.data.data || []);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGetAllListSale();
  }, [tenantId, tab]);

  const filteredRows = useMemo(() => {
    return listSale.filter(item => {
      // TenantId filter - check both assigned and unassigned structures
      const itemTenantId = item.sale?.tenantId || item.tenantId;
      const tenantMatch = !tenantId || itemTenantId === tenantId;

      // Handle both assigned and unassigned data structures
      const nameAssigned = `${item.sale?.firstName || ''} ${item.sale?.lastName || ''}`.trim();
      const nameUnassigned = `${item.firstName || ''} ${item.lastName || ''}`.trim();
      const saleName = (nameAssigned || nameUnassigned).trim();

      const period = `${item.periodNumber?.toString().padStart(2, '0') || ''}/${item.year || ''}`;

      // Search match - handle both data types (sử dụng appliedFilters thay vì search real-time)
      const searchMatch =
        appliedFilters.search.trim() === '' ||
        saleName.toLowerCase().includes(appliedFilters.search.toLowerCase()) ||
        item.kpiLocations?.some(kpiLoc =>
          kpiLoc?.location?.name?.toLowerCase().includes(appliedFilters.search.toLowerCase())
        );

      // Status filter: handle both assigned (item.sale.status) and unassigned (item.status)
      const saleStatus = item.sale?.status || item.status || '';
      const statusMatch =
        appliedFilters.status.length === 0 || appliedFilters.status.includes(saleStatus);

      // Period filters - only apply for assigned items
      const [rowMonth, rowYear] = (period || '/').split('/');
      const monthMatch =
        tab === 'unassigned' || appliedFilters.month === '' || rowMonth === appliedFilters.month;
      const yearMatch =
        tab === 'unassigned' || appliedFilters.year === '' || rowYear === appliedFilters.year;

      // Location filter: for assigned have kpiLocations, for unassigned - no location filter applied
      const locationMatch =
        appliedFilters.location.length === 0 ||
        (tab === 'assigned'
          ? item.kpiLocations &&
          item.kpiLocations.some(kpiLoc => appliedFilters.location.includes(kpiLoc?.location?.id))
          : true); // Unassigned items have no locations to filter

      // KPI Range filter: for assigned check item.status (achievement), unassigned doesn't have this concept
      const kpiMatch =
        appliedFilters.kpiRange.length === 0 ||
        (tab === 'assigned' ? appliedFilters.kpiRange.includes(item.status) : true);

      return (
        tenantMatch &&
        searchMatch &&
        statusMatch &&
        monthMatch &&
        yearMatch &&
        locationMatch &&
        kpiMatch
      );
    });
  }, [listSale, appliedFilters, tab, tenantId]);

  const columns = [
    {
      field: 'salesperson',
      headerName: 'Sale name',
      flex: 1,
      maxWidth: 300,
      renderCell: params => {
        const item = params.row;
        const nameFromSale = `${item.sale?.firstName || ''} ${item.sale?.lastName || ''}`.trim();
        const nameFromRoot = `${item.firstName || ''} ${item.lastName || ''}`.trim();
        const name = (nameFromSale || nameFromRoot || '').trim();
        const email = item.sale?.email || item.email || '';
        const initial = (name || '-').charAt(0).toUpperCase();

        return (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
              <span className="text-xs font-semibold text-orange-600">{initial}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-gray-900">{name || '-'}</span>
              {(email || '').trim() !== '' && (
                <span className="text-xs text-gray-500">{email}</span>
              )}
            </div>
          </div>
        );
      },
      sortable: false,
      filterable: false,
    },
    {
      field: 'location',
      headerName: 'Assigned location',
      minWidth: 150,
      sortable: false,
      filterable: false,
      renderCell: params => {
        const item = params.row;
        const locationName = item.kpiLocations?.[0]?.location?.name || '-';
        return <span className="text-sm text-gray-900">{locationName}</span>;
      },
    },
    {
      field: 'period',
      headerName: 'Time period',
      minWidth: 120,
      sortable: false,
      filterable: false,
      renderCell: params => {
        const item = params.row;
        if (!item?.periodNumber || !item?.year)
          return <span className="text-sm text-gray-900">-</span>;
        const period = `${item.periodNumber.toString().padStart(2, '0')}/${item.year}`;
        return <span className="text-sm text-gray-900">{period}</span>;
      },
    },
    {
      field: 'target',
      headerName: 'KPI target',
      minWidth: 140,
      sortable: false,
      filterable: false,
      renderCell: params => {
        const item = params.row;
        const target = item.target != null ? formatCurrency(item.target) : '-';
        return <span className="text-sm text-gray-900">{target}</span>;
      },
    },
    {
      field: 'achieved',
      headerName: 'KPI achieved',
      minWidth: 140,
      sortable: false,
      filterable: false,
      renderCell: params => {
        const item = params.row;
        const achieved = item.kpiAchieved != null ? formatCurrency(item.kpiAchieved) : '-';
        return <span className="text-sm text-gray-900">{achieved}</span>;
      },
    },
    {
      field: 'percentage',
      headerName: 'Percentage',
      minWidth: 200,
      renderCell: params => {
        const item = params.row;
        // Tính toán percentage dựa trên achievement và target
        let percentageValue = 0;
        if (item.achievement != null && item.target != null && item.target > 0) {
          percentageValue = Math.round(
            (Number.parseFloat(item.achievement) / Number.parseFloat(item.target)) * 100
          );
        } else if (item.percentage != null) {
          percentageValue = item.percentage;
        }

        if (percentageValue == null) return <span className="text-sm text-gray-900">-</span>;
        percentageValue = Math.max(percentageValue, 0); // Chỉ giới hạn tối thiểu là 0, không giới hạn tối đa
        return (
          <div className="w-full">
            <div className="flex items-center gap-2 mb-1">
              <div className="flex-1 bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${percentageValue >= 80
                    ? 'bg-green-500'
                    : percentageValue >= 50
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                    }`}
                  style={{ width: `${Math.min(percentageValue, 100)}%` }}
                />
              </div>
              <span className="text-sm font-medium text-gray-700 min-w-[45px]">
                {percentageValue}%
              </span>
            </div>
          </div>
        );
      },
      sortable: false,
      filterable: false,
    },
    {
      field: 'status',
      headerName: 'Status',
      minWidth: 150,
      renderCell: params => {
        const item = params.row;
        const saleStatus = item.sale?.status || item.status;
        if (!saleStatus) return <span className="text-sm text-gray-900">-</span>;
        return saleStatus === 'ACTIVE' ? (
          <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
            Active
          </span>
        ) : (
          <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-500 text-xs font-semibold">
            Inactive
          </span>
        );
      },
      sortable: false,
      filterable: false,
    },
  ];

  return (
    <>
      <div className="space-y-8">
        <Box className="bg-white rounded-xl p-6 shadow" sx={{ width: '100%' }}>
          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
            <div className="flex flex-1 gap-3 items-end">
              {/* Search Input */}
              <div className="relative w-full max-w-xs">
                <label className="block text-xs font-medium text-gray-700 mb-1">Search</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      aria-hidden="true"
                    >
                      <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
                        <title>Search</title>
                        <path
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1 0 6.65 6.65a7.5 7.5 0 0 0 10.6 10.6Z"
                        />
                      </svg>
                    </span>
                    <input
                      type="text"
                      className="pl-10 pr-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-200 w-full text-sm"
                      placeholder="Search by name, location..."
                      value={appliedFilters.search}
                      onChange={e =>
                        setAppliedFilters(prev => ({ ...prev, search: e.target.value }))
                      }
                      aria-label="Search by name, location"
                    />
                  </div>
                </div>
              </div>

              {/* Filter Button */}
              <button
                type="button"
                className="flex items-center gap-2 border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 text-gray-700 font-semibold px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-200"
                tabIndex={0}
                aria-label="Filter"
                onClick={() => setOpenFilterDrawer(true)}
              >
                <FilterListIcon sx={{ fontSize: 20 }} />
                Filter
              </button>
            </div>
            <div className="flex gap-3 shrink-0">
              {/* Add KPI Button */}
              <button
                type="button"
                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold px-5 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-200"
                tabIndex={0}
                aria-label="Add KPI"
                onClick={() => {
                  navigate(pathRoutes.staticRoutes.createSaleManagement.path);
                }}
              >
                <span className="text-lg font-bold">+</span>
                Add KPI
              </button>
              {/* Invite Button */}
              <button
                type="button"
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200"
                tabIndex={0}
                aria-label="Invite"
                onClick={() => setOpenInviteModal(true)}
              >
                <span className="text-lg font-bold">@</span>
                Invite
              </button>
            </div>
          </div>
          <div className="flex gap-3 pb-2">
            {/* KPI Assigned Button */}
            <button
              type="button"
              className={`flex items-center gap-2 border h-7 font-semibold px-3 py-1 rounded-full text-sm ${tab === 'assigned'
                ? 'border-orange-500 bg-[#FDD1B3] text-[#B93815]'
                : 'border-[#E9EAEB] bg-[#F9FAFB] text-gray-500'
                }`}
              tabIndex={0}
              aria-label="KPI Assigned"
              onClick={() => handleTabChange('assigned')}
            >
              KPI Assigned
            </button>
            {/* Not Assigned Button */}
            <button
              type="button"
              className={`flex items-center gap-2 border h-7 font-semibold px-3 py-1 rounded-full text-sm ${tab === 'unassigned'
                ? 'border-orange-500 bg-[#FDD1B3] text-[#B93815]'
                : 'border-[#E9EAEB] bg-[#F9FAFB] text-gray-500'
                }`}
              tabIndex={0}
              aria-label="Not Assigned"
              onClick={() => handleTabChange('unassigned')}
            >
              Not Assigned
            </button>
          </div>
          <DataGrid
            rows={filteredRows}
            columns={columns}
            loading={loading}
            isRowSelectable={params => {
              const item = params.row;
              const saleStatus = item.sale?.status || item.status || 'INACTIVE';
              return saleStatus === 'ACTIVE';
            }}
            onRowClick={params => {
              const item = params.row;
              const saleStatus = item.sale?.status || item.status || 'INACTIVE';

              // Chỉ navigate khi status là ACTIVE
              if (saleStatus === 'ACTIVE') {
                if (tab === 'assigned') {
                  navigate(
                    `/tools/sale-management/create-sale-management?saleId=${params.row.sale.id}`
                  );
                } else {
                  navigate(`/tools/sale-management/create-sale-management?saleId=${params.row.id}`);
                }
              }
            }}
            initialState={{
              pagination: {
                paginationModel: { pageSize: 10 },
              },
            }}
            pageSizeOptions={[10, 20, 50, 100]}
            disableRowSelectionOnClick
            disableColumnMenu
            getRowClassName={params => {
              const item = params.row;
              // Handle both assigned and unassigned data structures
              const saleStatus = item.sale?.status || item.status || 'INACTIVE';

              // For not assigned tab with ACTIVE status, don't disable
              if (tab === 'unassigned' && saleStatus === 'ACTIVE') {
                return 'active-row'; // Active styling
              }

              // For assigned tab or inactive status, apply disabled styling
              return saleStatus === 'INACTIVE' ? 'inactive-row' : 'active-row';
            }}
            sx={{
              border: 0,
              height: '500px',
              '& .MuiDataGrid-main': {
                overflow: 'auto',
              },
              '& .MuiDataGrid-columnHeaders': {
                backgroundColor: '#FAFAFA',
                color: '#333',
                fontWeight: 'bold',
              },
              '& .MuiDataGrid-columnHeader': {
                backgroundColor: '#FAFAFA',
              },
              '& .MuiDataGrid-columnHeaderTitle': {
                fontWeight: 'bold',
              },
              '& .MuiDataGrid-row': {
                borderBottom: '1px solid #E5E7EB',
                minHeight: '72px !important',
              },
              '& .MuiDataGrid-cell': {
                height: '72px !important',
                display: 'flex',
                alignItems: 'center',
                padding: '16px 24px',
              },
              '& .MuiDataGrid-row.inactive-row': {
                opacity: 0.5,
                backgroundColor: '#f9fafb',
                cursor: 'not-allowed',
              },
              '& .MuiDataGrid-row.inactive-row .MuiDataGrid-cell': {
                color: '#9ca3af',
              },
              '& .MuiDataGrid-row.active-row': {
                cursor: 'pointer',
                '&:hover': {
                  backgroundColor: '#fef3ec',
                },
              },
            }}
          />
        </Box>
      </div>
      {/* Filter Drawer */}
      <Drawer
        anchor="right"
        open={openFilterDrawer}
        onClose={() => setOpenFilterDrawer(false)}
        sx={{
          '& .MuiDrawer-paper': {
            width: 400,
            padding: '24px',
          },
        }}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <Typography variant="h6" component="h2" className="font-bold text-gray-900">
              Advanced filter
            </Typography>
            <IconButton onClick={() => setOpenFilterDrawer(false)} sx={{ color: 'gray.600' }}>
              <CloseIcon />
            </IconButton>
          </div>

          {/* Filter Content */}
          <div className="flex-1 space-y-6">
            {/* Month Filter */}
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">Month</label>
                <FormControl fullWidth size="small">
                  <Select
                    value={appliedFilters.month || ''}
                    onChange={e => {
                      const value = e.target.value;
                      setAppliedFilters(prev => ({ ...prev, month: value }));
                    }}
                    displayEmpty
                    renderValue={value => {
                      const selectedOption = monthOptions.find(opt => opt.value === value);
                      return selectedOption ? selectedOption.label : 'All Months';
                    }}
                  >
                    {monthOptions.map(opt => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </div>

              {/* Year Filter */}
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">Years</label>
                <FormControl fullWidth size="small">
                  <Select
                    value={appliedFilters.year || ''}
                    onChange={e => {
                      const value = e.target.value;
                      setAppliedFilters(prev => ({ ...prev, year: value }));
                    }}
                    displayEmpty
                    renderValue={value => {
                      const selectedOption = yearOptions.find(opt => opt.value === value);
                      return selectedOption ? selectedOption.label : 'All Years';
                    }}
                  >
                    {yearOptions.map(opt => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </div>
            </div>

            {/* Location Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Locations</label>
              <FormControl fullWidth size="small">
                <Select
                  value={locationValue || ''}
                  onChange={e => {
                    const value = e.target.value;
                    if (value === '') {
                      // "All locations" selected - clear locations immediately
                      setLocation([]);
                      setLocationValue('');
                    } else {
                      addToArrayAndClear(value, location, setLocation, setLocationValue);
                    }
                  }}
                  displayEmpty
                  renderValue={value => {
                    if (value === '') return 'All locations';
                    const loc = locations.find(l => l.id === value);
                    return loc ? loc.name : 'All locations';
                  }}
                >
                  {locations.map(loc => (
                    <MenuItem key={loc.id} value={loc.id}>
                      {loc.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FilterChips
                chips={appliedFilters.location.map(
                  id => locations.find(l => l.id === id)?.name || 'Unknown'
                )}
                onRemove={index => {
                  const newLocation = appliedFilters.location.filter((_, i) => i !== index);
                  setAppliedFilters(prev => ({ ...prev, location: newLocation }));
                }}
              />
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <FormControl fullWidth size="small">
                <Select
                  value={statusValue || ''}
                  onChange={e => {
                    const value = e.target.value;
                    if (value === '') {
                      // "All status" selected - clear status immediately
                      setStatus([]);
                      setStatusValue('');
                    } else {
                      addToArrayAndClear(value, status, setStatus, setStatusValue);
                    }
                  }}
                  displayEmpty
                  renderValue={value => {
                    if (value === '') return 'All status';
                    return value || 'All status';
                  }}
                >
                  <MenuItem value="">All status</MenuItem>
                  {activeStatusOptions.slice(1).map(opt => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FilterChips
                chips={appliedFilters.status}
                onRemove={index => {
                  const newStatus = appliedFilters.status.filter((_, i) => i !== index);
                  setAppliedFilters(prev => ({ ...prev, status: newStatus }));
                }}
              />
            </div>

            {/* KPI Range Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">KPI Range</label>
              <FormControl fullWidth size="small">
                <Select
                  value={kpiRangeValue || ''}
                  onChange={e => {
                    const value = e.target.value;
                    if (value === '') {
                      // "All KPI ranges" selected - clear KPI range immediately
                      setKpiRange([]);
                      setKpiRangeValue('');
                    } else {
                      addToArrayAndClear(value, kpiRange, setKpiRange, setKpiRangeValue);
                    }
                  }}
                  displayEmpty
                  renderValue={value => {
                    if (value === '') return 'All KPI ranges';
                    return value || 'All KPI ranges';
                  }}
                >
                  <MenuItem value="">All KPI ranges</MenuItem>
                  {kpiRangeOptions.slice(1).map(opt => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.value}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FilterChips
                chips={appliedFilters.kpiRange}
                onRemove={index => {
                  const newKpiRange = appliedFilters.kpiRange.filter((_, i) => i !== index);
                  setAppliedFilters(prev => ({ ...prev, kpiRange: newKpiRange }));
                }}
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex gap-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              className="flex-1 py-2 px-4 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-200"
              onClick={handleClearFilters}
            >
              Clear All
            </button>
            <button
              type="button"
              className="flex-1 py-2 px-4 bg-orange-500 text-white font-medium rounded-lg hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-200"
              onClick={handleApplyFilters}
            >
              Apply Filters
            </button>
          </div>
        </div>
      </Drawer>
    </>
  );
};

export default SaleList;
