import { useState, useMemo, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { DateRange } from 'react-date-range';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import cardbackground from '../../../assets/cards.jpg';
import cardbackgroundRevenue from '../../../assets/chart-bg-revenue.png';
// Import services
import { SaleManagementServices } from '../../../services/SaleManagement.services';
import { useLocation } from '../../../context/LocationContext';
import dayjs from 'dayjs';
import { FormControl, Select as MuiSelect, MenuItem, useMediaQuery } from '@mui/material';
import { useTenant } from '../../../context/TenantContext';
import formatCurrency from '../../../utils/formatCurrency';
import InfoTooltip from '../../../components/InfoTooltip/InfoTooltip';
import {
  ResponsiveContainer,
  BarChart as ReBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LabelList,
  Cell,
  Tooltip,
  PieChart,
  Pie,
  Legend,
} from 'recharts';

const styleValueMiniCard = 'font-semibold text-gray-900 text-4xl';
const styleLayoutMiniCard = 'bg-[#FEFAF5] p-5 rounded-xl border border-gray-200 shadow-sm';

export default function Overview(props) {
  const {
    queryRange,
    setQueryRange,
    selectedTimeFilter,
    setSelectedTimeFilter,
    isCalendarOpen,
    setIsCalendarOpen,
    calendarRanges,
    setCalendarRanges,
    pendingSelectionRef,
    selectedDaysCount,
    handleTimeFilterChange,
  } = props;
  const { t } = useTranslation('global');
  const { locations, location, locationId, handleChangeLocation } = useLocation();
  const { tenant, tenantId } = useTenant();
  // lifted to parent
  const [dataOverview, setDataOverview] = useState({
    bookingValue: {
      change: 0,
      percentageChange: 0,
      trend: null,
    },
    totalTreatment: {},
    completedKpi: {},
    cancel: {},
    cancelBooking: {},
    deposit: {},
    remaining: {},
    refund: {},
    bookingRefund: {},
    bookedRevenue: {},
  });

  const [bookingStatusPercentages, setBookingStatusPercentages] = useState({
    expiredPercentage: 0,
    awaitingCount: 0,
    awaitingPercentage: 0,
    unidentifiedPercentage: 0,
    partialPaidPercentage: 0,
    doneCount: 0,
    donePercentage: 0,
    cancelCount: 0,
    cancelPercentage: 0,
    refundPercentage: 0,
  });

  // computeRange lifted to parent

  const calendarWrapperRef = useRef(null);

  // lifted to parent

  // lifted to parentpini

  // chuyển đổi lại timeFilter thành số ngày
  const timeFilters = ['7', '30', '60', '90'];

  // fetch API data dựa trên queryRange thống nhất
  useEffect(() => {
    const apiMapping = {
      unscheduled: SaleManagementServices.getDataOverviewBookingUnscheduled,
      bookingValue: SaleManagementServices.getDataOverviewBookingValue,
      totalBooking: SaleManagementServices.getDataOverviewBookingTotalValue,
      bookingCancel: SaleManagementServices.getDataOverviewBookingCancel,
      bookingCancelValue: SaleManagementServices.getDataOverviewBookingCancelValue,
      depositValue: SaleManagementServices.getDataOverviewDepositValue,
      remainingValue: SaleManagementServices.getDataOverviewRemainingValue,
      bookingTotalRevenue: SaleManagementServices.getDataBookingTotalRevenue,
      bookedRevenue: SaleManagementServices.getDataOverviewBookedRevenue,
    };
    if (!queryRange.from || !queryRange.to) return;
    if (!location?.id) return;
    const { from, to } = queryRange;

    // Chuẩn hoá tham số theo định dạng YYYY-MM-DD để tránh lệch timezone
    const commonParams = {
      from: dayjs(from).format('YYYY-MM-DD'),
      to: dayjs(to).format('YYYY-MM-DD'),
      locationId: location?.id,
    };

    // Tạo array các promises
    const promises = Object.entries(apiMapping).map(([key, service]) => {
      // bookedRevenue chỉ cần locationId
      const params = key === 'bookedRevenue' ? { locationId: location?.id } : commonParams;

      return service(params)
        .then(res => {
          // Xử lý response theo cấu trúc thực tế
          const responseData = res?.data?.data;

          // Xử lý riêng cho unscheduled (có cấu trúc khác)
          if (key === 'unscheduled' && responseData?.unscheduledValue !== undefined) {
            return {
              key,
              data: {
                unscheduledValue: responseData.unscheduledValue || 0,
                unscheduledCount: responseData.unscheduledCount || 0,
              },
            };
          }

          // Xử lý riêng cho bookedRevenue
          if (key === 'bookedRevenue' && responseData?.value?.revenue !== undefined) {
            return {
              key,
              data: {
                revenue: responseData.value.revenue || 0,
              },
            };
          }

          if (responseData?.compare_value?.comparison) {
            console.log(
              'responseData?.compare_value?.comparison',
              responseData?.compare_value?.comparison
            );
            return {
              key,
              data: {
                ...responseData.compare_value.comparison,
                change:
                  responseData?.compare_value?.current?.openBookingsValue ||
                  responseData?.compare_value?.current?.openBookingsCount ||
                  responseData?.compare_value?.current?.cancelCount ||
                  responseData?.compare_value?.current?.totalBooking ||
                  responseData?.compare_value?.current?.revenue ||
                  responseData?.compare_value?.current?.totalBooking ||
                  responseData?.compare_value?.current?.cancelBookingValue ||
                  responseData?.compare_value?.current?.remaining ||
                  responseData?.compare_value?.current?.deposit,
              },
            };
          } else if (responseData?.comparison) {
            return {
              key,
              data: responseData.comparison,
            };
          } else {
            console.warn(`Unexpected response structure for ${key}:`, responseData);
            return {
              key,
              data: { change: 0, percentageChange: 0, trend: 'stable' },
            };
          }
        })
        .catch(error => {
          console.error(`Error fetching ${key}:`, error);
          return {
            key,
            data: { change: 0, percentageChange: 0, trend: 'stable' },
          };
        });
    });

    // Gọi tất cả API cùng lúc
    Promise.all(promises)
      .then(results => {
        const newData = {};
        results.forEach(({ key, data }) => {
          newData[key] = data;
        });

        setDataOverview(newData);
      })
      .catch(error => {
        console.error('Error fetching data:', error);
      });
  }, [queryRange, location?.id, tenantId]);
  useEffect(() => {
    const { from, to } = queryRange;

    // Booking stats yêu cầu chuỗi YYYY-MM-DD
    SaleManagementServices.getDataOverviewBookingStats({
      from: dayjs(from).format('YYYY-MM-DD'),
      to: dayjs(to).format('YYYY-MM-DD'),
      locationId: location?.id,
    }).then(res => {
      const d = res?.data?.data || {};
      console.log('d', d);

      setBookingStatusPercentages({
        expiredPercentage: Number(d.expiredPercentage) || 0,
        awaitingCount: Number(d.awaitingCount) || 0,
        awaitingPercentage: Number(d.awaitingPercentage) || 0,
        unidentifiedPercentage: Number(d.unidentifiedPercentage) || 0,
        partialPaidPercentage: Number(d.partialPaidPercentage) || 0,
        doneCount: Number(d.doneCount) || 0,
        donePercentage: Number(d.donePercentage) || 0,
        cancelCount: Number(d.cancelCount) || 0,
        cancelPercentage: Number(d.cancelPercentage) || 0,
        refundPercentage: Number(d.refundPercentage) || 0,
      });
    });
  }, [queryRange, location?.id, tenantId]);

  useEffect(() => {
    const handleClickOutside = e => {
      if (!isCalendarOpen) return;
      if (calendarWrapperRef.current && !calendarWrapperRef.current.contains(e.target)) {
        setIsCalendarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside, true);
    return () => document.removeEventListener('mousedown', handleClickOutside, true);
  }, [isCalendarOpen]);

  // Viewport breakpoint cho DateRange (1 tháng trên màn nhỏ, 2 tháng trên màn lớn)
  const isSmallViewport = useMediaQuery('(max-width: 768px)');

  const bookingStatusBarData = useMemo(
    () => [
      Number(bookingStatusPercentages.expiredPercentage) || 0,
      Number(bookingStatusPercentages.awaitingPercentage) || 0,
      Number(bookingStatusPercentages.unidentifiedPercentage) || 0,
      Number(bookingStatusPercentages.partialPaidPercentage) || 0,
      Number(bookingStatusPercentages.donePercentage) || 0,
      Number(bookingStatusPercentages.cancelPercentage) || 0,
      Number(bookingStatusPercentages.refundPercentage) || 0,
    ],
    [bookingStatusPercentages]
  );
  console.log('bookingStatusPercentages', bookingStatusPercentages);

  const bookingStatusDisplayData = useMemo(
    () => [
      {
        label: t('kpiDashboard.salonPerformance.badges.confirmed'),
        value: bookingStatusBarData[1],
        count: bookingStatusPercentages.awaitingCount,
        colorHex: '#53B1FD',
      },
      {
        label: t('kpiDashboard.salonPerformance.badges.done'),
        value: bookingStatusBarData[4],
        count: bookingStatusPercentages.doneCount,
        colorHex: '#47CD89',
      },
      {
        label: t('kpiDashboard.salonPerformance.badges.cancel'),
        value: bookingStatusBarData[5],
        count: bookingStatusPercentages.cancelCount,
        colorHex: '#F97066',
      },
    ],
    [bookingStatusBarData, bookingStatusPercentages, t]
  );
  return (
    <div className="space-y-8 mx-4 md:mx-0">
      {/* Header Section */}
      <div className="bg-white rounded-lg p-6 border border-gray-200">
        <div className="flex flex-wrap items-center justify-between xl:justify-start">
          <div className="flex mb-3 xl:mb-0 items-center gap-6">
            {/* Avatar */}
            <div className="relative w-24 h-24">
              {/* Viền ngoài xám */}
              <div className="absolute inset-0 rounded-full ring-2 ring-gray-300 ring-offset-2 ring-offset-gray-100" />
              {/* Ảnh + viền trong xám */}
              <div className="relative w-full h-full rounded-full overflow-hidden ring-1 ring-gray-400 shadow-[0_6px_20px_rgba(0,0,0,0.08)]">
                <img src={tenant?.logo} alt="" className="w-full h-full object-contain" />
                {/* Inner shadow tạo chiều sâu */}
                <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_6px_14px_rgba(0,0,0,0.12)]" />
              </div>
            </div>

            {/* Salon Info */}
            <div className="space-y-2">
              {/* Location Dropdown */}
              <FormControl variant="standard" sx={{ minWidth: 160 }}>
                <MuiSelect
                  id="kpi-location-select"
                  value={locationId || (location ? location.id : '')}
                  onChange={e => handleChangeLocation(e.target.value)}
                  disableUnderline
                  displayEmpty
                  sx={{
                    fontSize: '1.5rem',
                    fontWeight: 600,
                    color: '#374151',
                    '& .MuiSelect-select': { paddingY: 0, paddingRight: '8px' },
                  }}
                >
                  {locations.map(loc => (
                    <MenuItem key={loc.id} value={loc.id}>
                      {loc.name}
                    </MenuItem>
                  ))}
                </MuiSelect>
              </FormControl>
              {/* Date Display */}
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <div className="bg-gray-50 rounded-lg p-2 mb-1">
                    <span className="text-xs font-semibold text-gray-600">
                      {dayjs(queryRange.from).format('MMM').toUpperCase()}
                    </span>
                  </div>
                  <span className="text-lg font-bold text-orange-600">
                    {dayjs(queryRange.from).format('DD')}
                  </span>
                </div>
                <div className="flex items-center flex-wrap gap-3">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {dayjs(queryRange.to).format('MMMM YYYY')}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                      <svg
                        className="w-3 h-3 mr-1"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                        />
                      </svg>
                      {t('kpiDashboard.common.days', { count: selectedDaysCount })}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 w-full">
                    {dayjs(queryRange.from).format('MMM D, YYYY')} –{' '}
                    {dayjs(queryRange.to).format('MMM D, YYYY')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Time Filter Buttons */}
            <div
              ref={calendarWrapperRef}
              className="relative flex border border-gray-200 rounded-lg"
            >
              {timeFilters.map(filter => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => handleTimeFilterChange(filter)}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${selectedTimeFilter === filter
                    ? 'bg-orange-50 text-orange-600 border-r border-orange-200'
                    : 'bg-white text-gray-600 border-r border-gray-200 hover:bg-gray-50'
                    }`}
                >
                  {t('kpiDashboard.common.days', { count: Number(filter) })}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setIsCalendarOpen(prev => !prev)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') setIsCalendarOpen(prev => !prev);
                }}
                tabIndex={0}
                className="px-3 py-2 bg-white text-gray-600 border-l border-gray-200 hover:bg-gray-50"
                aria-label={t('kpiDashboard.common.calendar')}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </button>
              {isCalendarOpen && (
                <dialog
                  open
                  aria-label={t('kpiDashboard.common.calendarDialog')}
                  aria-modal="true"
                  className="absolute z-[1000] top-full right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg max-w-[calc(100vw-16px)] max-h-[80vh] overflow-auto"
                >
                  <DateRange
                    ranges={calendarRanges}
                    onChange={item => {
                      const selection = item.selection;
                      pendingSelectionRef.current = selection;
                      setCalendarRanges([selection]);
                      // Không gọi API ở đây để tránh gọi khi mới chọn startDate
                    }}
                    onRangeFocusChange={focusedRange => {
                      const [, rangePart] = focusedRange || [];
                      // Khi focus quay về start (0), xem như người dùng đã chốt end
                      if (rangePart === 0) {
                        const sel = pendingSelectionRef.current || {};
                        if (sel.startDate && sel.endDate) {
                          const start = dayjs(sel.startDate).startOf('day');
                          const end = dayjs(sel.endDate).startOf('day');
                          const dayCount = end.diff(start, 'day') + 1;
                          setQueryRange({ from: sel.startDate, to: sel.endDate });
                          setSelectedTimeFilter(String(dayCount));
                          setIsCalendarOpen(false);
                        }
                      }
                    }}
                    moveRangeOnFirstSelection={false}
                    rangeColors={['#f97316']}
                    months={isSmallViewport ? 1 : 2}
                    direction={isSmallViewport ? 'vertical' : 'horizontal'}
                  />
                </dialog>
              )}
            </div>

            {/* Comparison Input */}
            {/* <div className="flex border border-gray-200 rounded-lg">
                      <span className="px-3 py-2 text-sm text-gray-600 bg-gray-50 border-r border-gray-200">
                        Compared to
                      </span>
                      <div className="px-3 py-2 text-sm text-gray-900 flex items-center gap-2">
                        Last year
                        <svg
                          className="w-4 h-4 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </div>
                    </div> */}
          </div>
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-2 px-3 py-2">
          <h2 className="text-xl font-bold text-gray-900">{t('kpiDashboard.salonPerformance.title')}</h2>
          <div className="font-medium text-xs border border-gray-200 rounded-full px-2 py-0.5">
            {t('kpiDashboard.common.inDays', { count: selectedDaysCount })}
          </div>
        </div>
        {/* Row 1: Main Revenue + Image + Booking Status */}
        <div className="flex xl:flex-row flex-col gap-10 lg:min-h-[210px]">
          {/* Total Revenue Card */}
          <div
            className=" xl:min-w-[50%] min-w-full rounded-xl bg-no-repeat bg-cover relative"
            style={{ backgroundImage: `url(${cardbackground})` }}
          >
            <img src={cardbackgroundRevenue} className="absolute bottom-1 right-0" alt="" />
            <div className="rounded-lg p-6 flex sm:items-center  gap-3 sm:flex-row flex-col">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="flex items-center p-2.5 bg-[#FDEAD7] rounded-full">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                    >
                      <path
                        d="M5 13.3333C5 15.1742 6.49238 16.6666 8.33333 16.6666H11.6667C13.5076 16.6666 15 15.1742 15 13.3333C15 11.4923 13.5076 9.99996 11.6667 9.99996H8.33333C6.49238 9.99996 5 8.50758 5 6.66663C5 4.82568 6.49238 3.33329 8.33333 3.33329H11.6667C13.5076 3.33329 15 4.82568 15 6.66663M10 1.66663V18.3333"
                        stroke="#F36F40"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </div>
                  <h2 className="text-base font-semibold text-gray-900">
                    {t('kpiDashboard.salonPerformance.revenue')}{' '}
                    {/* <InfoTooltip
                    label="Gợi ý"
                    content="Money collected during the selected period."
                    position="top"
                  /> */}
                  </h2>
                </div>
                <div>
                  <p className="text-5xl font-bold text-gray-900">
                    {(() => {
                      // Cấu trúc mới: {change, percentageChange, trend}
                      const value = dataOverview.bookingTotalRevenue?.change || 0;
                      return formatCurrency(value);
                    })()}
                  </p>
                  <div className="flex items-center gap-2 mt-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-lg text-sm font-medium ${(dataOverview.bookingTotalRevenue?.percentageChange || 0) >= 0
                        ? 'bg-green-100 text-green-700 border border-green-200'
                        : 'bg-red-100 text-red-700 border border-red-200'
                        }`}
                    >
                      <svg
                        className={`w-3 h-3 mr-1 ${(dataOverview.bookingTotalRevenue?.percentageChange || 0) >= 0 ? 'rotate-0' : 'rotate-180'}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                        />
                      </svg>
                      {Math.abs(dataOverview.bookingTotalRevenue?.percentageChange || 0)}%
                    </span>
                    <span className="font-medium">
                      {t('kpiDashboard.common.vsDays', { count: selectedDaysCount })}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-2 md:items-end items-start">
                <div
                  className="flex justify-center items-center p-4 rounded-[10px] bg-[rgba(254,243,236,0.50)] h-20 w-full"
                  style={{ boxShadow: '0 1px 2px 0 rgba(10, 13, 18, 0.05)' }}
                >
                  <div className="flex flex-1 items-center gap-4">
                    <div className="text-lg font-medium flex-1">
                      {t('kpiDashboard.salonPerformance.projectedRevenue')}
                    </div>
                    <div className="text-3xl font-bold">
                      {(() => {
                        const totalRevenue = dataOverview.bookingTotalRevenue?.change || 0;
                        const bookedRevenue = dataOverview.bookedRevenue?.revenue || 0;
                        return formatCurrency(totalRevenue + bookedRevenue);
                      })()}
                    </div>
                  </div>
                </div>
                <div
                  className="flex justify-center items-center p-4 rounded-[10px] bg-[rgba(254,243,236,0.50)] h-20 z-50 w-full"
                  style={{ boxShadow: '0 1px 2px 0 rgba(10, 13, 18, 0.05)' }}
                >
                  <div className="flex flex-1 items-center gap-4">
                    <div className="text-lg font-medium flex-1">
                      <div className="font-medium text-xs bg-[#FEF3EC] border border-[#FDD1B3] text-[#B93815] rounded-full px-2 py-0.5 w-16">
                        {t('kpiDashboard.common.current')}
                      </div>
                      <div>{t('kpiDashboard.salonPerformance.bookedRevenue')}</div>
                    </div>
                    <div className="text-3xl font-bold">
                      {formatCurrency(dataOverview.bookedRevenue?.revenue || 0)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-1 justify-center items-center gap-2 md:flex-row flex-col w-full">
            {/* Booking Status Chart */}
            <div className="bg-white relative flex-1 w-full">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {t('kpiDashboard.salonPerformance.treatmentStatus')}
              </h3>
              <div className="flex items-center justify-between border-b pb-2">
                <ResponsiveContainer width={160} height={160}>
                  <PieChart>
                    <Pie
                      data={bookingStatusDisplayData.map(({ label, value, colorHex, count }) => ({
                        name: label,
                        value: Math.max(0, Number(value) || 0),
                        fill: colorHex,
                        count: count || 0,
                      }))}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      dataKey="value"
                    >
                      {bookingStatusDisplayData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.colorHex} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name, props) => {
                        const data = props.payload;
                        console.log('Tooltip data:', data);
                        return [`${value}% (${data.count || 0})`, data.name];
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-2 text-xs flex-col">
                  {bookingStatusDisplayData.map(item => (
                    <div key={item.label} className="flex items-center gap-1">
                      <div
                        style={{
                          background: `${item.colorHex}`,
                        }}
                        className={`w-2 h-2 rounded-full`}
                      ></div>
                      <span className="text-gray-600">
                        {item.label} ({item.count || 0})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* cancel and cancel booking value  */}
            <div
              className={`flex flex-col gap-2 ${styleLayoutMiniCard} py-2 px-6 bg-[#FFFBFA] flex-1 w-full`}
            >
              {/* cancel data  */}
              <div className="flex flex-col justify-between h-full flex-1">
                <h3 className="text-base font-semibold text-gray-900">
                  {t('kpiDashboard.salonPerformance.cancelledBookings')}{' '}
                  {/* <InfoTooltip
                  content="Total number of bookings cancelled."
                  position="top"
                  enterTouchDelay={0}
                  leaveTouchDelay={3000}
                /> */}
                </h3>
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">
                    {t('kpiDashboard.salonPerformance.cancelledBookingsDescription')}
                  </p>
                  <div className="flex items-center gap-4">
                    <p className={`${styleValueMiniCard} !text-3xl font-medium`}>
                      {(() => {
                        // Cấu trúc mới: {change, percentageChange, trend}
                        const value = dataOverview.bookingCancel?.change || 0;
                        return value;
                      })()}
                    </p>
                    <div>
                      <span
                        className={`inline-flex items-center rounded-lg text-sm font-medium ${(dataOverview.bookingCancel?.percentageChange || 0) >= 0
                          ? 'text-green-700'
                          : 'text-red-700'
                          }`}
                      >
                        <svg
                          className={`w-3 h-3 mr-1 ${(dataOverview.bookingCancel?.percentageChange || 0) >= 0 ? 'rotate-180' : 'rotate-0'}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 14l-7 7m0 0l-7-7m7 7V3"
                          />
                        </svg>
                        {Math.abs(dataOverview.bookingCancel?.percentageChange || 0)}%
                      </span>
                      <span className="text-sm text-gray-600 ml-1">
                        {t('kpiDashboard.common.vsDays', { count: selectedDaysCount })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <hr />
              {/* cancel booking value  */}
              <div className="flex flex-col justify-between h-full flex-1">
                <h3 className="text-base font-semibold text-gray-900">
                  {t('kpiDashboard.salonPerformance.cancelledValue')}{' '}
                  {/* <InfoTooltip
                  content="Dollar value of cancelled bookings."
                  position="top"
                  enterTouchDelay={0}
                  leaveTouchDelay={3000}
                /> */}
                </h3>
                <div className="space-y-2">
                  <p>{t('kpiDashboard.salonPerformance.cancelledValueDescription')}</p>
                  <div className="flex items-center gap-4">
                    <p className={`${styleValueMiniCard} !text-3xl font-medium`}>
                      {(() => {
                        // Cấu trúc mới: {change, percentageChange, trend}
                        const value = dataOverview.bookingCancelValue?.change || 0;
                        return formatCurrency(value);
                      })()}
                    </p>
                    <div>
                      <span
                        className={`inline-flex items-center rounded-lg text-sm font-medium ${(dataOverview.bookingCancelValue?.percentageChange || 0) >= 0
                          ? 'text-green-700'
                          : 'text-red-700'
                          }`}
                      >
                        <svg
                          className={`w-3 h-3 mr-1 ${(dataOverview.bookingCancelValue?.percentageChange || 0) >= 0 ? 'rotate-180' : 'rotate-0'}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 14l-7 7m0 0l-7-7m7 7V3"
                          />
                        </svg>
                        {Math.abs(dataOverview.bookingCancelValue?.percentageChange || 0)}%
                      </span>
                      <span className="text-sm text-gray-600 ml-1">
                        {t('kpiDashboard.common.vsDays', { count: selectedDaysCount })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Row 2: Open Bookings Number + Open Bookings Value + Deposit Collected */}

      <div className="flex gap-6">
        <div className="min-h-[204px] flex lg:flex-row flex-col gap-6 w-full justify-between">
          {/* booking value  */}
          <div className="flex flex-1 flex-col lg:w-[65%] w-full h-full">
            <div className="flex items-center gap-2 px-3 py-2">
              <h2 className="text-xl font-bold text-gray-900">
                {t('kpiDashboard.salesPerformance.title')}
              </h2>
              <div className="font-medium text-xs border border-gray-200 rounded-full px-2 py-0.5">
                {t('kpiDashboard.common.inDays', { count: selectedDaysCount })}
              </div>
            </div>
            <div className="flex md:flex-row flex-col gap-6">
              <div className={`${styleLayoutMiniCard} md:max-w-[236px] max-w-full flex flex-col`}>
                <div className="flex items-center gap-3 mb-4">
                  <h3 className="text-gray-900 font-semibold">
                    {t('kpiDashboard.salesPerformance.openBookingsNumber')}{' '}
                    {/* <InfoTooltip
                      content="Number of treatments booked for future service."
                      position="top"
                      enterTouchDelay={0}
                      leaveTouchDelay={3000}
                    /> */}
                  </h3>
                </div>
                <div className="space-y-3 flex flex-1 flex-col justify-center">
                  <p className={`${styleValueMiniCard} text-4xl`}>
                    {(() => {
                      // Cấu trúc mới: {change, percentageChange, trend}
                      const value = dataOverview.totalBooking?.change || 0;
                      return value;
                    })()}
                  </p>
                  <div>
                    <span
                      className={`inline-flex items-center rounded-lg text-sm font-medium ${(dataOverview.totalBooking?.percentageChange || 0) >= 0
                        ? 'text-green-700'
                        : 'text-red-700'
                        }`}
                    >
                      <svg
                        className={`w-3 h-3 mr-1 ${(dataOverview.totalBooking?.percentageChange || 0) >= 0 ? 'rotate-180' : 'rotate-0'}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 14l-7 7m0 0l-7-7m7 7V3"
                        />
                      </svg>
                      {Math.abs(dataOverview.totalBooking?.percentageChange || 0)}%
                    </span>
                    <span className="text-sm text-gray-600 ml-1">
                      {t('kpiDashboard.common.vsDays', { count: selectedDaysCount })}
                    </span>
                  </div>
                </div>
              </div>
              <div
                className={`flex flex-1 sm:flex-row flex-col justify-around gap-5 ${styleLayoutMiniCard} py-2 px-5 !bg-[#F6FEF9] min-w-[40%]`}
              >
                {/* icon */}
                <div className={`max-w-[236px] flex flex-col py-3`}>
                  <div className="flex items-center gap-3 mb-4">
                    <h3 className="text-gray-900 font-semibold">
                      {t('kpiDashboard.salesPerformance.openBookingsValue')}{' '}
                      {/* <InfoTooltip
                      content="Number of treatments booked for future service."
                      position="top"
                      enterTouchDelay={0}
                      leaveTouchDelay={3000}
                    /> */}
                    </h3>
                  </div>
                  <div className="space-y-3 flex flex-1 flex-col justify-center">
                    <p className={`${styleValueMiniCard} text-4xl`}>
                      {(() => {
                        // Cấu trúc mới: {change, percentageChange, trend}
                        const value = dataOverview.bookingValue?.change || 0;
                        return formatCurrency(value);
                      })()}
                    </p>
                    <div>
                      <span
                        className={`inline-flex items-center rounded-lg text-sm font-medium ${(dataOverview.bookingValue?.percentageChange || 0) >= 0
                          ? 'text-green-700'
                          : 'text-red-700'
                          }`}
                      >
                        <svg
                          className={`w-3 h-3 mr-1 ${(dataOverview.bookingValue?.percentageChange || 0) >= 0 ? 'rotate-180' : 'rotate-0'}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 14l-7 7m0 0l-7-7m7 7V3"
                          />
                        </svg>
                        {Math.abs(dataOverview.bookingValue?.percentageChange || 0)}%
                      </span>
                      <span className="text-sm text-gray-600 ml-1">
                        {t('kpiDashboard.common.vsDays', { count: selectedDaysCount })}
                      </span>
                    </div>
                  </div>
                </div>
                {/* deposit  */}
                <div className="flex flex-col gap-2">
                  <div className="flex flex-col justify-between flex-1">
                    <h3 className="text-base text-gray-900">
                      {t('kpiDashboard.salesPerformance.depositCollected')}{' '}
                      {/* <InfoTooltip
                        content="Amount already paid upfront from bookings."
                        position="top"
                        enterTouchDelay={0}
                        leaveTouchDelay={3000}
                      /> */}
                    </h3>
                    <div className="space-y-2">
                      <p>{t('kpiDashboard.salesPerformance.depositCollectedDescription')}</p>
                      <div className="flex items-center gap-4">
                        <p className={`${styleValueMiniCard} !text-2xl font-medium`}>
                          {(() => {
                            // Cấu trúc mới: {change, percentageChange, trend}
                            const value = dataOverview.depositValue?.change || 0;
                            return formatCurrency(value);
                          })()}
                        </p>
                        <div className="flex items-center">
                          <span
                            className={`inline-flex items-center rounded-lg text-sm font-medium ${(dataOverview.depositValue?.percentageChange || 0) >= 0
                              ? 'text-green-700'
                              : 'text-red-700'
                              }`}
                          >
                            <svg
                              className={`w-3 h-3 mr-1 ${(dataOverview.depositValue?.percentageChange || 0) >= 0 ? 'rotate-180' : 'rotate-0'}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 14l-7 7m0 0l-7-7m7 7V3"
                              />
                            </svg>
                            {Math.abs(dataOverview.depositValue?.percentageChange || 0)}%
                          </span>
                          <span className="text-sm text-gray-600 ml-1">
                            {t('kpiDashboard.common.vsDays', { count: selectedDaysCount })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <hr />
                  {/* remaining  */}
                  <div className="flex flex-col justify-between flex-1">
                    <h3 className="text-base text-gray-900">
                      {t('kpiDashboard.salesPerformance.balanceDue')}{' '}
                      {/* <InfoTooltip
                        content="Amount still unpaid, to be collected later."
                        position="top"
                        enterTouchDelay={0}
                        leaveTouchDelay={3000}
                      /> */}
                    </h3>
                    <div className="space-y-2">
                      <p>{t('kpiDashboard.salesPerformance.balanceDueDescription')}</p>
                      <div className="flex items-center gap-4">
                        <p className={`${styleValueMiniCard} !text-2xl font-medium`}>
                          {(() => {
                            // Cấu trúc mới: {change, percentageChange, trend}
                            const value = dataOverview.remainingValue?.change || 0;
                            return formatCurrency(value);
                          })()}
                        </p>
                        <div className="flex items-center">
                          <span
                            className={`inline-flex items-center rounded-lg text-sm font-medium ${(dataOverview.remainingValue?.percentageChange || 0) >= 0
                              ? 'text-green-700'
                              : 'text-red-700'
                              }`}
                          >
                            <svg
                              className={`w-3 h-3 mr-1 ${(dataOverview.remainingValue?.percentageChange || 0) >= 0 ? 'rotate-180' : 'rotate-0'}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 14l-7 7m0 0l-7-7m7 7V3"
                              />
                            </svg>
                            {Math.abs(dataOverview.remainingValue?.percentageChange || 0)}%
                          </span>
                          <span className="text-sm text-gray-600 ml-1">
                            {t('kpiDashboard.common.vsDays', { count: selectedDaysCount })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:w-[35%] w-full h-full">
            <div className="flex items-center gap-2 px-3 py-2">
              <h2 className="text-xl font-bold text-gray-900">{t('kpiDashboard.others.title')}</h2>
              <div className="font-medium text-xs border border-gray-200 rounded-full px-2 py-0.5">
                {t('kpiDashboard.common.allTime')}
              </div>
            </div>
            <div className="flex sm:flex-row flex-col gap-6 flex-1">
              <div className={`${styleLayoutMiniCard} max-w-full flex flex-col flex-1`}>
                <div className="flex items-center gap-3 mb-4">
                  <h3 className="text-gray-900 font-semibold">
                    {t('kpiDashboard.others.unscheduledBookingsValue')}{' '}
                    {/* <InfoTooltip
                      content="Number of treatments booked for future service."
                      position="top"
                      enterTouchDelay={0}
                      leaveTouchDelay={3000}
                    /> */}
                  </h3>
                </div>
                <div className="space-y-3 flex flex-1 flex-col justify-center">
                  <p className={`${styleValueMiniCard} text-5xl text-center`}>
                    {(() => {
                      const value = dataOverview.unscheduled?.unscheduledValue || 0;
                      return formatCurrency(value);
                    })()}
                  </p>
                </div>
              </div>
              <div className={`${styleLayoutMiniCard} max-w-full flex flex-1 flex-col`}>
                <div className="flex items-center gap-3 mb-4">
                  <h3 className="text-gray-900 font-semibold">
                    {t('kpiDashboard.others.totalUnscheduledBookings')}{' '}
                    {/* <InfoTooltip
                      content="Number of treatments booked for future service."
                      position="top"
                      enterTouchDelay={0}
                      leaveTouchDelay={3000}
                    /> */}
                  </h3>
                </div>
                <div className="space-y-3 flex flex-1 flex-col justify-center">
                  <p className={`${styleValueMiniCard} text-5xl text-center`}>
                    {(() => {
                      const value = dataOverview.unscheduled?.unscheduledCount || 0;
                      return value;
                    })()}
                  </p>
                </div>
              </div>
            </div>
          </div>
          {/* total treatment  */}
          {/* completed kpi  */}
          {/* <div className={styleLayoutMiniCard}>
                    <div className="flex items-center gap-3 mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">Completed KPI</h3>
                    </div>
                    <div className="space-y-2">
                      <p className={styleValueMiniCard}>
                        {(() => {
                          // Tạm thời sử dụng giá trị mẫu vì chưa có API completedKpi
                          const value = dataOverview.completedKpi?.change || 85; // Fallback value
                          return `${value}%`;
                        })()}
                      </p>
                      <div>
                        <span
                          className={`inline-flex items-center rounded-lg text-sm font-medium ${(dataOverview.completedKpi?.percentageChange || 5) >= 0
                            ? 'text-green-700'
                            : 'text-red-700'
                            }`}
                        >
                          <svg
                            className={`w-3 h-3 mr-1 ${(dataOverview.completedKpi?.percentageChange || 5) >= 0 ? 'rotate-180' : 'rotate-0'}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 14l-7 7m0 0l-7-7m7 7V3"
                            />
                          </svg>
                          {Math.abs(dataOverview.completedKpi?.percentageChange || 5)}%
                        </span>
                        <span className="text-sm text-gray-600 ml-1">vs previous period</span>
                      </div>
                    </div>
                  </div> */}
        </div>

        {/* deposit and remaining */}

        {/* refund and booking refund value  */}
        {/* <div
                  className={`flex justify-around gap-5 min-h-[166px] ${styleLayoutMiniCard} py-2 px-6 bg-[#FEFDF0]`}
                >
                  <div>
                    <svg
                      width="40"
                      height="40"
                      viewBox="0 0 40 40"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M0 20C0 8.95431 8.95431 0 20 0C31.0457 0 40 8.95431 40 20C40 31.0457 31.0457 40 20 40C8.95431 40 0 31.0457 0 20Z"
                        fill="#FEF0C7"
                      />
                      <path
                        d="M23.3334 25L25.8334 22.5M25.8334 22.5L28.3334 25M25.8334 22.5V27.5M28.3334 18.3334H11.6667M28.3334 20V16.8334C28.3334 15.8999 28.3334 15.4332 28.1517 15.0767C27.9919 14.7631 27.7369 14.5081 27.4233 14.3483C27.0668 14.1667 26.6001 14.1667 25.6667 14.1667H14.3334C13.3999 14.1667 12.9332 14.1667 12.5767 14.3483C12.2631 14.5081 12.0081 14.7631 11.8483 15.0767C11.6667 15.4332 11.6667 15.8999 11.6667 16.8334V23.1667C11.6667 24.1001 11.6667 24.5668 11.8483 24.9233C12.0081 25.2369 12.2631 25.4919 12.5767 25.6517C12.9332 25.8334 13.3999 25.8334 14.3334 25.8334H20"
                        stroke="#F79009"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div className="flex flex-col justify-between h-full flex-1">
                    <h3 className="text-base font-semibold text-gray-900">Refund</h3>
                    <div className="space-y-2">
                      <p>All refunded bookings</p>
                      <p className={`${styleValueMiniCard} !text-3xl font-medium`}>
                        {(() => {
                          // Tạm thời sử dụng giá trị mẫu vì chưa có API refund
                          const value = dataOverview.refund?.change || 0;
                          return value;
                        })()}
                      </p>
                    </div>
                    <div>
                      <span
                        className={`inline-flex items-center rounded-lg text-sm font-medium ${(dataOverview.refund?.percentageChange || 0) >= 0
                          ? 'text-green-700'
                          : 'text-red-700'
                          }`}
                      >
                        <svg
                          className={`w-3 h-3 mr-1 ${(dataOverview.refund?.percentageChange || 0) >= 0 ? 'rotate-180' : 'rotate-0'}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 14l-7 7m0 0l-7-7m7 7V3"
                          />
                        </svg>
                        {Math.abs(dataOverview.refund?.percentageChange || 0)}%
                      </span>
                      <span className="text-sm text-gray-600 ml-1">vs previous period</span>
                    </div>
                  </div>
                  <div className="flex flex-col justify-between h-full flex-1">
                    <h3 className="text-base font-semibold text-gray-900">Booking Refund Value</h3>
                    <div className="space-y-2">
                      <p>Refunded money
                      </p>
                      <p className={`${styleValueMiniCard} !text-3xl font-medium`}>
                        {(() => {
                          // Tạm thời sử dụng giá trị mẫu vì chưa có API bookingRefund
                          const value = dataOverview.bookingRefund?.change || 0;
                          return formatCurrency(value);
                        })()}
                      </p>
                    </div>
                    <div>
                      <span
                        className={`inline-flex items-center rounded-lg text-sm font-medium ${(dataOverview.bookingRefund?.percentageChange || 0) >= 0
                          ? 'text-green-700'
                          : 'text-red-700'
                          }`}
                      >
                        <svg
                          className={`w-3 h-3 mr-1 ${(dataOverview.bookingRefund?.percentageChange || 0) >= 0 ? 'rotate-180' : 'rotate-0'}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 14l-7 7m0 0l-7-7m7 7V3"
                          />
                        </svg>
                        {Math.abs(dataOverview.bookingRefund?.percentageChange || 0)}%
                      </span>
                      <span className="text-sm text-gray-600 ml-1">vs previous period</span>
                    </div>
                  </div>
                </div> */}
      </div>
    </div>
  );
}