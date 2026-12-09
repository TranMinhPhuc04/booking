import { useDispatch } from 'react-redux';
import { PlannerHeader, PlannerBody } from './Children';
import { fetchRosterData, setWeekInfo } from '../../../store/reducers/roster.reducer';
import { useEffect, useState } from 'react';
import moment from 'moment';
import { useSelector } from 'react-redux';
import { get } from 'lodash';
import { useTenant } from '../../../context/TenantContext';

// Cấu hình moment để tuần bắt đầu từ thứ 2
moment.updateLocale('en', {
  week: {
    dow: 1, // Thứ 2 là 1, Chủ nhật là 0
    doy: 4, // Tuần đầu tiên của năm phải có ít nhất 4 ngày
  },
});

const Planner = () => {
  const dispatch = useDispatch();
  // State để lưu ngày hiện tại và thông tin tuần
  const [currentDate, setCurrentDate] = useState(moment());
  const { weekOfMonth, startDate, endDate, startDateFormatted, endDateFormatted } = useSelector(
    state => get(state, 'RosterReducer', {})
  );

  // Hàm xử lý chuyển tới tuần tiếp theo
  const handleNextWeek = () => {
    const currentWeekInfo = getWeekInfo(currentDate);
    const currentStartOfWeek = currentDate.clone().startOf('isoWeek');
    const currentEndOfWeek = currentDate.clone().endOf('isoWeek');

    // Kiểm tra xem tuần hiện tại có chứa ngày của tháng tiếp theo không
    const nextMonth = currentDate.month() + 1;
    const nextYear = nextMonth > 11 ? currentDate.year() + 1 : currentDate.year();
    const adjustedNextMonth = nextMonth > 11 ? 0 : nextMonth;

    let hasNextMonthInCurrentWeek = false;
    const current = currentStartOfWeek.clone();
    while (current.isSameOrBefore(currentEndOfWeek, 'day')) {
      if (current.month() === adjustedNextMonth && current.year() === nextYear) {
        hasNextMonthInCurrentWeek = true;
        break;
      }
      current.add(1, 'day');
    }

    if (hasNextMonthInCurrentWeek) {
      // Nếu tuần hiện tại có chứa tháng tiếp theo, chuyển sang tháng tiếp theo
      const firstDayOfNextMonth = moment().year(nextYear).month(adjustedNextMonth).date(1);
      setCurrentDate(firstDayOfNextMonth);
    } else {
      // Nếu không, chuyển sang tuần tiếp theo bình thường
      const nextWeek = moment(currentDate).add(1, 'week');
      setCurrentDate(nextWeek);
    }
  };

  // Hàm xử lý chuyển về tuần trước
  const handlePrevWeek = () => {
    const currentWeekInfo = getWeekInfo(currentDate);
    const currentStartOfWeek = currentDate.clone().startOf('isoWeek');
    const currentEndOfWeek = currentDate.clone().endOf('isoWeek');

    // Kiểm tra xem tuần hiện tại có chứa ngày của tháng trước không
    const prevMonth = currentDate.month() - 1;
    const prevYear = prevMonth < 0 ? currentDate.year() - 1 : currentDate.year();
    const adjustedPrevMonth = prevMonth < 0 ? 11 : prevMonth;

    let hasPrevMonthInCurrentWeek = false;
    const current = currentStartOfWeek.clone();
    while (current.isSameOrBefore(currentEndOfWeek, 'day')) {
      if (current.month() === adjustedPrevMonth && current.year() === prevYear) {
        hasPrevMonthInCurrentWeek = true;
        break;
      }
      current.add(1, 'day');
    }

    if (hasPrevMonthInCurrentWeek) {
      // Nếu tuần hiện tại có chứa tháng trước, chuyển sang tháng trước
      const lastDayOfPrevMonth = moment().year(prevYear).month(adjustedPrevMonth).endOf('month');
      setCurrentDate(lastDayOfPrevMonth);
    } else {
      // Nếu không, chuyển sang tuần trước bình thường
      const prevWeek = moment(currentDate).subtract(1, 'week');
      setCurrentDate(prevWeek);
    }
  };

  // Hàm lấy thông tin tuần
  const getWeekInfo = date => {

    // Lấy tuần ISO đầy đủ (thứ 2 → chủ nhật)
    const startOfWeek = date.clone().startOf('isoWeek');
    const endOfWeek = date.clone().endOf('isoWeek');

    // Xác định tháng dựa trên ngày được truyền vào
    const targetMonth = date.month();
    const targetYear = date.year();

    // Tìm ngày đầu và cuối thuộc tháng hiện tại trong tuần này
    let monthStartDate = null;
    let monthEndDate = null;

    const current = startOfWeek.clone();
    while (current.isSameOrBefore(endOfWeek, 'day')) {
      if (current.month() === targetMonth && current.year() === targetYear) {
        if (!monthStartDate) {
          monthStartDate = current.clone();
        }
        monthEndDate = current.clone();
      }
      current.add(1, 'day');
    }

    // Nếu không có ngày nào thuộc tháng hiện tại trong tuần này (không thể xảy ra)
    if (!monthStartDate || !monthEndDate) {
      monthStartDate = startOfWeek;
      monthEndDate = endOfWeek;
    }

    // Tính tuần thứ mấy trong tháng
    const firstDayOfMonth = moment().year(targetYear).month(targetMonth).date(1);
    const firstWeekStart = firstDayOfMonth.clone().startOf('isoWeek');

    let weekOfMonth = 1;
    const currentWeekStart = firstWeekStart.clone();

    while (currentWeekStart.isBefore(startOfWeek)) {
      currentWeekStart.add(1, 'week');
      weekOfMonth++;
    }


    return {
      weekOfMonth,
      startDate: monthStartDate.format('YYYY-MM-DD'),
      endDate: monthEndDate.format('YYYY-MM-DD'),
      startDateFormatted: monthStartDate.format('DD/MM/YYYY'),
      endDateFormatted: monthEndDate.format('DD/MM/YYYY'),
    };
  };

  useEffect(() => {
    const newWeekInfo = getWeekInfo(currentDate);
    dispatch(setWeekInfo(newWeekInfo));

    // Gửi request với ngày bắt đầu và kết thúc của tuần
  }, [currentDate, dispatch]);
  const { tenantId } = useTenant();

  return (
    <>
      <PlannerHeader
        currentDate={currentDate}
        handlePrevWeek={handlePrevWeek}
        handleNextWeek={handleNextWeek}
      />

      <PlannerBody selectedBrand={tenantId} />
    </>
  );
};

export default Planner;
