import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  Button,
  MenuItem,
  Typography,
  IconButton,
  TextField,
  Select,
  Grid2 as Grid,
} from '@mui/material';
import { KeyboardArrowDown, ArrowBackIos, ArrowForwardIos } from '@mui/icons-material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { get, map } from 'lodash';
import moment from 'moment';
import { httpClient } from '../../../../../utils/settings';

export default function PlannerHeader({
  currentDate,
  handlePrevWeek,
  handleNextWeek,
  selectedBrand,
  setSelectedBrand,
}) {
  //state from redux store

  const {
    rosterDataByLocation,
    weekOfMonth,
    startDate,
    endDate,
    startDateFormatted,
    endDateFormatted,
  } = useSelector(state => get(state, 'RosterReducer', {}));
  //state component
  const [selectedView, setSelectedView] = useState('Week');
  const renderDayRows = () => {
    if (!startDate || !endDate) return null;

    const start = moment(startDate);
    const end = moment(endDate);
    const today = moment();

    // Xác định tháng hiện tại từ startDate
    const currentMonth = start.month();
    const currentYear = start.year();

    // Tạo tuần ISO đầy đủ (thứ 2 → chủ nhật)
    const weekStart = start.clone().startOf('isoWeek');
    const daysArray = [];
    const current = weekStart.clone();

    // Tạo 7 ngày từ thứ 2 đến chủ nhật
    for (let i = 0; i < 7; i++) {
      daysArray.push(current.clone());
      current.add(1, 'day');
    }

    return map(daysArray, day => {
      const isToday = day.isSame(today, 'day');
      const isCurrentMonth = day.month() === currentMonth && day.year() === currentYear;

      return (
        <Box
          key={day.format('YYYY-MM-DD')}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            borderRight: '1px solid #e0e0e0',
            py: 1,
            opacity: isCurrentMonth ? 1 : 0.3, // Disable ngày không thuộc tháng hiện tại
          }}
        >
          <Typography
            sx={{
              padding: '5px',
              border: !isToday && '1px solid #F36F40',
              backgroundColor: isToday ? '#F9AA76' : 'transparent',
              borderRadius: '50%',
              width: '24px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'black',
              fontWeight: '600',
            }}
            variant="body2"
            color="textSecondary"
          >
            {day.format('dd').split('')[0]}
          </Typography>
          <Typography fontWeight="500">{day.date()}</Typography>
        </Box>
      );
    });
  };

  // const useWeekDays = (startDate, endDate) => {
  //   return useMemo(() => {
  //     if (!startDate || !endDate) return [];
  //     const start = moment(startDate);
  //     const end = moment(endDate);
  //     const days = [];
  //     let current = start.clone();
  //     while (current.isSameOrBefore(end, 'day')) {
  //       days.push(current.clone());
  //       current.add(1, 'day');
  //     }
  //     return days;
  //   }, [startDate, endDate]);
  // };

  return (
    <Box sx={{ bgcolor: '#fafafa' }}>
      {/* Header */}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          py: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton onClick={handlePrevWeek} size="small">
            <ArrowBackIos fontSize="small" />
          </IconButton>
          <Box
            sx={{
              width: '400px',
              borderRadius: 2,
              minWidth: '400px',
              textAlign: 'center',
              border: '1px solid #00000066',
              py: 0.5,
            }}
          >
            <Typography variant="h6" fontWeight="bold">
              {startDateFormatted} - {endDateFormatted}
            </Typography>
          </Box>
          <IconButton onClick={handleNextWeek} size="small">
            <ArrowForwardIos fontSize="small" />
          </IconButton>
        </Box>
        <IconButton sx={{ border: '2px solid #e0e0e0', borderRadius: 1 }} size="small">
          <MoreVertIcon />
        </IconButton>
      </Box>

      {/* Days Row */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '200px repeat(7, 1fr)', // Luôn hiển thị 7 cột
          gap: 1,
          bgcolor: '#fafafa',
          border: '1px solid #e0e0e0',
        }}
      >
        <Box sx={{ p: 3, borderRight: '1px solid #e0e0e0' }}>
          <Typography fontWeight="bold">Week {weekOfMonth}</Typography>
        </Box>
        {renderDayRows()}
      </Box>
    </Box>
  );
}
