import { useState, useMemo } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import { Box, Typography, Alert, Button, ButtonGroup } from '@mui/material';
import { DateRange } from 'react-date-range';
import moment from 'moment';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import PersonIcon from '@mui/icons-material/Person';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SpaIcon from '@mui/icons-material/Spa';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import formatCurrency from '../../../utils/formatCurrency';

// Dummy data with dates - Thêm nhiều dữ liệu hơn cho mỗi staff
const revenueByStaffData = [
  { id: 1, staffName: 'Staff 14', totalRevenue: 2276, deposits: 335, date: '2025-07-15' },
  { id: 2, staffName: 'Staff 14', totalRevenue: 1800, deposits: 280, date: '2025-07-10' },
  { id: 3, staffName: 'Staff 14', totalRevenue: 1500, deposits: 220, date: '2025-07-05' },
  { id: 4, staffName: 'Staff 14', totalRevenue: 2000, deposits: 300, date: '2025-07-01' },
  { id: 5, staffName: 'Staff 12', totalRevenue: 2232, deposits: 399, date: '2025-06-20' },
  { id: 6, staffName: 'Staff 12', totalRevenue: 1900, deposits: 350, date: '2025-06-15' },
  { id: 7, staffName: 'Staff 12', totalRevenue: 1700, deposits: 320, date: '2025-06-10' },
  { id: 8, staffName: 'Staff 5', totalRevenue: 2206, deposits: 362, date: '2025-06-13' },
  { id: 9, staffName: 'Staff 5', totalRevenue: 1850, deposits: 330, date: '2025-06-08' },
  { id: 10, staffName: 'Staff 5', totalRevenue: 1600, deposits: 290, date: '2025-06-03' },
];

const staffPerformanceData = [
  {
    id: 1,
    staffName: 'Staff 15',
    bookingValue: 2793,
    bookings: 24,
    refund: 227,
    aov: 116.36,
    date: '2025-07-10',
  },
  {
    id: 2,
    staffName: 'Staff 18',
    bookingValue: 2717,
    bookings: 28,
    refund: 94,
    aov: 97.04,
    date: '2025-06-14',
  },
  {
    id: 3,
    staffName: 'Staff 11',
    bookingValue: 2504,
    bookings: 26,
    refund: 182,
    aov: 96.32,
    date: '2025-05-23',
  },
  {
    id: 4,
    staffName: 'Staff 12',
    bookingValue: 2468,
    bookings: 26,
    refund: 142,
    aov: 94.92,
    date: '2025-05-12',
  },
  {
    id: 5,
    staffName: 'Staff 7',
    bookingValue: 2386,
    bookings: 22,
    refund: 40,
    aov: 108.45,
    date: '2025-04-21',
  },
];

const locationPerformanceData = [
  {
    id: 1,
    location: 'Perth',
    totalBookingValue: 15450,
    bookings: 167,
    aov: 92.51,
    date: '2025-07-05',
  },
  {
    id: 2,
    location: 'Melbourne',
    totalBookingValue: 12800,
    bookings: 142,
    aov: 90.14,
    date: '2025-06-14',
  },
  {
    id: 3,
    location: 'Sydney',
    totalBookingValue: 9200,
    bookings: 104,
    aov: 88.46,
    date: '2025-05-13',
  },
];

const topTrendingServicesData = [
  {
    id: 1,
    serviceName: 'Hairstyles New',
    bookings: 125,
    change: 21,
    totalValue: 12500,
    date: '2025-07-15',
  },
  {
    id: 2,
    serviceName: 'Microblading',
    bookings: 98,
    change: 5,
    totalValue: 19600,
    date: '2025-06-25',
  },
  {
    id: 3,
    serviceName: 'Lip tattoo',
    bookings: 72,
    change: -3,
    totalValue: 14400,
    date: '2025-05-30',
  },
  {
    id: 4,
    serviceName: 'Hairstyles Comp',
    bookings: 55,
    change: 10,
    totalValue: 4125,
    date: '2025-05-12',
  },
  { id: 5, serviceName: 'Others', bookings: 45, change: 2, totalValue: 3500, date: '2025-04-21' },
];

