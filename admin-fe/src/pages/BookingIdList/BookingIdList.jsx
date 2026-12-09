import {
  Paper,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Typography,
} from '@mui/material';
import { DateRange } from 'react-date-range';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import './BookingIdList.css';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import RosterServices from '../../services/Rosters.services';
import formatCurrency from '../../utils/formatCurrency';
import moment from 'moment';
import BadgeStatusRequest from '../../components/Badge/BadgeStatusRequest';
import tenantServices from '../../services/Tenant.services';
import useTitle from '../../hooks/useTitle';
import ModalServiceBookingDetail from '../../components/Modal/ModalServiceBookingDetail/ModalServiceBookingDetail';
import { TherapistServices } from '../../services';
import { keyBy, groupBy } from 'lodash';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from '../../context/LocationContext';
import { getDisabledDatesOnly } from '../../helpers';
import { setListTherapist } from '../../store/reducers/roster.reducer';
import {
  getBookingId,
  getServiceBookingId,
  setReset,
} from '../../store/reducers/serviceBooking.reducer';
import { commonSettings } from '../../utils/settings';
import { useTenant } from '../../context/TenantContext';
import DragAndDrop from '../../components/DragAndDrop/DragAndDrop';
import { Radio, RadioGroup, FormControlLabel } from '@mui/material';

// Để sử dụng bảng này, hãy cài đặt:
// npm install material-react-table @mui/material @mui/icons-material @emotion/react @emotion/styled
import { MaterialReactTable } from 'material-react-table';
import { setLocationBooking } from '../../store/reducers/booking.reducer';
import { useNotification } from '../../context/NotificationContext';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';

const arrBookingStatus = [
  {
    value: 'Pending',
    label: 'Pending',
  },
  {
    value: 'Approved',
    label: 'Approved',
  },
  {
    value: 'Rejected',
    label: 'Rejected',
  },
  {
    value: 'InService',
    label: 'InService',
  },
  {
    value: 'Completed',
    label: 'Completed',
  },
  {
    value: 'Expired',
    label: 'Expired',
  },
  {
    value: 'AnyTherapist',
    label: 'AnyTherapist',
  },
  {
    value: 'Done',
    label: 'Done',
  },
  {
    value: 'WaitingPayment',
    label: 'WaitingPayment',
  },
  {
    value: 'Undentified',
    label: 'Unscheduled',
  },
  {
    value: 'PartialPaid',
    label: 'Partially Paid',
  },
];

