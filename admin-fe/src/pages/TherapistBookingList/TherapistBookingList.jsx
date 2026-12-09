import React, { useEffect, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Link,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
} from '@mui/material';
import { styled } from '@mui/material/styles';
// import ModalAddNewBookingLater from '../../components/Modal/ModalAddNewBookingLater/ModalAddNewBookingLater';
import { useDispatch } from 'react-redux';
import { TherapistServices } from '../../services';
import { useTitle } from '../../hooks';
import { findIndex } from 'lodash';
import moment from 'moment';
import { useSelector } from 'react-redux';
import { setBookingState } from '../../store/reducers/therapistBooking.reducer';
import { commonSettings } from '../../utils/settings';
import { getBookingIdSuccess } from '../../store/reducers/booking.reducer';
import BadgeStatusRequest from '../../components/Badge/BadgeStatusRequest';

// Trong TherapistBookingList.jsx
const StyledTableContainer = styled(TableContainer)(() => ({
  boxShadow: 'none',
  borderRadius: 0,
  border: 'none',
  position: 'relative',
  height: '500px', // Set chiều cao cố định cho container
}));

const StyledTableHead = styled(TableHead)(() => ({
  background: '#F8D7BC',
  position: 'sticky',
  top: 0,
  zIndex: 1,
  '& .MuiTableCell-head': {
    color: '#000',
    fontWeight: 700,
    fontSize: 11,
    borderBottom: 'none',
    fontFamily: 'inherit',
    background: '#F8D7BC', // Cùng màu với header
  },
}));

const StyledTable = styled(Table)(() => ({
  position: 'relative',
}));

const StyledTableRow = styled(TableRow)(() => ({
  background: '#FFF9F2',
  '&:not(:last-of-type)': {
    borderBottom: '2px solid #E0E0E0',
  },
}));

const BookingIdLink = styled(Link)(({ theme }) => ({
  color: '#E86F2C',
  fontWeight: 400,
  fontSize: 20,
  textDecoration: 'underline',
  cursor: 'pointer',
  fontFamily: 'inherit',
}));

const StyledTableBody = styled(TableBody)(({ theme }) => ({
  overflowY: 'auto',
  height: 'calc(100% - 48px)', // Trừ đi chiều cao của header
  '&::-webkit-scrollbar': {
    width: '6px',
  },
  '&::-webkit-scrollbar-track': {
    background: '#f1f1f1',
  },
  '&::-webkit-scrollbar-thumb': {
    background: '#888',
    borderRadius: '3px',
  },
}));

