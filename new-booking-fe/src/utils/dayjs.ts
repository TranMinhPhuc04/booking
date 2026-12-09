import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import isBetween from 'dayjs/plugin/isBetween'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import relativeTime from 'dayjs/plugin/relativeTime'

// Bật các plugin
dayjs.extend(customParseFormat)
dayjs.extend(isSameOrBefore)
dayjs.extend(isSameOrAfter)
dayjs.extend(isBetween)
dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(relativeTime)

// Set default timezone (có thể thay đổi theo location)
const DEFAULT_TIMEZONE = 'Asia/Ho_Chi_Minh' // Vietnam timezone

// Helper function để get timezone của user
export const getUserTimezone = (): string => {
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return timezone || DEFAULT_TIMEZONE
  } catch (error) {
    return DEFAULT_TIMEZONE
  }
}

// Helper function để tạo dayjs với timezone
export const dayjsWithTz = (date?: any, timezone?: string) => {
  const tz = timezone || getUserTimezone()
  try {
    const result = dayjs(date).tz(tz)
    // Kiểm tra nếu timezone conversion bị lỗi (thường xảy ra trên iOS)
    if (!result.isValid()) {
      return dayjs(date)
    }
    return result
  } catch (error) {
    return dayjs(date)
  }
}

// Helper function để format time với timezone
export const formatTimeWithTz = (date: any, format: string = 'YYYY-MM-DD HH:mm:ss', timezone?: string) => {
  const tz = timezone || getUserTimezone()
  return dayjs(date).tz(tz).format(format)
}

export { dayjs }
