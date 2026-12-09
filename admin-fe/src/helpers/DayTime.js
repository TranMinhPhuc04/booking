import moment from 'moment';
import _, { range, get, set, split, flow, isEmpty, every } from 'lodash';

const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const formatTime = datetime => {
  return datetime ? moment(datetime).format('hh:mma') : 'Not specified';
};
const formatDay = datetime => {
  return datetime ? moment(datetime).format('DD/MM/yyyy') : 'Not specified';
};

/**
 * Hàm parse chuỗi giờ làm việc.
 * Ví dụ: "9:00 AM - 5:00 PM" => { startTime, endTime } dạng moment
 */
// const parseWorkingHours = (workingHoursString = '10:00 AM - 11:00 PM') => {
//   const parts = workingHoursString.split('-').map((s) => s.trim());
//   const startTime = moment(parts[0], 'h:mm A');
//   const endTime = moment(parts[1], 'h:mm A');
//   if (!startTime.isValid() || !endTime.isValid()) {
//     throw new Error('Invalid working hours format');
//   }
//   console.log(startTime, endTime);
//   return { startTime, endTime };
// };

/**
 * Tạo mảng giờ làm việc theo khoảng thời gian đã cho, chia theo khung 1 giờ.
 */
// const generateHoursArray = (workingHoursString, status = 'approve') => {
//   const { startTime, endTime } = parseWorkingHours(workingHoursString);
//   const diffHours = endTime.diff(startTime, 'hours');
//   return range(0, diffHours).map((i) => {
//     const from = startTime.clone().add(i, 'hours').format('HH:mm');
//     const to = startTime
//       .clone()
//       .add(i + 1, 'hours')
//       .format('HH:mm');
//     return {
//       from,
//       to,
//       status, // Giá trị mặc định. Nếu cần, có thể xử lý theo weeklyAvailability của từng ngày.
//       vacation: null,
//       break_time: null,
//     };
//   });
// };

/**
 * Hàm chuyển đổi cấu trúc availability dạng theo thứ sang dạng theo ngày, sử dụng Moment.js.
 * @param {object} formAvailability - toàn bộ values từ Formik (trong đó có formValues.availability)
 * @param {string} scheduleType - Kiểu lịch, ví dụ "full-time" hoặc "two-week".
 * @returns {Object} Một đối tượng với key "availability" chứa các key theo ngày và mảng giờ làm việc.
 */
const transformAvailability = (
  formAvailability,
  scheduleType,
  startDate = moment().format('YYYY-MM-DD')
) => {
  const start = moment(startDate, 'YYYY-MM-DD');
  let end;
  if (scheduleType === 'full-time') {
    // Full-time kéo dài 1 tháng kể từ ngày bắt đầu
    end = start.clone().add(1, 'month');
  } else if (scheduleType === 'two-week') {
    end = start.clone().date(15);
  } else {
    throw new Error('Invalid schedule type');
  }

  const diffDays = end.diff(start, 'days');
  const availability = {};

  for (let offset = 0; offset <= diffDays; offset++) {
    const currentDate = start.clone().add(offset, 'days');
    const dateKey = currentDate.format('YYYY-MM-DD');
    const dayName = currentDate.format('dddd'); // Lấy thứ của ngày, ví dụ "Monday", "Tuesday", ...

    const userDayData = formAvailability.availability[dayName];

    // nếu là cancel thì không tạo thuộc tính mới trong availability
    if (userDayData && userDayData.status === 'cancel') {
      continue;
    }

    // nếu là approve hoặc pending thì tạo thuộc tính mới trong availability
    // Nếu status on, sử dụng chuỗi giờ của ngày đó để tạo mảng giờ
    // const hoursArray = generateHoursArray(userDayData.hours, userDayData.status);
    availability[dateKey] = { hours: [] };
  }
  return availability;
};

// Ví dụ sử dụng:
// const weeklyAvailability = {
//   Monday: { status: 'off', hours: '9:00 AM - 5:00 PM', break_time: '', vacation: '' },
//   Tuesday: { status: 'off', hours: '9:00 AM - 5:00 PM', break_time: '', vacation: '' },
//   Wednesday: { status: 'off', hours: '9:00 AM - 5:00 PM', break_time: '', vacation: '' },
//   Thursday: { status: 'off', hours: '9:00 AM - 5:00 PM', break_time: '', vacation: '' },
//   Friday: { status: 'off', hours: '9:00 AM - 5:00 PM', break_time: '', vacation: '' },
//   Saturday: { status: 'off', hours: '9:00 AM - 5:00 PM', break_time: '', vacation: '' },
//   Sunday: { status: 'off', hours: '9:00 AM - 5:00 PM', break_time: '', vacation: '' }
// };

