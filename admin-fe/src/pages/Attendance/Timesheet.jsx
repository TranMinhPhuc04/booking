import React, { useLayoutEffect, useMemo, useRef, useState, useEffect } from 'react';
import {
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Popover,
  TablePagination,
} from '@mui/material';
import AttendanceServices from '../../services/Attendance.services';
import { useTenant } from '../../context/TenantContext';
import { useLocation } from '../../context/LocationContext';
import { DateRange } from 'react-date-range';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import moment from 'moment';
import { useSelector } from 'react-redux';
import { useNotification } from '../../context/NotificationContext';
import { usePermissions } from '../../context/PermissionContext';

const dayHeaders = Array.from({ length: 31 }, (_, index) => `${index + 1}`);

const baseColumns = [
  {
    key: 'no',
    label: 'No.',
    width: 80,
    align: 'left',
    render: row => row.no,
  },
  {
    key: 'name',
    label: 'Name',
    width: 160,
    align: 'left',
    render: row => row.name,
  },
  {
    key: 'email',
    label: 'Email',
    width: 220,
    align: 'left',
    render: row => row.email,
  },
  {
    key: 'role',
    label: 'Role',
    width: 160,
    align: 'left',
    render: row => <Chip label={row.role} size="small" variant="outlined" />,
  },
  {
    key: 'location',
    label: 'Location',
    width: 160,
    align: 'left',
    render: row => <Chip label={row.location} size="small" />,
  },
  {
    key: 'totalHours',
    label: 'Total hours',
    width: 140,
    align: 'left',
    render: row => (
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {row.totalHours}
      </Typography>
    ),
  },
];

// Helper function to create schedule array from API data
const createScheduleFromAPI = (scheduleData, dayHeaders) => {
  const schedule = Array(dayHeaders.length).fill(null); // Use null for empty cells

  if (scheduleData && typeof scheduleData === 'object') {
    Object.entries(scheduleData).forEach(([date, data]) => {
      const dayIndex = parseInt(date.split('-')[2]) - 1; // Extract day from YYYY-MM-DD
      if (dayIndex >= 0 && dayIndex < dayHeaders.length) {
        if (data.times && data.times.length > 0) {
          // Lưu toàn bộ thông tin để có thể edit/delete
          const allTimes = data.times;
          const firstTime = allTimes[0];
          const lastTime = allTimes[allTimes.length - 1];

          // Format hiển thị: nếu có nhiều hơn 2 times, hiển thị cặp đầu/cuối và số lượng
          let displayValue;
          if (allTimes.length === 1) {
            displayValue = firstTime;
          } else if (allTimes.length === 2) {
            displayValue = `${firstTime}\n${lastTime}`;
          } else {
            // Nhiều hơn 2 times: hiển thị cặp đầu/cuối và số lượng times
            displayValue = `${firstTime}\n${lastTime}\n(${allTimes.length} times)`;
          }

          schedule[dayIndex] = {
            value: displayValue,
            allTimes: allTimes, // Lưu toàn bộ times array
            firstTime: firstTime,
            lastTime: lastTime,
            timesCount: allTimes.length,
            date: date, // Lưu date để dùng khi edit/delete
            hasData: true,
            status: data.status,
          };
        } else if (data.status === 'COMPLETED') {
          schedule[dayIndex] = {
            value: 'COMPLETED',
            hasData: true,
            status: data.status,
          };
        } else {
          schedule[dayIndex] = {
            value: data.status || '',
            hasData: true,
            status: data.status,
          };
        }
      }
    });
  }

  return schedule;
};

// Helper function to create row from API data
const createRowFromAPI = (apiData, index) => {
  const schedule = createScheduleFromAPI(apiData.schedule, dayHeaders);

  return {
    no: index + 1,
    name: apiData.user_name || 'Unknown',
    email: apiData.email || '',
    role: apiData.role_name || 'Unknown',
    location: apiData.location_name || 'Unknown',
    totalHours: parseFloat(apiData.total_hours) || 0,
    schedule: schedule,
  };
};

