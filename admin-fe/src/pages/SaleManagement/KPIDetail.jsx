import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation as useRRLocation, useParams } from 'react-router-dom';
import { DateRange } from 'react-date-range';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import dayjs from 'dayjs';
import Container from '../../components/Container/Container';
import { DataGrid } from '@mui/x-data-grid';
import { SaleManagementServices } from '../../services/SaleManagement.services';
import { useTenant } from '../../context/TenantContext';
import { useLocation } from '../../context/LocationContext';
import formatCurrency from '../../utils/formatCurrency';
import { useNotification } from '../../context/NotificationContext';

const computeRangeFromDays = daysString => {
  const daysNumber = Number(daysString);
  const to = new Date();
  const from = new Date(to.getTime() - (daysNumber - 1) * 24 * 60 * 60 * 1000);
  return { from, to };
};

export default function KPIDetail() {
  const { pathname } = useRRLocation();
  const { tenantId } = useTenant();
  const { notification } = useNotification();
  // Calendar state
  const [queryRange, setQueryRange] = useState(() => computeRangeFromDays('7'));
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarRanges, setCalendarRanges] = useState([
    { startDate: queryRange.from, endDate: queryRange.to, key: 'selection' },
  ]);
  const pendingSelectionRef = useRef(null);

  // Data state
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Search and pagination
  const [searchText, setSearchText] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRows, setTotalRows] = useState(0);

  const calendarWrapperRef = useRef(null);

  // Fetch data based on section
  const fetchData = async () => {
    if (!tenantId || !queryRange.from || !queryRange.to) return;

    setLoading(true);
    setError(null);

    try {
      const query = {
        from: dayjs(queryRange.from).format('YYYY-MM-DD'),
        to: dayjs(queryRange.to).format('YYYY-MM-DD'),
        page: currentPage,
        limit: pageSize,
        keyword: getSectionTitle(),
      };
      const response = await SaleManagementServices.getDataDashboardDetail(query);
      // Pick the correct section from payload (handle both data.data and data.data.data)
      const sectionKey = getSectionTitle();
      const payloadRoot = response?.data?.data?.data || response?.data?.data;
      const picked =
        payloadRoot && sectionKey && payloadRoot[sectionKey]
          ? payloadRoot[sectionKey]
          : payloadRoot;
      setData(picked || null);
      const total = picked && typeof picked.total === 'number' ? picked.total : 0;
      setTotalRows(total);
    } catch (err) {
      setError(err.message || 'Có lỗi xảy ra khi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when dependencies change
  useEffect(() => {
    fetchData();
  }, [pathname, queryRange, currentPage, pageSize, tenantId]);

  // Handle click outside calendar
  useEffect(() => {
    const handleClickOutside = event => {
      if (calendarWrapperRef.current && !calendarWrapperRef.current.contains(event.target)) {
        setIsCalendarOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get section title
  const getSectionTitle = () => {
    switch (pathname) {
      case '/tools/kpi-dashboard/business-analytics/revenue-staff':
        return 'revenueByStaff';
      case '/tools/kpi-dashboard/business-analytics/staff-performance':
        return 'staffPerformance';
      case '/tools/kpi-dashboard/business-analytics/location-performance':
        return 'locationPerformance';
      case '/tools/kpi-dashboard/business-analytics/top-trending':
        return 'topTrendingServices';
      default:
        return 'KPI Detail';
    }
  };

  // Get search placeholder
  const getSearchPlaceholder = () => {
    switch (pathname) {
      case '/tools/kpi-dashboard/business-analytics/revenue-staff':
        return 'Revenue by staff';
      case '/tools/kpi-dashboard/business-analytics/staff-performance':
        return 'Search by sale name';
      case '/tools/kpi-dashboard/business-analytics/location-performance':
        return 'Search by location name';
      case '/tools/kpi-dashboard/business-analytics/top-trending':
        return 'Search by service name';
      default:
        return 'Search...';
    }
  };

  // Render table content based on section using MUI DataGrid
  const renderTable = () => {
    const sectionKey = getSectionTitle();
    // Normalize rows: accept array at data, data.data, or root array
    const rawRowsCandidate =
      (data && Array.isArray(data) && data) ||
      (data?.data && Array.isArray(data.data) && data.data) ||
      [];
    const rawRows = rawRowsCandidate;

    const currencyValueFormatter = params => formatCurrency(params || 0);
    const percentRenderCell = params => {

      return (
        <span className={Number(params.value) >= 0 ? 'text-green-600' : 'text-red-600'}>
          {Number(params.value) >= 0 ? '+' : ''}
          {params.value || 0}%
        </span>
      );
    };

    let columns = [];
    let rows = [];

    switch (sectionKey) {
      case 'revenueByStaff':
        columns = [
          {
            field: 'saleName',
            headerName: 'Sale name',
            flex: 1,
            minWidth: 160,
            sortable: false,
            renderCell: params => {
              const name = String(params.value || '');
              const initial = (name.trim().charAt(0) || 'N').toUpperCase();
              return (
                <div className="flex items-center gap-3 p-2">
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-semibold text-orange-600">{initial}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{name || 'N/A'}</span>
                </div>
              );
            },
          },
          {
            field: 'totalRevenue',
            headerName: 'Total revenue',
            flex: 0.6,
            minWidth: 150,
            valueFormatter: currencyValueFormatter,
            sortable: false,
          },
          {
            field: 'deposit',
            headerName: 'Deposits',
            flex: 0.5,
            minWidth: 120,
            valueFormatter: currencyValueFormatter,
            sortable: false,
          },
        ];
        rows = rawRows.map((r, i) => ({ id: r.staffId || i, ...r }));
        break;
      case 'staffPerformance':
        columns = [
          {
            field: 'saleName',
            headerName: 'Sale name',
            flex: 1,
            minWidth: 160,
            sortable: false,
            renderCell: params => {
              const name = String(params.value || '');
              const initial = (name.trim().charAt(0) || 'N').toUpperCase();
              return (
                <div className="flex items-center gap-3 p-2">
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-semibold text-orange-600">{initial}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{name || 'N/A'}</span>
                </div>
              );
            },
          },
          {
            field: 'bookingValue',
            headerName: 'Booking value',
            flex: 0.6,
            minWidth: 150,
            valueFormatter: currencyValueFormatter,
            sortable: false,
          },
          {
            field: 'bookings',
            headerName: 'Bookings',
            flex: 0.4,
            minWidth: 110,
            type: 'number',
            sortable: false,
          },
          {
            field: 'refund',
            headerName: 'Refund',
            flex: 0.5,
            minWidth: 120,
            valueFormatter: currencyValueFormatter,
            sortable: false,
          },
          {
            field: 'aov',
            headerName: 'AOV',
            flex: 0.5,
            minWidth: 120,
            valueFormatter: currencyValueFormatter,
            sortable: false,
          },
        ];
        rows = rawRows.map((r, i) => ({ id: r.staffId || i, ...r }));
        break;
      case 'locationPerformance':
        columns = [
          {
            field: 'locationName',
            headerName: 'Location',
            flex: 1,
            minWidth: 160,
            sortable: false,
            renderCell: params => {
              const name = String(params.value || '');
              const initial = (name.trim().charAt(0) || 'N').toUpperCase();
              return (
                <div className="flex items-center gap-3 p-2">
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-semibold text-orange-600">{initial}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{name}</span>
                </div>
              );
            },
          },
          {
            field: 'totalBookingValue',
            headerName: 'Total booking value',
            flex: 0.6,
            minWidth: 160,
            valueFormatter: currencyValueFormatter,
            sortable: false,
          },
          {
            field: 'bookings',
            headerName: 'Bookings',
            flex: 0.4,
            minWidth: 110,
            type: 'number',
            sortable: false,
          },
          {
            field: 'aov',
            headerName: 'AOV',
            flex: 0.5,
            minWidth: 120,
            valueFormatter: currencyValueFormatter,
            sortable: false,
          },
        ];
        rows = rawRows.map((r, i) => ({ id: r.locationId || i, ...r }));
        break;
      case 'topTrendingServices':
        columns = [
          {
            field: 'serviceName',
            headerName: 'Service name',
            flex: 1,
            minWidth: 180,
            sortable: false,
          },
          {
            field: 'currentCount',
            headerName: 'Booking count',
            flex: 0.5,
            minWidth: 140,
            type: 'number',
            sortable: false,
          },
          {
            field: 'percentChange',
            headerName: '% Change',
            flex: 0.4,
            minWidth: 120,
            renderCell: percentRenderCell,
            sortable: false,
          },
        ];
        rows = rawRows.map((r, i) => ({ id: r.serviceId || i, ...r }));
        break;
      default:
        return null;
    }

    // Apply client-side search filter by section
    const q = (searchText || '').trim().toLowerCase();
    let filteredRows = rows;
    if (q) {
      if (sectionKey === 'topTrendingServices') {
        filteredRows = rows.filter(r =>
          String(r.serviceName || '')
            .toLowerCase()
            .includes(q)
        );
      } else if (sectionKey === 'locationPerformance') {
        filteredRows = rows.filter(r =>
          String(r.locationName || '')
            .toLowerCase()
            .includes(q)
        );
      } else {
        filteredRows = rows.filter(r =>
          String(r.saleName || '')
            .toLowerCase()
            .includes(q)
        );
      }
    }

    return (
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-2" style={{ height: 520 }}>
          <DataGrid
            disableRowSelectionOnClick
            disableColumnMenu
            rows={filteredRows}
            columns={columns}
            paginationMode="client"
            rowCount={filteredRows.length}
            paginationModel={{ page: Math.max(0, (currentPage || 1) - 1), pageSize }}
            onPaginationModelChange={({ page, pageSize: newSize }) => {
              if (typeof newSize === 'number' && newSize !== pageSize) setPageSize(newSize);
              if (typeof page === 'number') setCurrentPage(page + 1);
            }}
            pageSizeOptions={[5, 10, 25, 50]}
            loading={loading}
          />
        </div>
      </div>
    );
  };

  return (
    <Container
      maxWidth="1392px !important"
      sx={{
        p: '0 !important',
      }}
    >
      <div className="space-y-6">
        {/* Search and Export Section */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between gap-4">
            {/* Search */}
            <div className="flex-1 max-w-md">
              <input
                type="text"
                placeholder={getSearchPlaceholder()}
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg"
              />
            </div>

            <div className="flex items-center gap-4">
              {/* Date Picker */}
              <div className="flex items-center gap-4">
                <div ref={calendarWrapperRef} className="relative">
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
                    <div className="absolute z-50 top-full right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg">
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
                              setQueryRange({ from: sel.startDate, to: sel.endDate });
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

              {/* Export Button */}
              <button
                type="button"
                onClick={async () => {
                  try {
                    const query = {
                      from: dayjs(queryRange.from).format('YYYY-MM-DD'),
                      to: dayjs(queryRange.to).format('YYYY-MM-DD'),
                      page: currentPage,
                      limit: pageSize,
                      keyword: getSectionTitle(),
                    };
                    const res = await SaleManagementServices.exportBusinesssAnalytics(query);
                    if (res.data.message === 'Không có dữ liệu để export') {
                      notification({
                        message: 'No data to export',
                        severity: 'error',
                      });
                      return;
                    }
                    const a = document.createElement('a');
                    a.href = res.data.url;
                    a.download = 'booking_id_list.xlsx';
                    a.click();
                    // remove tag a after user click
                    a.remove();
                  } catch (e) {
                    console.error('Export failed', e);
                  }
                }}
                className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
              >
                Export file
              </button>
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white rounded-lg border border-gray-200">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
              <p className="mt-2 text-gray-500">Đang tải dữ liệu...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-red-500">{error}</p>
              <button
                onClick={fetchData}
                className="mt-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
              >
                Thử lại
              </button>
            </div>
          ) : (
            <div className="p-6">{renderTable()}</div>
          )}
        </div>
      </div>
    </Container>
  );
}