const BookingIdList = () => {
  useTitle('Booking History');
  const dispatch = useDispatch();
  const { reset } = useSelector(state => state.ServiceBookingReducer);
  const [confirmDrawer, setConfirmDrawer] = useState(false);
  const [bookingData, setbookingData] = useState(null);
  const notificationRef = useRef(null);
  const { notification } = useNotification();
  const [listStaff, setListStaff] = useState([]);
  const { tenantId } = useTenant(); // Assuming you have a way to get tenantId
  const [dataBookingId, setDataBookingId] = useState([]);
  const { locations, locationId, location, handleChangeLocation } = useLocation();
  // State quản lý danh sách thợ và thợ được chọn
  const [listTherapists, setListTherapists] = useState([]);
  const [selectedTherapist, setSelectedTherapist] = useState('default');

  // State cho filter
  const [dateFilterType, setDateFilterType] = useState('scheduleDate');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dateRange, setDateRange] = useState([
    {
      startDate: null,
      endDate: null,
      key: 'selection',
    },
  ]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef(null);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearchText, setDebouncedSearchText] = useState('');
  const [salesStaff, setSalesStaff] = useState('default');
  const [bookingStatus, setBookingStatus] = useState('default');

  // State phân trang
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  const [totalRows, setTotalRows] = useState(0); // Thêm state lưu tổng số records
  const [loading, setLoading] = useState(false);
  const hasFetchedInitial = useRef(false);
  const handleGetAllTherapist = async (location_id = '') => {
    const res = await TherapistServices.getListTherapist2(location_id);

    const dataTherapistObject = keyBy(res, 'id');
    const dayOff = getDisabledDatesOnly(dataTherapistObject);
    commonSettings.setStorage('dayOff', dayOff);
    dispatch(setListTherapist(dataTherapistObject));
  };

  // Bỏ filter theo status từ FE, sẽ gửi status_request lên backend
  const [filteredDataBookingId, setFilteredDataBookingId] = useState([]);
  useEffect(() => {
    // Luôn set toàn bộ data từ backend, không filter ở FE nữa
    setFilteredDataBookingId(dataBookingId);
  }, [dataBookingId]);

  useEffect(() => {
    if (locationId) {
      handleGetAllTherapist(locationId);
    }
  }, [tenantId, locationId]);

  // Thêm useEffect để lấy danh sách thợ
  useEffect(() => {
    if (locationId) {
      const fetchTherapists = async () => {
        try {
          const response = await TherapistServices.getListTherapist2(locationId);
          setListTherapists(response || []);
        } catch (error) {
          console.error('Error fetching therapists:', error);
          setListTherapists([]);
        }
      };
      fetchTherapists();
    }
  }, [tenantId, locationId]);

  useEffect(() => {
    const fetchListStaff = async () => {
      const response = await tenantServices.getListStaffByRole();
      // Lọc theo tenants trùng với tenantId hiện tại
      const staffInCurrentTenant = response.data.filter(staff =>
        staff.tenants.some(t => String(t.id) === String(tenantId))
      );
      setListStaff(staffInCurrentTenant);
      // if (roles.includes('admin')) {
      //   setListStaff(staffInCurrentTenant);
      // } else {
      //   const filterListStaff = staffInCurrentTenant.filter(item => item.id === user_id);
      //   setListStaff(filterListStaff);
      // }
    };
    fetchListStaff();
  }, [tenantId]);

  useEffect(() => {
    document.querySelector('.MuiDateRangeCalendar-root');
    if (locationId) {
      const today = moment();
      const next90Days = moment().add(90, 'days');
      setStartDate(today.format('YYYY-MM-DD'));
      setEndDate(next90Days.format('YYYY-MM-DD'));
      setDateRange([
        {
          startDate: today.toDate(),
          endDate: next90Days.toDate(),
          key: 'selection',
        },
      ]);
    }
  }, [locationId, tenantId]);

  const handleGetDetailBooking = async service_bookings => {
    const response = await RosterServices.getDetailBooking(service_bookings?.booking_id);
    setbookingData({ ...response } || null);
  };

  // Helper function để căn giữa giá trị "-"
  const centerDash = value => {
    return <div className="text-center w-full">{value || ''} </div>;
  };

  const handlePaginationChange = useCallback(
    updater => {
      const newState =
        typeof updater === 'function'
          ? updater({ pageIndex: pagination.pageIndex, pageSize: pagination.pageSize })
          : updater;

      // Chỉ cập nhật nếu có thay đổi thực sự
      if (
        newState.pageIndex !== pagination.pageIndex ||
        newState.pageSize !== pagination.pageSize
      ) {
        setPagination(newState);
      }
      // Gọi API với tham số mới
      fetchData({
        location: locationId,
        dateFilterType,
        startDate,
        endDate,
        searchText: debouncedSearchText,
        salesStaff,
        therapistId: selectedTherapist,
        bookingStatus,
        page: newState.pageIndex + 1,
        perPage: newState.pageSize,
      });
    },
    [
      pagination.pageIndex,
      pagination.pageSize,
      locationId,
      dateFilterType,
      startDate,
      endDate,
      debouncedSearchText,
      salesStaff,
      selectedTherapist,
      bookingStatus,
    ]
  );

  // Group service_booking thành tree data cho MRT
  const treeData = React.useMemo(() => {
    const bookingsMap = groupBy(filteredDataBookingId, sb => sb.booking_id);
    const result = Object.values(bookingsMap).map(serviceBookingsArr => {
      const booking = serviceBookingsArr[0].booking;

      // Nếu chỉ có 1 service_booking, gom chung lên row cha
      if (serviceBookingsArr.length === 1) {
        return {
          ...booking,
          ...serviceBookingsArr[0], // Merge service_booking data vào booking
          id: serviceBookingsArr[0].booking_id,
          service_booking_id: serviceBookingsArr[0].id, // giữ riêng service_booking_id cho case merge
          isMerged: true, // Flag để biết đây là row đã merge
          subRows: [], // Không có sub rows
        };
      }

      // Nếu có nhiều service_booking, tạo tree structure bình thường
      return {
        ...booking,
        id: serviceBookingsArr[0].booking_id,
        isMerged: false,
        subRows: serviceBookingsArr.map(sb => ({
          ...sb,
          id: sb.id,
          parentBooking: serviceBookingsArr[0].booking,
        })),
      };
    });
    return result;
  }, [filteredDataBookingId]);

  // Kiểm tra role SALE
  const isSale = false

  // Định nghĩa columns cho SALE (ưu tiên hiển thị trước)
  const salePriorityColumns = [
    {
      accessorKey: 'first_name',
      header: 'Customer Name',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        if (row.depth === 0) {
          const b = row.original.booking || row.original;
          const value = `${b.first_name || ''} ${b.last_name || ''}`.trim();
          return centerDash(value);
        }
      },
    },
    {
      accessorKey: 'from_time',
      header: 'Schedule Date',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        const value = row.original.from_time
          ? moment(row.original.from_time).format('DD/MM/YYYY')
          : '';
        return centerDash(value);
      },
    },
    {
      accessorKey: 'from_time_time',
      header: 'Schedule Time',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        const value = row.original.from_time
          ? moment(row.original.from_time).format('hh:mm A')
          : '';
        return centerDash(value);
      },
    },
    {
      accessorKey: 'therapist',
      header: 'Therapist',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        const t = row.original.therapist;
        const value = t ? `${t.first_name || ''} ${t.last_name || ''}`.trim() : '';
        return centerDash(value);
      },
    },
    {
      accessorKey: 'balance',
      header: 'Remaining',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        if (row.depth === 0) {
          const value = row.original.balance ? formatCurrency(Number(row.original.balance)) : 0;
          return value;
        }
      },
    },
  ];

  // Định nghĩa columns MRT
  const defaultColumns = [
    {
      accessorKey: 'booking_code',
      header: 'Booking code',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        // Chỉ hiển thị booking code cho row cha (booking), không hiển thị cho sub row (service_booking)
        if (row.depth === 0) {
          const value = row.original.booking_code || row.original.booking?.booking_code || '';
          return centerDash(value);
        }
        // return centerDash('');
      },
    },
    {
      accessorKey: 'first_name',
      header: 'Customer Name',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        if (row.depth === 0) {
          const b = row.original.booking || row.original;
          const value = `${b.first_name || ''} ${b.last_name || ''}`.trim();
          return centerDash(value);
        }
      },
    },
    {
      accessorKey: 'phoneData',
      header: 'Phone',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        // Hiển thị phone cho row cha (booking) hoặc row cha đã merge
        if (row.depth === 0) {
          const value = row.original.booking?.phone || row.original.phone || '';
          return centerDash(value);
        }
        return centerDash('');
      },
    },
    {
      accessorKey: 'locationData',
      header: 'Location',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        if (row.depth === 0) {
          const value = row.original.location?.name || row.original.booking?.location?.name || '';
          return centerDash(value);
        }
      },
    },
    {
      accessorKey: 'status_request',
      header: 'Booking status',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        // Hiển thị status_request cho row con (service_booking) hoặc row cha đã merge
        if (row.depth > 0 || row.original.isMerged) {
          return <BadgeStatusRequest status={row.original.status_request} />;
        }
        return centerDash('');
      },
    },
    {
      accessorKey: 'total_bill',
      header: 'Total Bill',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        if (row.original.booking && row.depth === 0) {
          const value =
            row.original.booking?.total_bill !== null &&
              row.original.booking?.total_bill !== undefined
              ? formatCurrency(row.original.booking.total_bill)
              : '';
          return centerDash(value);
        }
        if (row.original.subRows?.length > 0) {
          return centerDash(formatCurrency(Number(row.original.subRows[0].booking.total_bill)));
        }
      },
    },
    {
      accessorKey: 'service_booking_code',
      header: 'Treatment ID',
      enableSorting: false,
      enableColumnPinning: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        // Nếu là row cha và có merge data, hiển thị service_booking_code
        if (row.depth === 0 && row.original.isMerged) {
          return (
            <Button
              sx={{ textTransform: 'none' }}
              variant="text"
              onClick={() => {
                // Với row cha đã merge, phải dùng service_booking_id thay vì booking_id
                dispatch(getServiceBookingId(row.original.service_booking_id));
                dispatch(getBookingId(row.original.booking_id));
                handleGetDetailBooking({
                  booking_id: row.original.booking_id,
                });
                setConfirmDrawer(true);
              }}
              type="button"
            >
              {row.original.service_booking_code}
            </Button>
          );
        }
        // Nếu là sub row, hiển thị bình thường
        if (row.depth > 0) {
          return (
            <Button
              sx={{ textTransform: 'none' }}
              variant="text"
              onClick={() => {
                dispatch(getServiceBookingId(row.original.id));
                dispatch(getBookingId(row.original.booking_id));
                handleGetDetailBooking({
                  booking_id: row.original.booking_id,
                });
                setConfirmDrawer(true);
              }}
              type="button"
            >
              {row.original.service_booking_code}
            </Button>
          );
        }
        return centerDash('');
      },
    },
    {
      accessorKey: 'therapist',
      header: 'Therapist',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        const t = row.original.therapist;
        const value = t ? `${t.first_name || ''} ${t.last_name || ''}`.trim() : '';
        return centerDash(value);
      },
    },
    {
      accessorKey: 'creator',
      header: 'Create By',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      size: 150,
      Cell: ({ row }) => {
        // Hiển thị creator cho row con (service_booking) hoặc row cha đã merge
        if (row.depth > 0 || row.original.isMerged) {
          const creatorName = row.original.creator?.name || '';
          const currentCreatorId = row.original.creator?.id;
          // Nếu không phải ADMIN, chỉ hiển thị text
          // if (!hasRole([ROLES.ADMIN])) {
          //   return centerDash(creatorName);
          // }

          // Nếu là ADMIN, hiển thị dropdown
          return (
            <div className="w-full flex justify-center">
              <FormControl size="small" sx={{ minWidth: 120, width: '100%' }}>
                <Select
                  value={currentCreatorId || ''}
                  onChange={async e => {
                    const res = await RosterServices.confirmBooking(row.original.booking_id, {
                      created_by_employee_id: e.target.value,
                    });
                    if (res.message === 'booking update success') {
                      notification({
                        message: 'Change sale staff successfully',
                        severity: 'success',
                      });
                      dispatch(setReset(true));
                    } else {
                      notification({
                        message: 'Booking updated failed',
                        severity: 'error',
                      });
                    }
                  }}
                  displayEmpty
                  renderValue={() => creatorName || 'Select staff'}
                  sx={{
                    '& .MuiSelect-select': {
                      color: '#000000',
                    },
                    '& .MuiOutlinedInput-notchedOutline': {
                      border: 'none',
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                      border: 'none',
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                      border: 'none',
                    },
                  }}
                >
                  {listStaff
                    .filter(staff => staff.id !== currentCreatorId)
                    .map(staff => (
                      <MenuItem key={staff.id} value={staff.id}>
                        {staff.first_name} {staff.last_name || ''}
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>
            </div>
          );
        }
        return centerDash('');
      },
    },
    {
      accessorKey: 'created_at',
      header: 'Cre.date',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        if (row.depth === 0) {
          const value = row.original.created_at
            ? moment(row.original.created_at).format('DD MMM YYYY')
            : '';
          return centerDash(value);
        }
      },
    },
    {
      accessorKey: 'from_time',
      header: 'Scheduled Date',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        // Hiển thị scheduled date cho row con (service_booking) hoặc row cha đã merge
        if (row.depth > 0 || row.original.isMerged) {
          const value = row.original.from_time
            ? moment(row.original.from_time).format('DD/MM/YYYY')
            : '';
          return centerDash(value);
        }
        return centerDash('');
      },
    },
    {
      accessorKey: 'from_time_time',
      header: 'Scheduled Time',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        // Hiển thị scheduled time cho row con (service_booking) hoặc row cha đã merge
        if (row.depth > 0 || row.original.isMerged) {
          const value = row.original.from_time
            ? moment(row.original.from_time).format('hh:mm A')
            : '';
          return centerDash(value);
        }
        return centerDash('');
      },
    },
    {
      accessorKey: 'service_id',
      header: 'Service',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        const serviceBookings = dataBookingId;

        const dataService = {};
        serviceBookings.forEach(item => {
          if (item.service) {
            dataService[item.service_id] = item.service;
          }
        });

        // Hiển thị service cho row con (service_booking) hoặc row cha đã merge
        if (row.depth > 0 || row.original.isMerged) {
          const value = dataService[row.original.service_id]?.name || '';
          return centerDash(value);
        }
        return centerDash('');
      },
    },

    {
      accessorKey: 'booking_note',
      header: 'Note',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        const value = row.original.booking?.booking_note || '';
        return centerDash(value);
      },
    },
    {
      accessorKey: 'subtotal_after_discount',
      header: 'Total',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        // Hiển thị total cho row con (service_booking) hoặc row cha đã merge
        if (row.depth > 0 || row.original.isMerged) {
          const value = row.original.subtotal_after_discount
            ? formatCurrency(Number(row.original.subtotal_after_discount))
            : '';
          return centerDash(value);
        }
        return centerDash('');
      },
    },
    {
      accessorKey: 'deposit_amount',
      header: 'Deposit',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        if (row.depth > 0 || row.original.isMerged) {
          const value = row.original.deposit_amount
            ? formatCurrency(Number(row.original.deposit_amount))
            : '';
          return centerDash(value);
        }
        if (row.depth === 0) {
          const value = row.original.deposit_amount
            ? formatCurrency(Number(row.original.deposit_amount))
            : '';
          return centerDash(value);
        }
      },
    },

    {
      accessorKey: 'payment_method',
      header: 'Deposit Method',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        const value = row.original.booking?.payment_method || '';
        return centerDash(value);
      },
    },
    {
      accessorKey: 'discount_amount',
      header: 'Discount Amount',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        // Hiển thị discount cho row con (service_booking) hoặc row cha đã merge
        if (row.depth > 0 || row.original.isMerged) {
          const value = row.original.discount_amount
            ? formatCurrency(row.original.discount_amount)
            : '';
          return centerDash(value);
        }
        return centerDash('');
      },
    },
    {
      accessorKey: 'balance',
      header: 'Remaining',
      enableSorting: false,
      enableColumnOrdering: false,
      enableColumnActions: false,
      Cell: ({ row }) => {
        if (row.depth === 0) {
          const value = row.original.balance ? formatCurrency(Number(row.original.balance)) : 0;
          return value;
        }
      },
    },
  ];

  // Chọn columns theo role
  const columns = isSale
    ? [
      ...salePriorityColumns,
      ...defaultColumns.filter(
        col => !salePriorityColumns.find(saleCol => saleCol.accessorKey === col.accessorKey)
      ),
    ]
    : defaultColumns;

  // Drag & Drop header state
  const [headerOrder, setHeaderOrder] = useState(columns.map(col => col.accessorKey));
  const [draggedHeader, setDraggedHeader] = useState(null);
  const [dragOverHeader, setDragOverHeader] = useState(null);

  const handleDragStart = (e, header) => {
    setDraggedHeader(header);
    e.target.style.opacity = '0.5';
    e.target.style.backgroundColor = '#F36F40';
    e.target.style.color = 'white';
  };

  const handleDragOver = (e, header) => {
    e.preventDefault();
    if (header !== draggedHeader) setDragOverHeader(header);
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
    if (!draggedHeader || draggedHeader === targetHeader) return;
    const newHeaderOrder = [...headerOrder];
    const draggedIndex = newHeaderOrder.indexOf(draggedHeader);
    const targetIndex = newHeaderOrder.indexOf(targetHeader);
    newHeaderOrder.splice(draggedIndex, 1);
    newHeaderOrder.splice(targetIndex, 0, draggedHeader);
    setHeaderOrder(newHeaderOrder);
    setDraggedHeader(null);
    setDragOverHeader(null);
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

  // columnsWithDrag: columns có renderHeader là DragAndDrop
  const columnsWithDrag = columns.map(col => ({
    ...col,
    renderHeader: () => (
      <DragAndDrop
        type="header"
        field={col.accessorKey}
        headerName={col.header}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onDragEnd={handleDragEnd}
        dragOverHeader={dragOverHeader}
      />
    ),
  }));

  // Sắp xếp lại columns theo headerOrder
  const orderedColumns = headerOrder
    .map(field => columnsWithDrag.find(col => col.accessorKey === field))
    .filter(Boolean);

  // State lưu width từng cột - có thể sử dụng trong tương lai
  // const [columnWidths] = useState(() => {
  //   const obj = {};
  //   for (const col of allColumnOptions) {
  //     obj[col.field] = 130; // width mặc định
  //   }
  //   return obj;
  // });

  // Khi user thay đổi width trong menu - có thể sử dụng trong tương lai
  // const handleChangeColumnWidth = () => {
  //   // Function này có thể được sử dụng trong tương lai
  // };

  // Khi user resize cột trên DataGrid - có thể sử dụng trong tương lai
  // const handleColumnResize = () => {
  //   // Function này có thể được sử dụng trong tương lai
  // };

  // Hàm fetchData nhận filter
  const fetchData = async (filters = {}) => {
    setLoading(true);
    try {
      const requestParams = {
        search: filters.searchText || '',
        page: filters.page || 1,
        per_page: filters.perPage || 10,
      };

      // Chỉ thêm date params khi không có search text
      // Khi có search text, bỏ qua filter date để search toàn bộ dữ liệu
      const hasSearchText = filters.searchText && filters.searchText.trim() !== '';
      if (!hasSearchText) {
        // Thêm date params dựa vào dateFilterType
        if (filters.dateFilterType === 'scheduleDate') {
          // Filter theo Schedule Date
          requestParams.start_date = filters.startDate || '';
          requestParams.end_date = filters.endDate || '';
        } else if (filters.dateFilterType === 'createdAt') {
          // Filter theo Created At
          if (filters.startDate && filters.endDate) {
            requestParams.created_at_start = filters.startDate;
            requestParams.created_at_end = filters.endDate;
          }
        }
      }

      // Chỉ thêm location_id nếu có giá trị và khác 'default'
      if (filters.location && filters.location !== 'default') {
        requestParams.location_id = filters.location;
      }
      if (filters.salesStaff && filters.salesStaff !== 'default') {
        if (filters.salesStaff === 'Customer') {
          requestParams.created_by = 'Customer';
        } else if (filters.salesStaff === 'other') {
          requestParams.created_by = 'other';
        } else if (filters.salesStaff === 'receptionist') {
          requestParams.created_by = 'Receptionist';
        } else {
          requestParams.sale_id = filters.salesStaff;
        }
      }
      // Chỉ thêm therapist_id nếu có giá trị và khác 'default'
      if (filters.therapistId && filters.therapistId !== 'default') {
        requestParams.therapist_id = filters.therapistId;
      }
      // Thêm status_request để lọc theo booking status
      if (filters.bookingStatus && filters.bookingStatus !== 'default') {
        requestParams.status_request = filters.bookingStatus;
      }

      // Gọi API khi có search text hoặc có date range
      if (hasSearchText || (filters.startDate && filters.endDate)) {
        console.log('Request params:', requestParams);
        // const response = await RosterServices.getListRosterForBookingList(requestParams);
        const dataBookingId = await RosterServices.getListDataForBookingId(requestParams);
        setDataBookingId(dataBookingId.data.data.data.service_bookings);
        const paginationInfo = dataBookingId.data.data?.data?.pagination;
        if (paginationInfo) {

          setTotalRows(paginationInfo.total);
        }

        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  };

  // Update dataLocation when locations change
  useEffect(() => {
    if (locations.length > 0) {
      dispatch(
        setLocationBooking({
          label: locations[0].name,
          value: locations[0].id,
        })
      );
    }
  }, [locations, dispatch]);

  const handleExportDataBookingId = async (filters = {}) => {
    const requestParams = {
      search: filters.searchText || debouncedSearchText,
      per_page: filters.perPage || 10,
      page: filters.page || 1,
    };

    // Chỉ thêm date params khi không có search text
    // Khi có search text, bỏ qua filter date để search toàn bộ dữ liệu
    const hasSearchText = (filters.searchText && filters.searchText.trim() !== '') || (debouncedSearchText && debouncedSearchText.trim() !== '');
    if (!hasSearchText) {
      // Thêm date params dựa vào dateFilterType
      if (filters.dateFilterType === 'scheduleDate') {
        requestParams.start_date = startDate;
        requestParams.end_date = endDate;
      } else if (filters.dateFilterType === 'createdAt') {
        if (startDate && endDate) {
          requestParams.created_at_start = startDate;
          requestParams.created_at_end = endDate;
        }
      }
    }

    // Chỉ thêm location_id nếu có giá trị và khác 'default'
    if (filters.location && filters.location !== 'default') {
      requestParams.location_id = filters.location;
    }
    // // Chỉ thêm sale_id nếu có giá trị và khác 'default'
    // if (filters.salesStaff && filters.salesStaff !== 'default') {
    //   requestParams.sale_id = filters.salesStaff;
    // }
    if (filters.salesStaff) {
      if (filters.salesStaff === 'Customer') {
        requestParams.created_by = 'Customer';
      } else if (filters.salesStaff === 'other') {
        requestParams.created_by = 'other';
      } else if (filters.salesStaff === 'receptionist') {
        requestParams.created_by = 'Receptionist';
      } else if (filters.salesStaff !== 'default') {
        requestParams.sale_id = filters.salesStaff;
      }
    }
    // Chỉ thêm therapist_id nếu có giá trị và khác 'default'
    if (filters.therapistId && filters.therapistId !== 'default') {
      requestParams.therapist_id = filters.therapistId;
    }
    // Thêm status_request để lọc theo booking status khi export
    if (filters.bookingStatus && filters.bookingStatus !== 'default') {
      requestParams.status_request = filters.bookingStatus;
    }

    if (hasSearchText || (filters.startDate && filters.endDate)) {
      const dataBookingIdLink = await RosterServices.exportBookingIdList(requestParams);
      // tạo xử lí giả lập thẻ a để dowload về data nằm trong dataBookingIdLink.data.url
      const a = document.createElement('a');
      a.href = dataBookingIdLink.data.url;
      a.download = 'booking_id_list.xlsx';
      a.click();
      // remove tag a after user click
      a.remove();
    }
  };

  // Tự fetch 1 lần khi đủ điều kiện ban đầu; các thay đổi filter sau phải bấm Apply
  useEffect(() => {
    // Ưu tiên xử lý reset từ nơi khác bắn về
    if (reset) {
      fetchData({
        location: locationId,
        dateFilterType,
        startDate,
        endDate,
        searchText,
        salesStaff,
        therapistId: selectedTherapist,
        bookingStatus,
        page: pagination.pageIndex + 1,
        perPage: pagination.pageSize,
      });
      dispatch(setReset(false));
      return;
    }

    // Chỉ tự fetch lần đầu khi đã có locationId + startDate + endDate
    if (!hasFetchedInitial.current && locationId && startDate && endDate) {
      fetchData({
        location: locationId,
        dateFilterType,
        startDate,
        endDate,
        searchText,
        salesStaff,
        therapistId: selectedTherapist,
        bookingStatus,
        page: pagination.pageIndex + 1,
        perPage: pagination.pageSize,
      });
      hasFetchedInitial.current = true;
    }
  }, [locationId, startDate, endDate, reset]);

  // Đồng bộ dateRange với startDate và endDate (không tự động chạy API)
  useEffect(() => {
    if (dateRange[0]?.startDate && dateRange[0]?.endDate) {
      setStartDate(moment(dateRange[0].startDate).format('YYYY-MM-DD'));
      setEndDate(moment(dateRange[0].endDate).format('YYYY-MM-DD'));
    } else {
      setStartDate('');
      setEndDate('');
    }
  }, [dateRange]);

  // Debounce searchText để tự động filter
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchText(searchText);
    }, 300);
    return () => {
      clearTimeout(handler);
    };
  }, [searchText]);

  // Auto gọi API khi searchText thay đổi (không chạy khi thay đổi date)
  useEffect(() => {
    const hasSearchText = debouncedSearchText && debouncedSearchText.trim() !== '';
    if (locationId && hasSearchText) {
      fetchData({
        location: locationId,
        dateFilterType,
        startDate,
        endDate,
        searchText: debouncedSearchText,
        salesStaff,
        therapistId: selectedTherapist,
        bookingStatus,
        page: 1,
        perPage: pagination.pageSize,
      });
      setPagination({ ...pagination, pageIndex: 0 });
    }
    // eslint-disable-next-line
  }, [debouncedSearchText]);

  // Xử lý submit search
  const handleSearch = e => {
    e.preventDefault();
  };

  // Đóng date picker khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = event => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target)) {
        setShowDatePicker(false);
      }
    };

    if (showDatePicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDatePicker]);

  return (
    <>
      <Box sx={{ width: '100%' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          {/* Filter UI */}
          <Box
            component="form"
            onSubmit={handleSearch}
            sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center', flexWrap: 'wrap' }}
          >
            {/* Location */}
            <FormControl sx={{ minWidth: 160 }} size="small">
              <InputLabel id="location-label" variant="outlined">
                Location
              </InputLabel>

              <Select
                labelId="location-label"
                value={locationId}
                label="Location"
                onChange={e => handleChangeLocation(e.target.value)}
              >
                {/* <MenuItem value="default">All location</MenuItem> */}
                {locations.map(loc => (
                  <MenuItem key={loc.id} value={loc.id}>
                    {loc.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Date Range */}
            <Box sx={{ position: 'relative' }} ref={datePickerRef}>
              <TextField
                label={dateFilterType === 'scheduleDate' ? 'Schedule Date' : 'Created At'}
                variant="outlined"
                size="small"
                value={
                  dateRange[0]?.startDate && dateRange[0]?.endDate
                    ? `${moment(dateRange[0].startDate).format('DD/MM/YYYY')} - ${moment(dateRange[0].endDate).format('DD/MM/YYYY')}`
                    : 'DD/MM/YYYY - DD/MM/YYYY'
                }
                placeholder="Select date range"
                onClick={() => setShowDatePicker(!showDatePicker)}
                InputProps={{ readOnly: true }}
                sx={{
                  minWidth: 240,
                  cursor: 'pointer',
                  '& .MuiOutlinedInput-root': {
                    color: '#F36F40',
                  },
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#F36F40',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#F36F40',
                  },
                  '& .MuiInputLabel-root': {
                    color: '#F36F40',
                  },
                  '& .MuiInputLabel-root.Mui-focused': {
                    color: '#F36F40',
                  },
                }}
              />
              {showDatePicker && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    zIndex: 1000,
                    backgroundColor: 'white',
                    border: '1px solid #ccc',
                    borderRadius: 1,
                    boxShadow: 3,
                    mt: 1,
                  }}
                >
                  {/* Radio buttons để chọn filter type */}
                  <Box
                    sx={{
                      p: 2,
                      borderBottom: '1px solid #e0e0e0',
                    }}
                  >
                    <RadioGroup
                      row
                      value={dateFilterType}
                      onChange={e => {
                        const newType = e.target.value;
                        setDateFilterType(newType);
                        // Nếu chuyển sang scheduleDate và chưa có date range, set 90 ngày
                        if (
                          newType === 'scheduleDate' &&
                          (!dateRange[0]?.startDate || !dateRange[0]?.endDate)
                        ) {
                          const today = moment();
                          const next90Days = moment().add(90, 'days');
                          setDateRange([
                            {
                              startDate: today.toDate(),
                              endDate: next90Days.toDate(),
                              key: 'selection',
                            },
                          ]);
                        }
                      }}
                    >
                      <FormControlLabel
                        value="scheduleDate"
                        control={<Radio size="small" />}
                        label="Schedule Date"
                      />
                      <FormControlLabel
                        value="createdAt"
                        control={<Radio size="small" />}
                        label="Created At"
                      />
                    </RadioGroup>
                  </Box>
                  <DateRange
                    onChange={item => setDateRange([item.selection])}
                    moveRangeOnFirstSelection={false}
                    months={2}
                    ranges={
                      dateRange[0]?.startDate && dateRange[0]?.endDate
                        ? dateRange
                        : [
                          {
                            startDate: new Date(),
                            endDate: new Date(),
                            key: 'selection',
                          },
                        ]
                    }
                    direction="horizontal"
                    size="small"
                    rangeColors={['#F36F40']}
                  />
                </Box>
              )}
            </Box>

            {/* Sales staff */}
            <FormControl sx={{ minWidth: 160 }} size="small">
              <InputLabel id="sales-staff-label" variant="outlined">
                Create By
              </InputLabel>
              <Select
                labelId="sales-staff-label"
                value={salesStaff}
                label="Create By"
                MenuProps={{
                  PaperProps: {
                    sx: { maxHeight: 360, overflowY: 'auto' },
                  },
                }}
                onChange={e => setSalesStaff(e.target.value)}
                renderValue={value => {
                  if (value === 'default') return 'All staff';
                  if (value === 'Customer') return 'Customer';
                  // Khi chọn TreeItem cha như 'sale' hoặc 'receptionist' thì không render nhãn
                  if (value === 'sale') return '';
                  if (value === 'receptionist') return '';
                  if (value === 'other') return 'Other';
                  const staff = listStaff?.find(s => String(s.id) === String(value));
                  if (staff) {
                    const firstName = staff.first_name || '';
                    const lastName = staff.last_name || '';
                    return `${firstName} ${lastName}`.trim();
                  }
                  return '';
                }}
              >
                <MenuItem value="default">All staff</MenuItem>
                <MenuItem value="Customer">Customer</MenuItem>
                <MenuItem value="other">Other</MenuItem>
                {/* Tree View */}
                <SimpleTreeView
                  onClick={e => {
                    e.stopPropagation();
                  }}
                  onSelectedItemsChange={(e, itemId) => {
                    if (itemId === 'sale' || itemId === 'receptionist') {
                      return; // Chỉ xổ dropdown, không set state
                    }
                    setSalesStaff(itemId);
                  }}
                >
                  <TreeItem itemId="sale" label="Sale">
                    {listStaff
                      .filter(item => item.role === 'sale')
                      .map(item => (
                        <TreeItem
                          key={item.id}
                          itemId={item.id}
                          label={`${item.first_name || ''} ${item.last_name || ''}`.trim()}
                        />
                      ))}
                  </TreeItem>
                  <TreeItem itemId="receptionist" label="Receptionist">
                    {listStaff
                      .filter(item => item.role === 'receptionist')
                      .map(item => (
                        <TreeItem
                          key={item.id}
                          itemId={item.id}
                          label={`${item.first_name || ''} ${item.last_name || ''}`.trim()}
                        />
                      ))}
                  </TreeItem>
                </SimpleTreeView>
              </Select>
            </FormControl>

            {/* Booking status */}
            <FormControl sx={{ minWidth: 160 }} size="small">
              <InputLabel id="booking-status-label" variant="outlined">
                Booking status
              </InputLabel>
              <Select
                labelId="booking-status-label"
                value={bookingStatus}
                label="Booking status"
                onChange={e => setBookingStatus(e.target.value)}
              >
                <MenuItem value="default">All status</MenuItem>
                {arrBookingStatus.map(item => {
                  return (
                    <MenuItem key={item.value} value={item.value}>
                      <BadgeStatusRequest status={item.value} />
                    </MenuItem>
                  );
                })}
              </Select>
            </FormControl>

            {/* Therapist */}
            <FormControl sx={{ minWidth: 160 }} size="small">
              <InputLabel id="booking-status-label" variant="outlined">
                Therapist
              </InputLabel>
              <Select
                labelId="therapist-label"
                value={selectedTherapist}
                label="Therapist"
                onChange={e => setSelectedTherapist(e.target.value)}
              >
                <MenuItem value="default">All therapists</MenuItem>
                {listTherapists?.map(therapist => (
                  <MenuItem key={therapist.id} value={therapist.id}>
                    {therapist.first_name} {therapist.last_name || ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Button Apply & Clear */}
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="contained"
                size="small"
                onClick={() => {
                  // Gọi fetchData với filters hiện tại khi bấm Apply
                  fetchData({
                    location: locationId,
                    dateFilterType,
                    startDate,
                    endDate,
                    searchText: debouncedSearchText,
                    salesStaff,
                    therapistId: selectedTherapist,
                    bookingStatus,
                    page: 1,
                    perPage: pagination.pageSize,
                  });
                  setPagination({ ...pagination, pageIndex: 0 });
                }}
                sx={{
                  backgroundColor: '#F36F40',
                  '&:hover': {
                    backgroundColor: '#E55F30',
                  },
                }}
              >
                Apply Filters
              </Button>
              <Button
                variant="outlined"
                size="small"
                onClick={() => {
                  const today = moment();
                  const next90Days = moment().add(90, 'days');
                  const defaultRange = [
                    {
                      startDate: today.toDate(),
                      endDate: next90Days.toDate(),
                      key: 'selection',
                    },
                  ];
                  setDateFilterType('scheduleDate');
                  setDateRange(defaultRange);
                  setSalesStaff('default');
                  setSelectedTherapist('default');
                  setBookingStatus('default');
                  setSearchText('');
                  // Gọi fetchData với giá trị mặc định
                  fetchData({
                    location: locationId,
                    dateFilterType: 'scheduleDate',
                    startDate: today.format('YYYY-MM-DD'),
                    endDate: next90Days.format('YYYY-MM-DD'),
                    searchText: '',
                    salesStaff: 'default',
                    therapistId: 'default',
                    bookingStatus: 'default',
                    page: 1,
                    perPage: pagination.pageSize,
                  });
                  setPagination({ ...pagination, pageIndex: 0 });
                }}
                sx={{
                  borderColor: '#F36F40',
                  color: '#F36F40',
                  '&:hover': {
                    borderColor: '#F36F40',
                    backgroundColor: '#FFF6ED',
                  },
                }}
              >
                Clear
              </Button>
            </Box>

            {/* Search */}
            <Box sx={{ width: '100%' }}>
              <TextField
                sx={{
                  width: '50%',
                }}
                size="small"
                placeholder="Search by creator, therapist, booking ID, customer name"
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
              />
            </Box>
          </Box>
          <Button
            onClick={() => {
              handleExportDataBookingId({
                location: locationId,
                dateFilterType,
                startDate,
                endDate,
                searchText: debouncedSearchText,
                salesStaff,
                therapistId: selectedTherapist,
                bookingStatus,
                perPage: pagination.pageSize,
                page: pagination.pageIndex + 1,
              });
            }}
            variant="contained"
          >
            Export file
          </Button>
        </Box>

        {/* Menu chọn cột hiển thị */}
        <Box className="mb-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {searchText && (
              <span className="text-sm text-blue-600">Searching for "{searchText}"...</span>
            )}
          </div>
        </Box>
        <Paper sx={{ height: 600, minWidth: 1200, width: '100%' }}>
          <MaterialReactTable
            columns={orderedColumns}
            enableColumnPinning={true}
            layoutMode="grid-no-grow"
            data={treeData}
            state={{
              isLoading: loading,
              pagination: {
                pageIndex: pagination.pageIndex,
                pageSize: pagination.pageSize,
                totalRows: totalRows,
              },
            }}
            onPaginationChange={handlePaginationChange}
            manualPagination
            rowCount={totalRows}
            enableExpanding
            getSubRows={row => row.subRows}
            enablePagination
            enableColumnResizing
            enableColumnOrdering
            enableStickyHeader
            muiTableContainerProps={{
              sx: {
                maxHeight: 500, // Chỉ body scroll, header cố định
                overflow: 'auto',
              },
            }}
            muiTableProps={{
              sx: {
                border: 0,
                '& .MuiTableHead-root': {
                  backgroundColor: '#FDD1B3',
                },
                '& .MuiTableHead-root .MuiTableCell-root': {
                  backgroundColor: '#FDD1B3',
                  color: '#333',
                  fontWeight: 'bold',
                  paddingLeft: '8px',
                  paddingRight: '8px',
                },
                '& .MuiTableBody-root .MuiTableCell-root': {
                  paddingLeft: '8px',
                  paddingRight: '8px',
                },
                '& .MuiTableBody-root .MuiTableRow-root': {
                  backgroundColor: '#FFF6ED',
                },
                '& .MuiTableBody-root .MuiTableRow-root:hover': {
                  backgroundColor: '#FFE4D6',
                },
              },
            }}
            muiTableBodyRowProps={{
              sx: row => ({
                backgroundColor: row.depth > 0 ? '#FFF6ED' : '#FFF6ED',
                '&:hover': {
                  backgroundColor: '#FFE4D6',
                },
                height: 52,
              }),
            }}
            paginationDisplayMode="pages"
            renderTopToolbarCustomActions={() => (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Total: {totalRows} records
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  | Showing: {pagination.pageSize} records/page
                </Typography>
              </Box>
            )}
            renderBottomToolbar={() => (
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  p: 2,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    {totalRows > 0
                      ? `Showing ${pagination.pageIndex * pagination.pageSize + 1} - ${Math.min((pagination.pageIndex + 1) * pagination.pageSize, totalRows)} of ${totalRows} records`
                      : `Showing 0 - 0 of 0 records`}
                  </Typography>
                </Box>

                {/* Pagination Controls */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Button
                    variant="outlined"
                    size="small"
                    disabled={pagination.pageIndex === 0}
                    onClick={() => {
                      handlePaginationChange({
                        pageIndex: pagination.pageIndex - 1,
                        pageSize: pagination.pageSize,
                      });
                    }}
                    sx={{ minWidth: 60 }}
                  >
                    Back
                  </Button>

                  <Typography variant="body2" color="text.secondary" sx={{ mx: 1 }}>
                    Page {pagination.pageIndex + 1} / {Math.ceil(totalRows / pagination.pageSize)}
                  </Typography>

                  <Button
                    variant="outlined"
                    size="small"
                    disabled={
                      pagination.pageIndex >= Math.ceil(totalRows / pagination.pageSize) - 1
                    }
                    onClick={() => {
                      handlePaginationChange({
                        pageIndex: pagination.pageIndex + 1,
                        pageSize: pagination.pageSize,
                      });
                    }}
                    sx={{ minWidth: 60 }}
                  >
                    Next
                  </Button>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Rows per page:
                  </Typography>
                  <Select
                    value={pagination.pageSize}
                    onChange={e => {
                      const newPageSize = e.target.value;
                      handlePaginationChange({
                        pageIndex: 0,
                        pageSize: newPageSize,
                      });
                    }}
                    size="small"
                    sx={{ minWidth: 80 }}
                  >
                    <MenuItem value={10}>10</MenuItem>
                    <MenuItem value={25}>25</MenuItem>
                    <MenuItem value={50}>50</MenuItem>
                    <MenuItem value={100}>100</MenuItem>
                  </Select>
                </Box>
              </Box>
            )}
          />
        </Paper>
      </Box>
      {bookingData && (
        <ModalServiceBookingDetail
          setConfirmDrawer={setConfirmDrawer}
          confirmDrawer={confirmDrawer}
          notificationRef={notificationRef}
          bookingData={bookingData}
          handleGetDetailBooking={handleGetDetailBooking}
        />
      )}
    </>
  );
};

export default BookingIdList;
