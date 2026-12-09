import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import Container from '../../components/Container/Container';
import Overview from './Children/Overview';
import BusinessAnalyst from './Children/BusinessAnalyst';

export default function KPIDashboard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Determine active tab based on pathname
  const activeTab = useMemo(() => {
    // Check if pathname includes business-analytics
    if (pathname.includes('/business-analytics')) {
      return 'business-analytics';
    }
    // Default to overview for /tools/kpi-dashboard
    return 'overview';
  }, [pathname]);
  // Shared calendar state
  const computeRangeFromDays = daysString => {
    const daysNumber = Number(daysString);
    const to = new Date();
    const from = new Date(to.getTime() - (daysNumber - 1) * 24 * 60 * 60 * 1000);
    return { from, to };
  };
  const [selectedTimeFilter, setSelectedTimeFilter] = useState('7');
  const [queryRange, setQueryRange] = useState(() => computeRangeFromDays('7'));
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarRanges, setCalendarRanges] = useState([
    { startDate: queryRange.from, endDate: queryRange.to, key: 'selection' },
  ]);
  const pendingSelectionRef = useRef(null);

  const selectedDaysCount = useMemo(() => {
    const { from, to } = queryRange || {};
    if (!from || !to) return 0;
    const start = dayjs(from).startOf('day');
    const end = dayjs(to).startOf('day');
    return end.diff(start, 'day') + 1;
  }, [queryRange]);

  const handleTimeFilterChange = filter => {
    setSelectedTimeFilter(filter);
    const newRange = computeRangeFromDays(filter);
    setQueryRange(newRange);
    setCalendarRanges([{ startDate: newRange.from, endDate: newRange.to, key: 'selection' }]);
  };

  const handleTabChange = tabName => {
    if (tabName === 'overview') {
      navigate('/tools/kpi-dashboard');
    } else if (tabName === 'business-analytics') {
      navigate('/tools/kpi-dashboard/business-analytics');
    }
  };

  return (
    <Container
      maxWidth="100% !important"
      sx={{
        p: '0 !important',
      }}
    >
      <div className="space-y-6">
        {/* Tab Navigation */}
        {/* <div className="flex">
          <div className="inline-flex items-center gap-1 p-1 bg-gray-50 border border-gray-200 rounded-lg">
            <button
              type="button"
              onClick={() => handleTabChange('overview')}
              className={`px-3 py-2 text-sm font-semibold rounded-md transition-all duration-200 ${
                activeTab === 'overview'
                  ? 'bg-white text-gray-700 shadow-sm border border-gray-200'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              aria-label="Overview tab"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleTabChange('overview');
                }
              }}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('business-analytics')}
              className={`px-3 py-2 text-sm font-semibold rounded-md transition-all duration-200 ${
                activeTab === 'business-analytics'
                  ? 'bg-white text-gray-700 shadow-sm border border-gray-200'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              aria-label="Business analytics tab"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleTabChange('business-analytics');
                }
              }}
            >
              Business analytics
            </button>
          </div>
        </div> */}

        {/* Tab Content */}
        <div className="mt-8">
          {activeTab === 'overview' && (
            <Overview
              queryRange={queryRange}
              setQueryRange={setQueryRange}
              selectedTimeFilter={selectedTimeFilter}
              setSelectedTimeFilter={setSelectedTimeFilter}
              isCalendarOpen={isCalendarOpen}
              setIsCalendarOpen={setIsCalendarOpen}
              calendarRanges={calendarRanges}
              setCalendarRanges={setCalendarRanges}
              pendingSelectionRef={pendingSelectionRef}
              selectedDaysCount={selectedDaysCount}
              handleTimeFilterChange={handleTimeFilterChange}
            />
          )}

          {activeTab === 'business-analytics' && (
            <BusinessAnalyst
              queryRange={queryRange}
              setQueryRange={setQueryRange}
              selectedTimeFilter={selectedTimeFilter}
              setSelectedTimeFilter={setSelectedTimeFilter}
              isCalendarOpen={isCalendarOpen}
              setIsCalendarOpen={setIsCalendarOpen}
              calendarRanges={calendarRanges}
              setCalendarRanges={setCalendarRanges}
              pendingSelectionRef={pendingSelectionRef}
              selectedDaysCount={selectedDaysCount}
              handleTimeFilterChange={handleTimeFilterChange}
            />
          )}
        </div>
      </div>
    </Container>
  );
}