const Timesheet = () => {
  const { tenantId } = useTenant();
  const { canManage } = usePermissions();
  const canEdit = canManage('timesheet', 'edit');
  const canDelete = canManage('timesheet', 'delete');
  const { locations } = useLocation();
  const { userProfile } = useSelector(state => state.UserReducer);
  const { notification } = useNotification();
  const [timesheetData, setTimesheetData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0); // Tổng số records từ API
  const [filters, setFilters] = useState({
    locationId: '',
    month: moment().format('YYYY-MM'), // Mặc định là tháng hiện tại
    // dateRange: [
    //   {
    //     startDate: null,
    //     endDate: null,
    //     key: 'selection',
    //   },
    // ],
    searchName: '',
  });
  const [filtersApplied, setFiltersApplied] = useState(false);
  const [debouncedSearchText, setDebouncedSearchText] = useState('');
  // const [showDateRangePicker, setShowDateRangePicker] = useState(false);
  // const dateRangeAnchorRef = useRef(null);

  // Edit modal states
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedCell, setSelectedCell] = useState(null);
  const [editData, setEditData] = useState({
    checkin_at: null,
    checkout_at: null,
  });

  // Popover states
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [popoverAnchor, setPopoverAnchor] = useState(null);

  // Xây params theo filter; lần đầu không gửi filters (filtersApplied=false), search luôn gửi khi có
  // Month filter luôn được gửi (kể cả lần đầu) để lấy data tháng hiện tại
  const buildParams = () => {
    const params = {
      perpage: rowsPerPage,
      page: page + 1,
    };
    // Month filter luôn được gửi - chỉ gửi số tháng (1-12)
    if (filters.month) {
      const monthNumber = parseInt(filters.month.split('-')[1], 10);
      params.month = monthNumber;
    }
    if (filtersApplied) {
      if (filters.locationId) {
        const selectedLocation = locations.find(loc => loc.id === filters.locationId);
        if (selectedLocation) params.location_name = selectedLocation.name;
      }
      // Date range filter đã bị comment - chỉ dùng month filter
      // const range = filters.dateRange[0];
      // if (range?.startDate) params.from = moment(range.startDate).format('YYYY-MM-DD');
      // if (range?.endDate) params.to = moment(range.endDate).format('YYYY-MM-DD');
    }
    if (debouncedSearchText) params.employee_name = debouncedSearchText;
    return params;
  };

  // Fetch timesheet data từ API theo params hiện tại
  const fetchTimesheetData = async () => {
    try {
      setLoading(true);
      const response = await AttendanceServices.getTimeSheet(buildParams());
      console.log('response', response);
      // API trả về object với structure: { success: true, data: [...], pagination: { page, perpage, total, totalPages } }
      if (response) {
        if (Array.isArray(response)) {
          // Nếu response là array trực tiếp (backward compatibility)
          setTimesheetData(response);
          setTotalCount(response.length);
        } else if (response.data && Array.isArray(response.data)) {
          // Nếu response là object có property data và pagination
          setTimesheetData(response.data);
          setTotalCount(response.pagination?.total || 0);
        } else {
          console.error('Invalid API response format:', response);
          setTimesheetData([]);
          setTotalCount(0);
        }
      } else {
        setTimesheetData([]);
        setTotalCount(0);
      }
    } catch (error) {
      console.error('Error fetching timesheet data:', error);
      setTimesheetData([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  // Debounce search text: sau 500ms không gõ thì mới cập nhật
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchText(filters.searchName);
    }, 500);

    return () => clearTimeout(timer);
  }, [filters.searchName]);

  // Fetch data on mount và khi rowsPerPage/page/tenant/debouncedSearchText thay đổi
  // Month không tự động fetch, chỉ fetch khi apply filter
  useEffect(() => {
    fetchTimesheetData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowsPerPage, page, tenantId, debouncedSearchText]);

  // Handlers cho bộ lọc
  const handleApplyFilters = async () => {
    setPage(0);
    setFiltersApplied(true);
    // Build params với filtersApplied = true
    const params = {
      perpage: rowsPerPage,
      page: 1, // Reset về page 1
    };
    if (filters.locationId) {
      const selectedLocation = locations.find(loc => loc.id === filters.locationId);
      if (selectedLocation) params.location_name = selectedLocation.name;
    }
    // Thêm month filter nếu có - chỉ gửi số tháng (1-12)
    if (filters.month) {
      const monthNumber = parseInt(filters.month.split('-')[1], 10);
      params.month = monthNumber;
    }
    // Date range filter đã bị comment - chỉ dùng month filter
    // const range = filters.dateRange[0];
    // if (range?.startDate) params.from = moment(range.startDate).format('YYYY-MM-DD');
    // if (range?.endDate) params.to = moment(range.endDate).format('YYYY-MM-DD');
    if (debouncedSearchText) params.employee_name = debouncedSearchText;

    // Gọi API trực tiếp với params đã build
    try {
      setLoading(true);
      const response = await AttendanceServices.getTimeSheet(params);
      // API trả về object với structure: { success: true, data: [...], pagination: { page, perpage, total, totalPages } }
      if (response) {
        if (Array.isArray(response)) {
          setTimesheetData(response);
          setTotalCount(response.length);
        } else if (response.data && Array.isArray(response.data)) {
          setTimesheetData(response.data);
          setTotalCount(response.pagination?.total || 0);
        } else {
          console.error('Invalid API response format:', response);
          setTimesheetData([]);
          setTotalCount(0);
        }
      } else {
        setTimesheetData([]);
        setTotalCount(0);
      }
    } catch (error) {
      console.error('Error fetching timesheet data:', error);
      setTimesheetData([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchNameChange = e => {
    const value = e.target.value;
    setPage(0);
    setFilters(prev => ({ ...prev, searchName: value }));
    // Debounce sẽ tự động trigger API call khi debouncedSearchText thay đổi
  };

  const handlePageChange = (event, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = event => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleClearFilters = async () => {
    setPage(0);
    const currentMonth = moment().format('YYYY-MM'); // Reset về tháng hiện tại
    setFilters({
      locationId: '',
      month: currentMonth,
      // dateRange: [
      //   {
      //     startDate: null,
      //     endDate: null,
      //     key: 'selection',
      //   },
      // ],
      searchName: '',
    });
    setDebouncedSearchText('');
    setFiltersApplied(false);
    // setShowDateRangePicker(false);

    // Build params (có month vì nó luôn được gửi, các filter khác đã clear)
    const params = {
      perpage: rowsPerPage,
      page: 1, // Reset về page 1
    };
    // Month luôn được gửi - chỉ gửi số tháng (1-12)
    const monthNumber = parseInt(currentMonth.split('-')[1], 10);
    params.month = monthNumber;

    // Gọi API trực tiếp với params đã clear
    try {
      setLoading(true);
      const response = await AttendanceServices.getTimeSheet(params);
      // API trả về object với structure: { success: true, data: [...], pagination: { page, perpage, total, totalPages } }
      if (response) {
        if (Array.isArray(response)) {
          setTimesheetData(response);
          setTotalCount(response.length);
        } else if (response.data && Array.isArray(response.data)) {
          setTimesheetData(response.data);
          setTotalCount(response.pagination?.total || 0);
        } else {
          console.error('Invalid API response format:', response);
          setTimesheetData([]);
          setTotalCount(0);
        }
      } else {
        setTimesheetData([]);
        setTotalCount(0);
      }
    } catch (error) {
      console.error('Error fetching timesheet data:', error);
      setTimesheetData([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  // Handle cell click to open edit modal
  const handleCellClick = (rowIndex, cellIndex, scheduleItem) => {
    // Kiểm tra quyền edit trước khi cho phép click
    if (!canEdit && !canDelete) {
      notification({
        message: 'You do not have permission to edit or delete timesheet.',
        severity: 'error',
      });
      return;
    }

    if (scheduleItem && scheduleItem.hasData && scheduleItem.value) {
      // Get the row data to access timesheet_id
      const rowData = rows[rowIndex];

      setSelectedCell({
        rowIndex,
        cellIndex,
        scheduleItem,
        rowData,
      });

      // Tính date từ cellIndex và month filter - đây là ngày của cell đã chọn
      const dayInMonth = cellIndex + 1; // cellIndex là 0-based, day là 1-based
      const monthString = filters.month || moment().format('YYYY-MM');
      const [year, month] = monthString.split('-');
      const selectedDate = moment(
        `${year}-${month}-${String(dayInMonth).padStart(2, '0')}`,
        'YYYY-MM-DD'
      );

      // Parse existing times: sử dụng firstTime và lastTime từ scheduleItem
      // Nếu có nhiều times, lấy cặp đầu/cuối để edit
      // Combine date từ cell đã chọn với time để tạo moment object đầy đủ
      const checkinTime = scheduleItem.firstTime || scheduleItem.allTimes?.[0] || null;
      const checkoutTime =
        scheduleItem.lastTime || scheduleItem.allTimes?.[scheduleItem.allTimes?.length - 1] || null;

      setEditData({
        checkin_at: checkinTime
          ? moment(`${selectedDate.format('YYYY-MM-DD')} ${checkinTime}`, 'YYYY-MM-DD HH:mm:ss')
          : null,
        checkout_at: checkoutTime
          ? moment(`${selectedDate.format('YYYY-MM-DD')} ${checkoutTime}`, 'YYYY-MM-DD HH:mm:ss')
          : null,
      });

      setEditModalOpen(true);
    }
  };

  // Handle edit form submission
  const handleEditSubmit = async () => {
    try {
      if (!selectedCell) return;

      // Kiểm tra quyền edit
      if (!canEdit) {
        notification({
          message: 'You do not have permission to edit timesheet.',
          severity: 'error',
          duration: 2000,
        });
        return;
      }

      // Require both check-in and check-out
      if (!editData.checkin_at || !editData.checkout_at) {
        notification({
          message: 'Please select both check-in and check-out times.',
          severity: 'error',
          duration: 2000,
        });
        return;
      }
      // Block if check-in is later than check-out
      if (editData.checkin_at.isAfter(editData.checkout_at)) {
        notification({
          message: 'Check-in time must not be later than check-out time.',
          severity: 'error',
          duration: 2000,
        });
        return;
      }

      // Get original times for comparison từ scheduleItem
      const scheduleItem = selectedCell.scheduleItem;
      const originalCheckin = scheduleItem.firstTime || scheduleItem.allTimes?.[0] || '';
      const originalCheckout =
        scheduleItem.lastTime || scheduleItem.allTimes?.[scheduleItem.allTimes?.length - 1] || '';

      // Tính date từ cellIndex và month filter - đây là ngày của cell đã chọn
      const { cellIndex } = selectedCell;
      const dayInMonth = cellIndex + 1; // cellIndex là 0-based, day là 1-based
      const monthString = filters.month || moment().format('YYYY-MM');
      const [year, month] = monthString.split('-');
      const selectedDate = moment(
        `${year}-${month}-${String(dayInMonth).padStart(2, '0')}`,
        'YYYY-MM-DD'
      ).format('YYYY-MM-DD');

      // Combine date từ cell đã chọn với time từ picker
      const checkinDateTime = editData.checkin_at
        ? moment(`${selectedDate} ${editData.checkin_at.format('HH:mm:ss')}`, 'YYYY-MM-DD HH:mm:ss')
        : null;
      const checkoutDateTime = editData.checkout_at
        ? moment(
            `${selectedDate} ${editData.checkout_at.format('HH:mm:ss')}`,
            'YYYY-MM-DD HH:mm:ss'
          )
        : null;

      const submitData = {
        checkin_at: checkinDateTime ? checkinDateTime.format('YYYY-MM-DD HH:mm:ss') : null,
        checkout_at: checkoutDateTime ? checkoutDateTime.format('YYYY-MM-DD HH:mm:ss') : null,
        notes: `Updated by ${userProfile?.name} on ${moment().format('YYYY-MM-DD HH:mm:ss')} - From: ${originalCheckin} to ${originalCheckout} -> To: ${editData.checkin_at ? editData.checkin_at.format('HH:mm:ss') : originalCheckin} to ${editData.checkout_at ? editData.checkout_at.format('HH:mm:ss') : originalCheckout}`,
      };

      // Get timesheet_id from the original API data
      const timesheetId =
        timesheetData[selectedCell.rowIndex]?.timesheet_id ||
        timesheetData[selectedCell.rowIndex]?.id ||
        'default-id';

      // Call API to update the timesheet
      const response = await AttendanceServices.editTimesheet({
        id: timesheetId,
        ...submitData,
      });

      setEditModalOpen(false);
      setSelectedCell(null);
      setEditData({ checkin_at: null, checkout_at: null });

      // Refresh data after update
      fetchTimesheetData();
    } catch (error) {
      console.error('Error updating timesheet:', error);
    }
  };

  // Handle delete timesheet
  const handleDelete = async () => {
    try {
      if (!selectedCell) return;

      // Kiểm tra quyền delete
      if (!canDelete) {
        notification({
          message: 'You do not have permission to delete timesheet.',
          severity: 'error',
          duration: 2000,
        });
        return;
      }
      // Get timesheet_id from the original API data
      const timesheetId =
        timesheetData[selectedCell.rowIndex]?.timesheet_id ||
        timesheetData[selectedCell.rowIndex]?.id ||
        'default-id';

      // Lấy date từ scheduleItem nếu có, nếu không thì tính từ cellIndex
      const scheduleItem = selectedCell.scheduleItem;
      let date;
      if (scheduleItem?.date) {
        // Sử dụng date từ scheduleItem (format: YYYY-MM-DD)
        date = scheduleItem.date;
      } else {
        // Fallback: tính từ cellIndex
        const { cellIndex } = selectedCell;
        const baseMoment = moment();
        date = moment(baseMoment)
          .date((cellIndex ?? 0) + 1)
          .format('YYYY-MM-DD');
      }

      // Call API to delete the timesheet
      const response = await AttendanceServices.deleteTimesheet(timesheetId, date);
      setSelectedCell(null);

      // Refresh data after delete
      fetchTimesheetData();
    } catch (error) {
      console.error('Error deleting timesheet:', error);
    }
  };

  // Handle export timesheet
  const handleExport = async () => {
    try {
      const params = {};
      // Thêm month filter nếu có - chỉ gửi số tháng (1-12)
      if (filters.month) {
        const monthNumber = parseInt(filters.month.split('-')[1], 10);
        params.month = monthNumber;
      }
      console.log('params', params);
      const response = await AttendanceServices.exportTimesheets(params);
      const a = document.createElement('a');
      a.href = response?.data.url;
      a.download = 'timesheet-export.xlsx';
      a.click();
      // remove tag a after user click
      a.remove();
    } catch (error) {
      console.error('Error exporting timesheet:', error);
    }
  };

  // Convert API data to rows
  const rows = useMemo(() => {
    if (!Array.isArray(timesheetData) || timesheetData.length === 0) {
      return [];
    }

    return timesheetData.map((item, index) => createRowFromAPI(item, index));
  }, [timesheetData]);
  const headerRefs = useRef([]);
  const [stickyMetrics, setStickyMetrics] = useState({ lefts: [], widths: [] });
  const stickyColumns = useMemo(
    () =>
      baseColumns.map((column, index) => {
        const offset = baseColumns.slice(0, index).reduce((total, col) => total + col.width, 0);
        return { ...column, left: offset };
      }),
    []
  );

  useLayoutEffect(() => {
    const updateMetrics = () => {
      const widths = baseColumns.map(
        (column, index) => headerRefs.current[index]?.getBoundingClientRect().width ?? column.width
      );
      let runningLeft = 0;
      const lefts = widths.map((width, index) => {
        if (index === 0) {
          runningLeft = width;
          return 0;
        }
        const current = runningLeft;
        runningLeft += width;
        return current;
      });
      setStickyMetrics({ lefts, widths });
    };

    updateMetrics();
    window.addEventListener('resize', updateMetrics);
    return () => window.removeEventListener('resize', updateMetrics);
  }, [rows.length]);

  const getStickyCellSx = (left, width, isHeader = false) => ({
    minWidth: width,
    width,
    maxWidth: width,
    backgroundColor: 'background.paper',
  });

  if (headerRefs.current.length !== baseColumns.length) {
    headerRefs.current = Array(baseColumns.length).fill(null);
  }

  return (
    <Box sx={{ minHeight: '100vh', p: 3 }}>
      <Paper elevation={1} sx={{ p: 3, borderRadius: 2 }}>
        {/* Filter Bar */}
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'flex-end' }}>
          <Stack direction="column" spacing={0.5}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
              Location
            </Typography>
            <TextField
              select
              SelectProps={{ native: true }}
              value={filters.locationId}
              onChange={e => setFilters(prev => ({ ...prev, locationId: e.target.value }))}
              sx={{ minWidth: 200 }}
              size="small"
            >
              <option value="">All</option>
              {locations.map(loc => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </TextField>
          </Stack>

          <Stack direction="column" spacing={0.5}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
              Month
            </Typography>
            <TextField
              select
              SelectProps={{ native: true }}
              value={
                filters.month ? parseInt(filters.month.split('-')[1], 10) : moment().month() + 1
              }
              onChange={e => {
                const selectedMonth = parseInt(e.target.value, 10);
                const currentYear = filters.month
                  ? filters.month.split('-')[0]
                  : moment().format('YYYY');
                const monthString = `${currentYear}-${String(selectedMonth).padStart(2, '0')}`;
                setFilters(prev => ({ ...prev, month: monthString }));
              }}
              sx={{ minWidth: 200 }}
              size="small"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(monthNum => (
                <option key={monthNum} value={monthNum}>
                  {monthNum}
                </option>
              ))}
            </TextField>
          </Stack>

          {/* Date Range filter đã bị comment - chỉ dùng month filter */}
          {/* <Stack direction="column" spacing={0.5}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
              Date Range
            </Typography>
            <TextField
              value={
                filters.dateRange[0]?.startDate && filters.dateRange[0]?.endDate
                  ? `${moment(filters.dateRange[0].startDate).format('DD/MM/YYYY')} - ${moment(filters.dateRange[0].endDate).format('DD/MM/YYYY')}`
                  : ''
              }
              placeholder="Select date range"
              onClick={() => setShowDateRangePicker(true)}
              InputProps={{ readOnly: true }}
              size="small"
              inputRef={dateRangeAnchorRef}
              sx={{ minWidth: 240 }}
            />
          </Stack>

          <Popover
            open={showDateRangePicker}
            anchorEl={dateRangeAnchorRef.current}
            onClose={() => setShowDateRangePicker(false)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
          >
            <Box sx={{ p: 2 }}>
              <DateRange
                onChange={item => setFilters(prev => ({ ...prev, dateRange: [item.selection] }))}
                moveRangeOnFirstSelection={false}
                months={2}
                ranges={
                  filters.dateRange[0]?.startDate && filters.dateRange[0]?.endDate
                    ? filters.dateRange
                    : [{ startDate: new Date(), endDate: new Date(), key: 'selection' }]
                }
                direction="horizontal"
                rangeColors={['#F36F40']}
              />
            </Box>
          </Popover> */}

          <Stack direction="column" spacing={0.5}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
              Search name
            </Typography>
            <TextField
              placeholder="Type to search..."
              value={filters.searchName}
              onChange={handleSearchNameChange}
              size="small"
              sx={{ minWidth: 220 }}
            />
          </Stack>

          <Button
            variant="contained"
            onClick={handleApplyFilters}
            sx={{ backgroundColor: '#F36F40', '&:hover': { backgroundColor: '#E55A2B' } }}
          >
            Apply Filter
          </Button>

          <Button
            variant="outlined"
            onClick={handleClearFilters}
            sx={{
              borderColor: '#6B7280',
              color: '#6B7280',
              '&:hover': {
                borderColor: '#4B5563',
                color: '#4B5563',
                backgroundColor: 'rgba(107, 114, 128, 0.04)',
              },
            }}
          >
            Clear
          </Button>

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            justifyContent="flex-end"
            sx={{ ml: 'auto' }}
          >
            <Button
              variant="outlined"
              onClick={handleExport}
              disabled={loading}
              sx={{
                textTransform: 'none',
                borderColor: '#F36F40',
                color: '#F36F40',
                '&:hover': {
                  borderColor: '#E55A2B',
                  color: '#E55A2B',
                  backgroundColor: 'rgba(243, 111, 64, 0.04)',
                },
              }}
            >
              Export file
            </Button>
          </Stack>
        </Stack>

        <TableContainer sx={{ mt: 3, maxHeight: '65vh', overflowX: 'auto' }}>
          <Table
            size="small"
            sx={{
              tableLayout: 'fixed',
              minWidth:
                baseColumns.reduce((total, col) => total + col.width, 0) + dayHeaders.length * 120,
              '& .MuiTableCell-root': {
                whiteSpace: 'nowrap',
              },
              '& .MuiTableCell-head': {
                backgroundColor: 'background.paper',
              },
            }}
          >
            <TableHead>
              <TableRow>
                {stickyColumns.map((column, index) => {
                  const left = stickyMetrics.lefts[index] ?? column.left;
                  const width = stickyMetrics.widths[index] ?? column.width;
                  return (
                    <TableCell
                      key={column.key}
                      align={column.align}
                      ref={node => {
                        headerRefs.current[index] = node;
                      }}
                      sx={getStickyCellSx(left, width, true)}
                    >
                      {column.label}
                    </TableCell>
                  );
                })}
                {dayHeaders.map(day => (
                  <TableCell
                    key={`day-${day}`}
                    align="center"
                    sx={{
                      minWidth: 120,
                      width: 120,
                      backgroundColor: 'background.paper',
                    }}
                  >
                    {day}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={baseColumns.length + dayHeaders.length}
                    align="center"
                    sx={{ py: 4 }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Loading timesheet data...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={baseColumns.length + dayHeaders.length}
                    align="center"
                    sx={{ py: 4 }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      No timesheet data available
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                rows.map(row => (
                  <TableRow key={row.no} hover>
                    {stickyColumns.map((column, index) => {
                      const left = stickyMetrics.lefts[index] ?? column.left;
                      const width = stickyMetrics.widths[index] ?? column.width;
                      return (
                        <TableCell
                          key={column.key}
                          align={column.align}
                          sx={getStickyCellSx(left, width)}
                        >
                          {column.render(row)}
                        </TableCell>
                      );
                    })}
                    {row.schedule.map((scheduleItem, index) => (
                      <TableCell
                        key={`schedule-${row.no}-${index}`}
                        align="center"
                        onClick={() => handleCellClick(row.no - 1, index, scheduleItem)}
                        sx={{
                          minWidth: 120,
                          width: 120,
                          backgroundColor: scheduleItem === null ? '#f5f5f5' : 'inherit',
                          color: scheduleItem === null ? '#999' : 'inherit',
                          cursor:
                            scheduleItem && scheduleItem.hasData && canEdit ? 'pointer' : 'default',
                          '&:hover': {
                            backgroundColor:
                              scheduleItem && scheduleItem.hasData && canEdit
                                ? '#e3f2fd'
                                : 'inherit',
                          },
                        }}
                      >
                        {scheduleItem === null ? (
                          <Typography variant="body2" sx={{ color: '#999' }}>
                            -
                          </Typography>
                        ) : typeof scheduleItem === 'object' && scheduleItem.timesCount > 2 ? (
                          <Box>
                            <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                              {`${scheduleItem.firstTime}\n${scheduleItem.lastTime}`}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color: 'text.secondary',
                                fontSize: '0.7rem',
                                fontStyle: 'italic',
                              }}
                            >
                              ({scheduleItem.timesCount} times)
                            </Typography>
                          </Box>
                        ) : (
                          <Typography
                            variant="body2"
                            sx={{
                              whiteSpace: 'pre-line',
                              color: scheduleItem === null ? '#999' : 'inherit',
                            }}
                          >
                            {typeof scheduleItem === 'object' ? scheduleItem.value : scheduleItem}
                          </Typography>
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={totalCount}
          page={page}
          onPageChange={handlePageChange}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleRowsPerPageChange}
          rowsPerPageOptions={[5, 10, 25, 50]}
          labelRowsPerPage="Rows per page:"
          labelDisplayedRows={({ from, to, count }) =>
            `${from}-${to} of ${count !== -1 ? count : `more than ${to}`}`
          }
        />
      </Paper>

      {/* Edit Modal */}
      <Dialog open={editModalOpen} onClose={() => setEditModalOpen(false)} maxWidth="sm">
        <DialogTitle>Edit Check-in/Check-out Times</DialogTitle>
        <DialogContent>
          <LocalizationProvider dateAdapter={AdapterMoment}>
            <Stack spacing={3} sx={{ mt: 2 }}>
              <TimePicker
                label="Check-in Time"
                value={editData.checkin_at}
                onChange={newValue => setEditData(prev => ({ ...prev, checkin_at: newValue }))}
                renderInput={params => <TextField {...params} fullWidth />}
                format="HH:mm:ss"
                views={['hours', 'minutes', 'seconds']}
                ampm={false}
              />

              <TimePicker
                label="Check-out Time"
                value={editData.checkout_at}
                onChange={newValue => setEditData(prev => ({ ...prev, checkout_at: newValue }))}
                renderInput={params => <TextField {...params} fullWidth />}
                format="HH:mm:ss"
                views={['hours', 'minutes', 'seconds']}
                ampm={false}
              />
            </Stack>
          </LocalizationProvider>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditModalOpen(false)}>Cancel</Button>
          {canDelete && (
            <Button
              onClick={event => {
                setPopoverAnchor(event.currentTarget);
                setPopoverOpen(true);
              }}
              variant="outlined"
              color="error"
            >
              Delete
            </Button>
          )}
          <Button
            onClick={handleEditSubmit}
            disabled={!canEdit}
            variant="contained"
            sx={{
              backgroundColor: canEdit ? '#F36F40' : '#ccc',
              '&:hover': {
                backgroundColor: canEdit ? '#E55A2B' : '#ccc',
              },
            }}
          >
            Submit
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Popover */}
      <Popover
        open={popoverOpen}
        anchorEl={popoverAnchor}
        onClose={() => setPopoverOpen(false)}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'center',
        }}
      >
        <Box sx={{ p: 2, minWidth: 200 }}>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Are you sure you want to delete this timesheet entry?
          </Typography>
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button size="small" onClick={() => setPopoverOpen(false)}>
              Cancel
            </Button>
            <Button
              size="small"
              variant="contained"
              sx={{
                backgroundColor: '#F36F40',
                '&:hover': {
                  backgroundColor: '#E55A2B',
                },
              }}
              onClick={() => {
                setPopoverOpen(false);
                setEditModalOpen(false);
                handleDelete();
              }}
            >
              Yes, Delete
            </Button>
          </Stack>
        </Box>
      </Popover>
    </Box>
  );
};

export default Timesheet;
