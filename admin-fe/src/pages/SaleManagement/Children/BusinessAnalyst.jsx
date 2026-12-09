import { useEffect, useState, useRef } from 'react';
import { DateRange } from 'react-date-range';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import dayjs from 'dayjs';
import { SaleManagementServices } from '../../../services/SaleManagement.services';
import { useTenant } from '../../../context/TenantContext';
import formatCurrency from '../../../utils/formatCurrency';
import { useNavigate } from 'react-router-dom';

export default function BusinessAnalyst(props) {
  const {
    queryRange,
    setQueryRange,
    setSelectedTimeFilter,
    isCalendarOpen,
    setIsCalendarOpen,
    calendarRanges,
    setCalendarRanges,
    pendingSelectionRef,
  } = props;
  const { tenant, tenantId } = useTenant();
  const navigate = useNavigate();
  const [dataBussinessAnalytics, setDataBussinessAnalytics] = useState({
    revenueByStaff: { data: [] },
    staffPerformance: { data: [] },
    locationPerformance: { data: [] },
    topTrendingServices: { data: [] },
  });

  // Calendar state lifted to parent via props
  useEffect(() => {
    const from = dayjs(queryRange.from).format('YYYY-MM-DD');
    const to = dayjs(queryRange.to).format('YYYY-MM-DD');
    SaleManagementServices.getDataDashboardDetail({
      from,
      to,
    }).then(res => {
      setDataBussinessAnalytics(res.data.data.data);
    });
  }, [queryRange, tenantId]);
  return (
    <div className="space-y-6">
      {/* BA Header Section */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="flex items-center gap-2 p-6">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-orange-100 to-orange-200 border border-gray-200 flex items-center justify-center">
              {/* <span className="text-orange-600 text-lg font-bold">ED</span> */}
              <img src={tenant?.logo} alt="" />
            </div>

            {/* Salon Info */}
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold text-gray-900">{tenant?.name}</h2>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600"
                aria-label="Dropdown"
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
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Date Picker */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsCalendarOpen(prev => !prev)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') setIsCalendarOpen(prev => !prev);
                }}
                tabIndex={0}
                className="px-3 py-2 bg-white text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
                aria-label="Calendar"
              >
                <div className="flex items-center gap-2">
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
                      stroke="#f97316"
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <span className="text-sm font-medium text-gray-900">
                    {dayjs(queryRange.from).format('MMM D, YYYY')} –{' '}
                    {dayjs(queryRange.to).format('MMM D, YYYY')}
                  </span>
                </div>
              </button>
              {isCalendarOpen && (
                <div className="absolute z-50 top-full left-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg">
                  <DateRange
                    ranges={calendarRanges}
                    onChange={item => {
                      const selection = item.selection;
                      pendingSelectionRef.current = selection;
                      setCalendarRanges([selection]);
                    }}
                    onRangeFocusChange={focusedRange => {
                      const [, rangePart] = focusedRange || [];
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
                    months={2}
                    direction="horizontal"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-gray-200 mx-6"></div>
      </div>

      {/* BA Content Section */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Revenue by Staff */}
        <div className="xl:col-span-2 bg-gray-50 rounded-2xl border border-gray-200">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-yellow-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Revenue by staff</h3>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="grid grid-cols-3 text-xs font-semibold text-gray-600 bg-gray-50 border-b border-gray-200">
                <div className="p-3 text-left">Sale name</div>
                <div className="p-3 text-center">Total revenue</div>
                <div className="p-3 text-center">Deposits</div>
              </div>

              <div className="divide-y divide-gray-200">
                {dataBussinessAnalytics.revenueByStaff?.data?.slice(0, 3).map(staff => (
                  <div key={staff.staffId} className="grid grid-cols-3 items-center">
                    <div className="flex items-center gap-3 p-4">
                      <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-semibold text-orange-600">
                          {staff.saleName
                            .split(' ')
                            .map(n => n[0])
                            .join('')
                            .toUpperCase()}
                        </span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">{staff.saleName}</span>
                    </div>
                    <div className="p-4 text-center">
                      <span className="text-sm text-gray-900">
                        {formatCurrency(staff.totalRevenue)}
                      </span>
                    </div>
                    <div className="p-4 text-center">
                      <span className="text-sm text-gray-900">{formatCurrency(staff.deposit)}</span>
                    </div>
                  </div>
                ))}

                {(!dataBussinessAnalytics.revenueByStaff?.data ||
                  dataBussinessAnalytics.revenueByStaff.data.length === 0) && (
                    <div className="p-4 text-center text-gray-500">No data available</div>
                  )}
              </div>

              <div className="p-4 border-t border-gray-200">
                <button
                  type="button"
                  className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mx-auto"
                  aria-label="See more"
                  onClick={() => {
                    navigate('/tools/kpi-dashboard/business-analytics/revenue-staff');
                  }}
                >
                  See more
                  <svg
                    className="w-4 h-4"
                    fill="#f97316"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      stroke="#f97316"
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Staff Performance */}
        <div className="xl:col-span-3 bg-gray-50 rounded-2xl border border-gray-200">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-orange-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Staff performance</h3>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="grid grid-cols-5 text-xs font-semibold text-gray-600 bg-gray-50 border-b border-gray-200">
                <div className="p-3 text-left">Sale name</div>
                <div className="p-3 text-center">Booking value</div>
                <div className="p-3 text-center">Bookings</div>
                <div className="p-3 text-center">Refund</div>
                <div className="p-3 text-center">AOV</div>
              </div>

              <div className="divide-y divide-gray-200">
                {dataBussinessAnalytics.staffPerformance?.data?.slice(0, 3).map((staff, index) => (
                  <div key={staff.staffId || index} className="grid grid-cols-5 items-center">
                    <div className="flex items-center gap-3 p-4">
                      <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-semibold text-orange-600">
                          {staff.saleName
                            ? staff.saleName
                              .split(' ')
                              .map(n => n[0])
                              .join('')
                              .toUpperCase()
                            : 'N/A'}
                        </span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">
                        {staff.saleName || 'N/A'}
                      </span>
                    </div>
                    <div className="p-4 text-center">
                      <span className="text-sm text-gray-900">
                        {formatCurrency(staff.bookingValue || 0)}
                      </span>
                    </div>
                    <div className="p-4 text-center">
                      <span className="text-sm text-gray-900">{staff.bookings || 0}</span>
                    </div>
                    <div className="p-4 text-center">
                      <span className="text-sm text-gray-900">
                        {formatCurrency(staff.refund || 0)}
                      </span>
                    </div>
                    <div className="p-4 text-center">
                      <span className="text-sm text-gray-900">
                        {formatCurrency(staff.aov || 0)}
                      </span>
                    </div>
                  </div>
                ))}

                {(!dataBussinessAnalytics.staffPerformance?.data ||
                  dataBussinessAnalytics.staffPerformance.data.length === 0) && (
                    <div className="p-8 text-center text-gray-500">
                      <div className="text-sm">No staff performance data available</div>
                      <div className="text-xs mt-1">Data will appear here when available</div>
                    </div>
                  )}
              </div>

              <div className="p-4 border-t border-gray-200">
                <button
                  type="button"
                  className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mx-auto"
                  aria-label="See more"
                  onClick={() => {
                    navigate('/tools/kpi-dashboard/business-analytics/staff-performance');
                  }}
                >
                  See more
                  <svg
                    className="w-4 h-4"
                    fill="#f97316"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      stroke="#f97316"
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Top Trending Services */}
        <div className="xl:col-span-2 bg-gray-50 rounded-2xl border border-gray-200">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Top trending services</h3>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="grid grid-cols-3 text-xs font-semibold text-gray-600 bg-gray-50 border-b border-gray-200">
                <div className="p-3 text-left">Service name</div>
                <div className="p-3 text-center">Booking count</div>
                <div className="p-3 text-center">% Change</div>
              </div>

              <div className="divide-y divide-gray-200">
                {dataBussinessAnalytics.topTrendingServices?.data
                  ?.slice(0, 5)
                  .map((service, index) => (
                    <div key={service.serviceId} className="grid grid-cols-3 items-center">
                      <div className="p-4">
                        <span className="text-sm font-medium text-gray-900">
                          {service.serviceName}
                        </span>
                      </div>
                      <div className="p-4 text-center">
                        <span className="text-sm text-gray-900">{service.currentCount}</span>
                      </div>
                      <div className="p-4 text-center">
                        <span
                          className={`text-sm ${service.percentChange >= 0 ? 'text-green-600' : 'text-red-600'}`}
                        >
                          {service.percentChange >= 0 ? '+' : ''}
                          {service.percentChange}%
                        </span>
                      </div>
                    </div>
                  ))}

                {(!dataBussinessAnalytics.topTrendingServices?.data ||
                  dataBussinessAnalytics.topTrendingServices.data.length === 0) && (
                    <div className="p-4 text-center text-gray-500">
                      No trending services data available
                    </div>
                  )}
              </div>

              <div className="p-4 border-t border-gray-200">
                <button
                  type="button"
                  className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mx-auto"
                  aria-label="See more"
                  onClick={() => {
                    navigate('/tools/kpi-dashboard/business-analytics/top-trending');
                  }}
                >
                  See more
                  <svg
                    className="w-4 h-4"
                    fill="#f97316"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      stroke="#f97316"
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Location Performance */}
        <div className="xl:col-span-3 bg-gray-50 rounded-2xl border border-gray-200">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Location performance</h3>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="grid grid-cols-4 text-xs font-semibold text-gray-600 bg-gray-50 border-b border-gray-200">
                <div className="p-3 text-left">Location</div>
                <div className="p-3 text-center">Total booking value</div>
                <div className="p-3 text-center">Bookings</div>
                <div className="p-3 text-center">AOV</div>
              </div>

              <div className="divide-y divide-gray-200">
                {dataBussinessAnalytics.locationPerformance?.data
                  ?.slice(0, 5)
                  .map((location, index) => (
                    <div key={location.locationId} className="grid grid-cols-4 items-center">
                      <div className="flex items-center gap-3 p-4">
                        <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                          <span className="text-xs font-semibold text-orange-600">
                            {String.fromCharCode(65 + index)}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-gray-900">
                          {location.locationName}
                        </span>
                      </div>
                      <div className="p-4 text-center">
                        <span className="text-sm text-gray-900">
                          {formatCurrency(location.totalBookingValue)}
                        </span>
                      </div>
                      <div className="p-4 text-center">
                        <span className="text-sm text-gray-900">{location.bookings}</span>
                      </div>
                      <div className="p-4 text-center">
                        <span className="text-sm text-gray-900">
                          {formatCurrency(location.aov)}
                        </span>
                      </div>
                    </div>
                  ))}

                {(!dataBussinessAnalytics.locationPerformance?.data ||
                  dataBussinessAnalytics.locationPerformance.data.length === 0) && (
                    <div className="p-4 text-center text-gray-500">
                      No location performance data available
                    </div>
                  )}
              </div>

              <div className="p-4 border-t border-gray-200">
                <button
                  type="button"
                  className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mx-auto"
                  aria-label="See more"
                  onClick={() => {
                    navigate('/tools/kpi-dashboard/business-analytics/location-performance');
                  }}
                >
                  See more
                  <svg
                    className="w-4 h-4"
                    fill="#f97316"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      stroke="#f97316"
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