// Ví dụ với giờ làm việc "9:00 AM - 5:00 PM" (full-time: đến ngày cuối tháng)
// console.log('full-time', JSON.stringify(
//   transformAvailability("full-time", "9:00 AM - 5:00 PM"),
//   null, 2)
// );

/**
 * Chuyển cấu hình theo thứ trong tuần sang lịch theo ngày,
 * chỉ dành cho FULLTIME (09:00–18:00) và kéo dài 1 tháng kể từ hôm nay.
 */
const convertAvailabilityByDate = ({ weekdayAvailability, locationId, locationName }) => {
  // 1. Khởi tạo object để lưu kết quả, key là ngày YYYY-MM-DD
  const availability = {};

  // 2. Xác định mốc thời gian:
  //    - start: hôm nay lúc 00:00
  const start = moment().startOf('day');
  //    - end: đúng 1 tháng sau start
  const end = start.clone().add(1, 'month');
  //    - days: số ngày giữa start và end
  const days = end.diff(start, 'days');

  // 3. Duyệt qua từng ngày offset từ 0 đến days
  // biome-ignore lint/complexity/noForEach: <explanation>
  range(days + 1).forEach(offset => {
    // 3.1 Tính ngày hiện tại = start + offset ngày
    const date = start.clone().add(offset, 'days');
    // 3.2 Lấy tên weekday, ví dụ "Monday", "Tuesday", ...
    const weekday = date.format('dddd');

    // 3.3 Kiểm tra cấu hình cho weekday đó:
    //     Nếu status !== 'on' thì bỏ qua ngày này
    if (get(weekdayAvailability, [weekday, 'status']) !== 'on') return;

    // 3.4 Định dạng dateKey để làm key trong availability
    const dateKey = date.format('YYYY-MM-DD');

    // 4. Xây dựng khung giờ cố định cho FULLTIME:
    //    - from: 09:00:00
    //    - to:   18:00:00
    const from = date.clone().set({ hour: 9, minute: 0, second: 0 }).format('YYYY-MM-DD HH:mm:ss');

    const to = date.clone().set({ hour: 18, minute: 0, second: 0 }).format('YYYY-MM-DD HH:mm:ss');

    // 5. Gán vào availability:
    //    Dùng _.set để đảm bảo đường dẫn luôn được tạo
    set(availability, dateKey, {
      hours: [
        {
          from, // thời gian bắt đầu
          to, // thời gian kết thúc
          status: 'on', // trạng thái giờ làm
        },
      ],
      vacation: true, // cho phép booking
      location_id: locationId, // ID địa điểm
      location_name: locationName, // tên địa điểm
    });
  });

  // 6. Trả về kết quả cuối cùng
  return { availability };
};

const dayOrderData = [
  { key: 'Monday', label: 'Mon' },
  { key: 'Tuesday', label: 'Tue' },
  { key: 'Wednesday', label: 'Wed' },
  { key: 'Thursday', label: 'Thur' },
  { key: 'Friday', label: 'Fri' },
  { key: 'Saturday', label: 'Sat' },
  { key: 'Sunday', label: 'Sun' },
];

const getDayInfo = (week, dayKey) => {
  const dayData = find(week, item => get(item, 'day', '') === dayKey);
  const date = get(dayData, 'date', '');
  const status = get(dayData, 'status', '');
  const day = date ? date.split('/')[0] : '';
  return { date: day, status };
};

const DAY_IN_WEEKS = 7;
const startDate = moment('2025-02-10');
const days = Array.from({ length: DAY_IN_WEEKS }, (_, i) => startDate.clone().add(i, 'days'));

export {
  formatTime,
  formatDay,
  daysOrder,
  transformAvailability,
  dayOrderData,
  getDayInfo,
  DAY_IN_WEEKS,
  days,
  convertAvailabilityByDate,
};

/**
 * Convert a hours string like "9:00 AM - 5:00 PM" -> array of time slots
 * by increment (ex: 1 hour)
 */

export const generateTimeSlots = (hoursStr, incrementMinutes = 60) => {
  return flow([
    // Split and trim the hours string
    str => split(str, '-').map(s => s.trim()),
    // Validate and parse times
    ([startStr, endStr]) => {
      if (!startStr || !endStr) return null;
      const startTime = moment(startStr, ['h:mm A']);
      const endTime = moment(endStr, ['h:mm A']);
      return !startTime.isValid() || !endTime.isValid() ? null : { startTime, endTime };
    },
    // Generate time slots
    times => {
      if (!times) return [];
      const { startTime, endTime } = times;
      const slots = [];
      const currentTime = startTime.clone();

      while (currentTime.isBefore(endTime)) {
        const slotEndTime = currentTime.clone().add(incrementMinutes, 'minutes');

        // Chỉ thêm slot nếu thời gian kết thúc không vượt quá endTime
        if (slotEndTime.isSameOrBefore(endTime)) {
          slots.push(currentTime.format('hh:mm A'));
        }

        currentTime.add(incrementMinutes, 'minutes');
      }

      return slots;
    },
  ])(hoursStr);
};