// Column definitions
const revenueByStaffColumns = [
  { field: 'staffName', headerName: 'SALE NAME', flex: 1 },
  {
    field: 'totalRevenue',
    headerName: 'TOTAL REVENUE',
    flex: 1,
    renderCell: params => formatCurrency(params.value),
  },
  {
    field: 'deposits',
    headerName: 'DEPOSITS',
    flex: 1,
    renderCell: params => formatCurrency(params.value),
  },
];

const staffPerformanceColumns = [
  { field: 'staffName', headerName: 'SALE NAME', flex: 1 },
  {
    field: 'bookingValue',
    headerName: 'BOOKING VALUE',
    flex: 1,
    renderCell: params => formatCurrency(params.value),
  },
  { field: 'bookings', headerName: 'BOOKINGS', flex: 1 },
  {
    field: 'refund',
    headerName: 'REFUND',
    flex: 1,
    renderCell: params => formatCurrency(params.value),
  },
  {
    field: 'aov',
    headerName: 'AOV',
    flex: 1,
    renderCell: params => formatCurrency(params.value),
  },
];

const locationPerformanceColumns = [
  { field: 'location', headerName: 'LOCATION', flex: 1 },
  {
    field: 'totalBookingValue',
    headerName: 'TOTAL BOOKING VALUE',
    flex: 1,
    renderCell: params => formatCurrency(params.value),
  },
  { field: 'bookings', headerName: 'BOOKINGS', flex: 1 },
  {
    field: 'aov',
    headerName: 'AOV',
    flex: 1,
    renderCell: params => formatCurrency(params.value),
  },
];

const topTrendingServicesColumns = [
  { field: 'serviceName', headerName: 'SERVICE NAME', flex: 1 },
  { field: 'bookings', headerName: 'BOOKINGS', flex: 1 },
  {
    field: 'change',
    headerName: '% CHANGE',
    flex: 1,
    renderCell: params => (
      <span className={params.value >= 0 ? 'text-green-500' : 'text-red-500'}>
        {params.value >= 0 ? `+${params.value}%` : `${params.value}%`}
      </span>
    ),
  },
  {
    field: 'totalValue',
    headerName: 'TOTAL VALUE',
    flex: 1,
    renderCell: params => formatCurrency(params.value),
  },
];

const TableSection = ({ title, icon, data, columns }) => (
  <div className="bg-white rounded-lg p-6 shadow-sm">
    <div className="flex items-center gap-2 mb-4">
      {icon}
      <Typography variant="h6" className="font-medium">
        {title}
      </Typography>
    </div>
    <div style={{ height: 400, width: '100%' }}>
      <DataGrid
        rows={data}
        columns={columns}
        pageSize={5}
        rowsPerPageOptions={[5]}
        disableSelectionOnClick
        className="border-none"
        components={{
          ColumnHeaders: props => (
            <div style={{ backgroundColor: '#FDD1B3', color: '#ffffff' }}>{props.children}</div>
          ),
        }}
        sx={{
          '.MuiDataGrid-columnHeaders': {
            backgroundColor: '#f36f40 !important',
            color: '#ffffff !important',
            fontSize: '0.8rem !important',
            fontWeight: 'bold',
          },
          '.MuiDataGrid-columnHeader': {
            backgroundColor: '#f36f40 !important',
            color: '#ffffff !important',
          },
          '.MuiDataGrid-columnHeaderTitle': {
            color: '#ffffff !important',
            fontWeight: 'bold',
            fontSize: '0.8rem !important',
          },
          '.MuiDataGrid-columnSeparator': {
            color: '#ffffff !important',
          },
          '& .MuiDataGrid-cell': {
            borderBottom: '1px solid #e0e0e0',
            fontSize: '0.8rem !important',
          },
          '& .MuiDataGrid-row': {
            '&:hover': {
              backgroundColor: '#FFF8F3',
            },
          },
        }}
      />
    </div>
  </div>
);