const arrBookingStatus = [
  { value: 'Pending', label: 'Pending' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Rejected', label: 'Rejected' },
  { value: 'InService', label: 'InService' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Expired', label: 'Expired' },
  { value: 'AnyTherapist', label: 'AnyTherapist' },
  { value: 'Done', label: 'Done' },
  { value: 'WaitingPayment', label: 'WaitingPayment' },
  { value: 'Undentified', label: 'Unscheduled' },
];

const TherapistBookingList = () => {
  useTitle('Therapist Booking List');
  const { userProfile } = useSelector((state) => state.UserReducer)
  const { bookingState } = useSelector(state => state.TherapistBookingReducer);
  const [listBookings, setListBookings] = useState([]);
  const [searchBookingCode, setSearchBookingCode] = useState('');
  const [bookingStatus, setBookingStatus] = useState('default');
  const [filteredBookings, setFilteredBookings] = useState([]);
  const dispatch = useDispatch();
  // In your component
  const hours = commonSettings.getStorage('hours');
  const [isWorkingNow, setIsWorkingNow] = useState(true);

  useEffect(() => {
    if (!hours) return setIsWorkingNow(false);

    // Nếu hours là chuỗi "090AM - 6PM"
    if (typeof hours === 'string') {
      const timeRange = hours.split(' - ');
      if (timeRange.length === 2) {
        const start = moment(timeRange[0], 'hh:mm A');
        const end = moment(timeRange[1], 'hh:mm A');
        const now = moment();

        const isWorking = now.isBetween(start, end, undefined, '[)');
        setIsWorkingNow(isWorking);
        return;
      }
    }

    // Nếu hours là object với các ngày
    const today = moment().format('dddd');
    const todayShifts = hours[today] || [];
    const now = moment();

    const isWorking = todayShifts.some(shift => {
      const start = moment(shift.start, 'hh:mm A');
      const end = moment(shift.end, 'hh:mm A');
      return now.isBetween(start, end, undefined, '[)');
    });
    setIsWorkingNow(isWorking);
  }, [hours]);
  const isToday = fromTime => {
    const date = moment(fromTime, 'YYYY-MM-DD HH:mm:ss.SSSSSS');
    const today = moment();

    if (!date.isValid()) return 'Invalid date';

    return date.isSame(today, 'day') ? 'Today' : date.format('D MMM');
  };

  const getRoster = async () => {
    const response = await TherapistServices.getListTherapist("");
    if (response.length > 0) {
      // Lọc và lấy giá trị dựa theo user.user_id
      const foundItem = findIndex(response, { id: userProfile?.id });

      setListBookings(JSON.parse(response[foundItem].service_bookings));
    }
  };

  // const getLocation = async () => {
  //   const res = await LocationServices.getDetailLocation(user.location_id.value);
  //   console.log('res', res);
  //   if (!isEmpty(get(res, 'business_hours'))) {
  //     const currentDate = moment(new Date()).format('dddd');
  //     commonSettings.setStorage('business_hours', get(res, 'business_hours'));
  //   }
  // };

  useEffect(() => {
    // getLocation();
    getRoster();
  }, []);

  useEffect(() => {
    if (bookingState.modalType === 'booking-status') {
      getRoster();
    }
  }, [bookingState.modalType]);

  useEffect(() => {
    let filtered = listBookings;
    if (searchBookingCode) {
      const lower = searchBookingCode.toLowerCase();
      filtered = filtered.filter(item => (item.booking_code || '').toLowerCase().includes(lower));
    }
    if (bookingStatus !== 'default') {
      filtered = filtered.filter(item => item.status_request === bookingStatus);
    }
    setFilteredBookings(filtered);
  }, [listBookings, searchBookingCode, bookingStatus]);

  const handleClearFilter = () => {
    setSearchBookingCode('');
    setBookingStatus('default');
  };

  return (
    <>
      <div
        style={{
          maxWidth: '100%',
          margin: '0 auto',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Filter UI */}
        <div
          style={{
            display: 'flex',
            gap: 16,
            alignItems: 'center',
            marginBottom: 16,
            flexWrap: 'wrap',
          }}
        >
          <TextField
            size="small"
            placeholder="Search by Booking Code"
            value={searchBookingCode}
            onChange={e => setSearchBookingCode(e.target.value)}
            sx={{
              minWidth: 220,
              background: '#FFF9F2',
              borderRadius: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                fontSize: 15,
                height: 40,
                fontWeight: 500,
                background: '#FFF',
                boxShadow: '0 1px 4px 0 rgba(232,111,44,0.08)',
                border: '1.5px solid #E86F2C',
                paddingRight: 0,
                '&:hover': {
                  borderColor: '#E86F2C',
                  background: '#FFF6ED',
                },
                '&.Mui-focused': {
                  borderColor: '#E86F2C',
                  background: '#FFF6ED',
                },
              },
              '& .MuiInputLabel-root': {
                fontWeight: 600,
                color: '#E86F2C',
              },
            }}
          />
          <FormControl size="small" sx={{ minWidth: 180, background: '#FFF9F2', borderRadius: 2 }}>
            <InputLabel id="booking-status-label" sx={{ fontWeight: 600, color: '#E86F2C' }}>
              Booking status
            </InputLabel>
            <Select
              labelId="booking-status-label"
              value={bookingStatus}
              label="Booking status"
              onChange={e => setBookingStatus(e.target.value)}
              sx={{
                borderRadius: 2,
                fontWeight: 500,
                fontSize: 15,
                background: '#FFF',
                boxShadow: '0 1px 4px 0 rgba(232,111,44,0.08)',
                border: '1.5px solid #E86F2C',
                '&:hover': {
                  borderColor: '#E86F2C',
                  background: '#FFF6ED',
                },
                '&.Mui-focused': {
                  borderColor: '#E86F2C',
                  background: '#FFF6ED',
                },
              }}
            >
              <MenuItem value="default">All Status</MenuItem>
              {arrBookingStatus.map(item => (
                <MenuItem key={item.value} value={item.value}>
                  {item.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            size="small"
            onClick={handleClearFilter}
            sx={{
              height: 40,
              borderRadius: 2,
              fontWeight: 600,
              color: '#E86F2C',
              borderColor: '#E86F2C',
              background: '#FFF9F2',
              '&:hover': { background: '#FFF6ED', borderColor: '#E86F2C' },
            }}
          >
            Clear
          </Button>
        </div>
        <div>
          <StyledTableContainer component={Paper}>
            <StyledTable>
              <StyledTableHead>
                <TableRow>
                  <TableCell align="left">Create</TableCell>
                  <TableCell align="left">Schedule</TableCell>
                  <TableCell align="left">Status</TableCell>
                  <TableCell align="left">Booking ID</TableCell>
                </TableRow>
              </StyledTableHead>

              <StyledTableBody>
                {filteredBookings?.map((row, idx) => (
                  <StyledTableRow key={idx}>
                    <TableCell align="left">
                      <Typography fontSize={14} fontWeight={500} fontFamily="inherit">
                        {row.created_at && isToday(row.created_at)}
                      </Typography>
                    </TableCell>
                    <TableCell align="left">
                      <Typography fontSize={14} fontWeight={500} fontFamily="inherit">
                        {row.from_time && isToday(row.from_time)}
                        {row.status_request === 'Undentified' && (
                          <Typography fontSize={14} fontWeight={500} fontFamily="inherit">
                            Unscheduled
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                    <TableCell align="left">
                      <Typography fontSize={14} fontWeight={500} fontFamily="inherit">
                        <BadgeStatusRequest status={row.status_request} />
                      </Typography>
                    </TableCell>
                    <TableCell align="left">
                      <BookingIdLink
                        onClick={async () => {
                          dispatch(getBookingIdSuccess(row?.booking_id));
                          dispatch(setBookingState('booking-status'));
                        }}
                        href="#"
                        underline="always"
                        sx={{ fontSize: 14 }}
                      >
                        #{row.booking_code}
                      </BookingIdLink>
                    </TableCell>
                  </StyledTableRow>
                ))}
              </StyledTableBody>
            </StyledTable>
          </StyledTableContainer>
        </div>
      </div>
    </>
  );
};

// Custom styled buttons
const StyledOrangeButton = styled('button')(() => ({
  background: '#E86F2C',
  color: '#fff',
  fontWeight: 700,
  fontSize: 16,
  border: 'none',
  borderRadius: 12,
  padding: '12px 18px',
  marginBottom: 6,
  cursor: 'pointer',
  fontFamily: 'inherit',
  boxShadow: 'none',
  transition: 'background 0.2s, color 0.2s',
  '&:disabled': {
    background: '#E0E0E0',
    color: '#A0A0A0',
    cursor: 'not-allowed',
    boxShadow: 'none',
    border: 'none',
  },
}));

const StyledOutlinedButton = styled('button')(() => ({
  background: '#fff',
  color: '#000',
  fontWeight: 700,
  fontSize: 16,
  border: '3px solid #E86F2C',
  borderRadius: 16,
  padding: '12px 18px',
  marginTop: 16,
  marginBottom: 8,
  cursor: 'pointer',
  fontFamily: 'inherit',
  boxShadow: 'none',
}));

export default TherapistBookingList;
