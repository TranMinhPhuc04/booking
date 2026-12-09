import moment from 'moment';
import { isDayFullyBooked } from '../helpers/DayTime';

export const formatTimeSlot = (timeSlot, date) => {
  if (!timeSlot) return '';
  return moment(`${date} ${timeSlot}`).format('YYYY-MM-DD HH:mm:ss');
};

export const calculateEndTime = (startTime, duration) => {
  const fromTime = moment(startTime);
  const toTime = fromTime.clone().add(duration, 'minutes');
  return toTime.format('YYYY-MM-DD HH:mm:ss');
};

export const getToday = () => {
  return moment().format('YYYY-MM-DD');
};

export const getDisabledDateSet = (business_hours, dayOff, numberOfDaysToCheck = 30) => {
  const disabledDateSet = new Set();
  const startOfToday = moment().startOf('day');
  for (let offset = 0; offset <= numberOfDaysToCheck; offset++) {
    const currentDate = startOfToday.clone().add(offset, 'day');
    const formattedKey = currentDate.format('YYYY-MM-DD');
    // Check if the day is fully booked
    const fullyBooked = isDayFullyBooked(business_hours, currentDate, 60);
    if (fullyBooked) {
      disabledDateSet.add(formattedKey);
    }
  }
  if (dayOff) {
    dayOff.forEach(date => {
      disabledDateSet.add(date);
    });
  }
  return disabledDateSet;
};

export const caculateTotalMinutes = (fromTime, toTime) => {
  const from = moment(fromTime, 'YYYY-MM-DD HH:mm:ss');
  const to = moment(toTime, 'YYYY-MM-DD HH:mm:ss');
  const totalMinutes = to.diff(from, 'minutes');
  return totalMinutes;
};