export default function Details() {
  const [dateRange, setDateRange] = useState([
    {
      startDate: moment().subtract(7, 'days').toDate(),
      endDate: moment().toDate(),
      key: 'selection',
    },
  ]);
  const [error, setError] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [isDateFiltered, setIsDateFiltered] = useState(false);
  const [activePreset, setActivePreset] = useState('7days');

  const presetRanges = [
    { label: '7 Days', value: '7days', days: 7 },
    { label: '30 Days', value: '30days', days: 30 },
    { label: '60 Days', value: '60days', days: 60 },
    { label: '90 Days', value: '90days', days: 90 },
  ];

  const handlePresetClick = preset => {
    const newRange = {
      startDate: moment().subtract(preset.days, 'days').toDate(),
      endDate: moment().toDate(),
      key: 'selection',
    };
    setDateRange([newRange]);
    setIsDateFiltered(true);
    setActivePreset(preset.value);
    setShowCalendar(false);
  };

  const filterDataByDateRange = (data, staffName = null) => {
    if (!isDateFiltered) return data;

    const startDate = moment(dateRange[0].startDate).startOf('day');
    const endDate = moment(dateRange[0].endDate).endOf('day');

    // Filter by date range and staff name if provided
    const filteredData = data.filter(item => {
      const itemDate = moment(item.date);
      const dateMatch = itemDate.isBetween(startDate, endDate, 'day', '[]');
      return staffName ? dateMatch && item.staffName === staffName : dateMatch;
    });

    // Nếu không có dữ liệu, trả về mảng rỗng
    if (filteredData.length === 0) return [];

    // If filtering by staff, aggregate the data
    if (staffName) {
      const aggregatedData = filteredData.reduce((acc, curr) => {
        // Sum up all numeric values
        Object.keys(curr).forEach(key => {
          if (typeof curr[key] === 'number') {
            acc[key] = (acc[key] || 0) + curr[key];
          }
        });
        // Keep non-numeric values from the latest record
        Object.keys(curr).forEach(key => {
          if (typeof curr[key] !== 'number' && key !== 'id') {
            acc[key] = curr[key];
          }
        });
        return acc;
      }, {});

      // Calculate averages if needed (e.g., for AOV)
      if (aggregatedData.bookingValue && aggregatedData.bookings) {
        aggregatedData.aov = aggregatedData.bookingValue / aggregatedData.bookings;
      }

      return [{ ...aggregatedData, id: filteredData[0].id }];
    }

    return filteredData;
  };

  // Memoize filtered data with staff name
  const filteredRevenueData = useMemo(() => {
    const uniqueStaff = [...new Set(revenueByStaffData.map(item => item.staffName))];
    return uniqueStaff
      .map(staffName => {
        const staffData = filterDataByDateRange(revenueByStaffData, staffName);
        // Nếu không có dữ liệu, trả về object với giá trị mặc định
        if (staffData.length === 0) {
          return {
            id: `${staffName}-empty`, // Tạo id unique
            staffName: staffName,
            totalRevenue: 0,
            deposits: 0,
            date: moment(dateRange[0].endDate).format('YYYY-MM-DD'),
          };
        }
        return staffData[0];
      })
      .filter(Boolean); // Lọc bỏ các giá trị null/undefined nếu có
  }, [dateRange, isDateFiltered]);

  const filteredPerformanceData = useMemo(() => {
    const uniqueStaff = [...new Set(staffPerformanceData.map(item => item.staffName))];
    return uniqueStaff
      .map(staffName => {
        const staffData = filterDataByDateRange(staffPerformanceData, staffName);
        // Nếu không có dữ liệu, trả về object với giá trị mặc định
        if (staffData.length === 0) {
          return {
            id: `${staffName}-empty`,
            staffName: staffName,
            bookingValue: 0,
            bookings: 0,
            refund: 0,
            aov: 0,
            date: moment(dateRange[0].endDate).format('YYYY-MM-DD'),
          };
        }
        return staffData[0];
      })
      .filter(Boolean);
  }, [dateRange, isDateFiltered]);

  const filteredLocationData = useMemo(
    () => filterDataByDateRange(locationPerformanceData),
    [dateRange, isDateFiltered]
  );
  const filteredServicesData = useMemo(
    () => filterDataByDateRange(topTrendingServicesData),
    [dateRange, isDateFiltered]
  );

  const validateDateRange = (start, end) => {
    const startMoment = moment(start);
    const endMoment = moment(end);
    const now = moment();
    const threeMonthsAgo = moment().subtract(3, 'months');

    if (!startMoment.isValid() || !endMoment.isValid()) return 'Please select start and end date';
    if (startMoment.isAfter(now)) return 'Start date cannot be in the future';
    if (endMoment.isAfter(now)) return 'End date cannot be in the future';
    if (startMoment.isAfter(endMoment)) return 'Start date cannot be after end date';
    if (startMoment.isBefore(threeMonthsAgo)) return 'Can only view data from the last 3 months';

    return '';
  };

  const handleDateRangeChange = ranges => {
    const { startDate, endDate } = ranges.selection;
    const validationError = validateDateRange(startDate, endDate);
    setError(validationError);

    if (!validationError) {
      setDateRange([ranges.selection]);
      setIsDateFiltered(true);
      setActivePreset('');
    }
  };

  const handleClearFilter = () => {
    setIsDateFiltered(false);
    setActivePreset('');
  };

  return (
    <div className="space-y-6">
      {/* Date Range Picker */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <Typography variant="subtitle1" className="font-medium text-gray-700">
              Select Date Range
            </Typography>
            <div className="flex items-center gap-4">
              <ButtonGroup size="small" aria-label="date range presets">
                {presetRanges.map(preset => (
                  <Button
                    key={preset.value}
                    variant={activePreset === preset.value ? 'contained' : 'outlined'}
                    onClick={() => handlePresetClick(preset)}
                    sx={{
                      borderColor: '#f36f40',
                      color: activePreset === preset.value ? '#ffffff' : '#f36f40',
                      backgroundColor: activePreset === preset.value ? '#f36f40' : 'transparent',
                      '&:hover': {
                        borderColor: '#f36f40',
                        backgroundColor: activePreset === preset.value ? '#f36f40' : 'transparent',
                      },
                    }}
                  >
                    {preset.label}
                  </Button>
                ))}
              </ButtonGroup>
              {isDateFiltered && (
                <>
                  <Typography variant="body2" color="text.secondary">
                    {moment(dateRange[0].startDate).format('DD/MM/YYYY')} -{' '}
                    {moment(dateRange[0].endDate).format('DD/MM/YYYY')}
                  </Typography>
                  <Button variant="text" size="small" color="error" onClick={handleClearFilter}>
                    Clear
                  </Button>
                </>
              )}
              <Button
                variant="outlined"
                size="small"
                startIcon={<CalendarMonthIcon />}
                onClick={() => setShowCalendar(!showCalendar)}
                sx={{
                  borderColor: '#f36f40',
                  color: '#f36f40',
                  '&:hover': {
                    borderColor: '#f36f40',
                    backgroundColor: 'transparent',
                  },
                }}
              >
                Choose Date
              </Button>
            </div>
          </div>
          {showCalendar && (
            <div className="flex flex-col items-start gap-4">
              <DateRange
                onChange={handleDateRangeChange}
                moveRangeOnFirstSelection={false}
                months={2}
                ranges={dateRange}
                direction="horizontal"
                maxDate={moment().toDate()}
                minDate={moment().subtract(3, 'months').toDate()}
                className="border rounded-md"
                dateDisplayFormat="dd/MM/yyyy"
              />
            </div>
          )}
          {error && (
            <Alert severity="error" className="mt-2">
              {error}
            </Alert>
          )}
        </div>
      </div>

      {/* Grid Layout with Filtered Data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TableSection
          title="Revenue by staff"
          icon={<PersonIcon className="text-emerald-500" />}
          data={filteredRevenueData}
          columns={revenueByStaffColumns}
        />
        <TableSection
          title="Staff Performance"
          icon={<TrendingUpIcon className="text-purple-500" />}
          data={filteredPerformanceData}
          columns={staffPerformanceColumns}
        />
        <TableSection
          title="Location Performance"
          icon={<LocationOnIcon className="text-blue-500" />}
          data={filteredLocationData}
          columns={locationPerformanceColumns}
        />
        <TableSection
          title="Top Trending Services"
          icon={<SpaIcon className="text-orange-500" />}
          data={filteredServicesData}
          columns={topTrendingServicesColumns}
        />
      </div>
    </div>
  );
}