export const isDayFullyBooked = (businessHours, date, incrementMinutes = 60) => {
  const dayName = date.format('dddd');
  // Lấy config của ngày trong tuần, mặc định OFF nếu không có
  const daily = get(businessHours, dayName, { status: 'off', hours: '' });

  // Nếu nghỉ hoặc không có hours → hết slot
  if (daily.status === 'off' || !daily.hours) {
    return true;
  }

  // Sinh ra mảng slot strings
  const slotTimes = generateTimeSlots(daily.hours, incrementMinutes);

  // Nếu mảng slot rỗng → hết slot
  if (isEmpty(slotTimes)) {
    return true;
  }

  // Nếu là hôm nay, check xem tất cả slot đã qua chưa
  if (date.isSame(moment(), 'day')) {
    return every(slotTimes, time => {
      const dt = moment(`${date.format('YYYY-MM-DD')} ${time}`, 'YYYY-MM-DD hh:mm A');
      return dt.isBefore(moment());
    });
  }

  // Ngày tương lai, có slot và business hours → ít nhất 1 slot còn chọn được
  return false;
};

export const getDisabledDatesOnly = therapists => {
  // Chuyển đổi object therapists thành array
  const therapistArray = Object.values(therapists);

  // Lấy ngày đầu tiên và cuối cùng từ availability của tất cả therapist
  const allDates = _.chain(therapistArray)
    .flatMap(t => t.availability)
    .map('date')
    .value();

  const startDate = moment(_.min(allDates));
  const endDate = moment(_.max(allDates));

  // Tạo mảng tất cả các ngày từ startDate đến endDate
  const dateRange = [];
  const currentDate = startDate.clone();

  while (currentDate <= endDate) {
    const dateStr = currentDate.format('YYYY-MM-DD');

    // Check xem ngày này có therapist nào available không
    const availableTherapists = therapistArray.filter(t => {
      const avai = _.find(t.availability, { date: dateStr });
      return (
        avai &&
        Array.isArray(avai.hours) &&
        avai.hours.length > 0 &&
        avai.hours.some(h => h.status === 'on')
      );
    });

    const hasAvailableSlot = availableTherapists.length > 0;

    // Nếu không có therapist nào available -> disable ngày đó
    if (!hasAvailableSlot) {
      dateRange.push(dateStr);
    }

    currentDate.add(1, 'days');
  }

  return dateRange;
};

export const checkPastDateAndNotify = (from_time, notification, allowTherapist = false) => {
  const serviceDateTime = moment(from_time);
  const now = moment();

  // Import hasRole và ROLES để sử dụng
  // const { hasRole } = require('../helpers/Authorization');
  // const { ROLES } = require('../constants/role');

  // Nếu là ADMIN hoặc (THERAPIST và được phép) -> áp dụng rule 48h
  // if (hasRole([ROLES.ADMIN]) || (hasRole([ROLES.THERAPIST]) && allowTherapist)) {
  //   // Nếu service chưa diễn ra -> OK
  //   const isServiceInFuture = serviceDateTime.isAfter(now);

  //   if (isServiceInFuture) {
  //     return false;
  //   }

  //   // Service đã diễn ra -> check 48h rule
  //   const hoursDiff = now.diff(serviceDateTime, 'hours');
  //   const hoursDiffPrecise = now.diff(serviceDateTime, 'hours', true); // true = floating point
  //   const minutesDiff = now.diff(serviceDateTime, 'minutes');

  //   if (hoursDiff >= 48) {
  //     notification({
  //       message: 'Cannot update booking after 48 hours from service time',
  //       severity: 'error',
  //       duration: 3000,
  //     });
  //     return true;
  //   }
  //   return false;
  // }

  // Các role khác -> check ngày hôm qua như cũ
  const today = moment().format('YYYY-MM-DD');
  const selectedDate = moment(from_time).format('YYYY-MM-DD');

  if (selectedDate < today) {
    notification({
      message: 'You cannot select a date in the past',
      severity: 'error',
      duration: 3000,
    });
    return true; // Có lỗi
  }
  return false; // OK
};
