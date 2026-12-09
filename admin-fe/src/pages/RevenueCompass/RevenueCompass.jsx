import { useState, useEffect, useMemo } from 'react';
import { useTitle } from '../../hooks';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid2 as Grid,
  LinearProgress,
} from '@mui/material';
import { httpClient } from '../../utils/settings';
import { commonSettings, TENANT } from '../../utils/settings';
import { LocationServices } from '../../services';
import { isEmpty, get, debounce } from 'lodash';
import formatCurrency from '../../utils/formatCurrency';
import { MONTH_NAMES } from '../../constants/month';
import { useTenant } from '../../context/TenantContext';
import moment from 'moment';
import { useLocation } from '../../context/LocationContext';
import Container from '../../components/Container/Container';
import { LineChart } from '@mui/x-charts/LineChart';

export default function RevenueCompass() {
  useTitle('Salon Revenue Compass');

  // 0. Lấy tenant từ storage

  const { tenantId } = useTenant();
  // 1. State
  // const [locations, setLocations] = useState([]);
  const { locations } = useLocation();
  const [selectedLocation, setSelectedLocation] = useState('');

  // Khi danh sách locations thay đổi, nếu selectedLocation chưa có thì set giá trị đầu tiên
  useEffect(() => {
    if (locations && locations.length > 0 && !selectedLocation) {
      setSelectedLocation(locations[0].id);
    }
  }, [locations, selectedLocation]);

  const [monthly, setMonthly] = useState(Array(12).fill(''));

  // Thêm state cho năm
  const currentYear = moment().year();
  const [year, setYear] = useState(currentYear);

  // Tạo mảng năm từ 2010 đến năm hiện tại + 5
  const yearOptions = Array.from({ length: moment().year() - 2010 + 6 }, (_, i) => 2010 + i);

  // 3. Fetch existing monthly targets khi tenantId hoặc selectedLocation thay đổi
  useEffect(() => {
    if (!tenantId || !selectedLocation) return;
    httpClient
      .get('/api/targets/monthly', {
        params: {
          tenant_id: tenantId,
          location_id: selectedLocation,
          year: year,
        },
      })
      .then(res => {
        const arr = Array(12).fill('');
        res.data.monthly?.forEach(m => {
          arr[m.month - 1] = String(Number(m.target_amount));
        });
        setMonthly(arr);
      })
      .catch(console.error);
  }, [tenantId, selectedLocation, year]);

  // 4. Debounced save (update/create) cũng dùng tenantId & selectedLocation
  const saveTarget = useMemo(() => {
    return debounce(
      async (index, value) => {
        try {
          const payload = {
            tenant_id: tenantId,
            location_id: selectedLocation,
            year: year,
            month: index + 1,
            target_amount: value,
          };
          const res = await httpClient.post('/api/targets/updateMonthlyTarget', payload);

          if (res?.data?.data?.error) {
            await httpClient.post('/api/targets/monthly', payload);
          }
        } catch (err) {
          console.error('Failed to save target', err);
        }
      },
      500, // 500ms debounce
      { leading: false, trailing: true }
    );
  }, [tenantId, selectedLocation, year]);

  // 5. Handle input change
  const handleChange = idx => e => {
    const raw = e.target.value.replace(/^0+(?=\d)/, '').replace(/[^\d]/g, '');
    setMonthly(ms => {
      const c = [...ms];
      c[idx] = raw;
      return c;
    });
    if (raw) saveTarget(idx, Number.parseInt(raw, 10));
  };

  // 6. Compute quarterly & yearly
  const quarterly = useMemo(
    () =>
      [0, 1, 2, 3].map(q =>
        monthly
          .slice(q * 3, q * 3 + 3)
          .map(x => Number(x) || 0)
          .reduce((a, b) => a + b, 0)
      ),
    [monthly]
  );
  const yearly = useMemo(() => quarterly.reduce((a, b) => a + b, 0), [quarterly]);

  return (
    <Container maxWidth="1200px !important">
      <h1 className="text-2xl font-bold text-center mb-4">Salon Revenue Compass</h1>
      <h1 className="text-sm font-bold text-center mb-4 text-neutral-500">
        Set and track your salon's revenue targets
      </h1>
      <div className="flex justify-center md:justify-start mb-6 gap-4">
        <FormControl
          sx={{ minWidth: 220 }}
          size="small"
          disabled={!locations || locations.length === 0}
        >
          <InputLabel id="location-select-label">Location</InputLabel>
          <Select
            labelId="location-select-label"
            id="location-select"
            value={selectedLocation}
            label="Location"
            onChange={e => setSelectedLocation(e.target.value)}
          >
            {locations && locations.length > 0 ? (
              locations.map(loc => (
                <MenuItem key={loc.id} value={loc.id}>
                  {loc.name}
                </MenuItem>
              ))
            ) : (
              <MenuItem value="">No location</MenuItem>
            )}
          </Select>
        </FormControl>
        <FormControl sx={{ minWidth: 100 }} size="small">
          <InputLabel id="year-select-label">Year</InputLabel>
          <Select
            labelId="year-select-label"
            id="year-select"
            value={year}
            label="Year"
            onChange={e => setYear(Number(e.target.value))}
          >
            {yearOptions.map(y => (
              <MenuItem key={y} value={y}>
                {y}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </div>

      {/* Giao diện chính */}
      <div className="flex flex-col md:flex-row gap-4 w-full mx-auto">
        {/* Monthly Revenue Targets */}
        <div className="flex-1 md:w-2/3 bg-white rounded-3xl p-4 border w-full">
          <h2 className="font-bold text-lg mb-4 text-center">Monthly Revenue Targets</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {MONTH_NAMES.map((month, idx) => (
              <div key={month} className="flex flex-col p-3 gap-2 bg-[#FFF6ED] rounded-2xl">
                <label className="text-sm font-semibold mb-1">{month}</label>
                <div className="relative bg-orange-50 p">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-lg">
                    $
                  </span>
                  <input
                    className="pl-7 pr-2 py-2 rounded-xl w-full bg-white border border-orange-200 text-gray-700 placeholder:text-gray-400 focus:ring-0 focus:border-orange-300 focus:outline-none shadow-none"
                    type="number"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    min={0}
                    value={monthly[idx]}
                    onChange={handleChange(idx)}
                    placeholder="0"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Quarterly + Yearly */}
        <div className="flex w-full flex-col gap-5 md:w-80">
          {/* Quarterly Targets */}
          <div className="bg-white rounded-xl border flex-1 p-3 w-full">
            <h2 className="font-bold text-lg mb-2">Quarterly Targets</h2>
            {quarterly.map((q, i) => (
              <div key={i} className="mb-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold">Q{i + 1}</span>
                  <span className="text-sm font-bold">${q.toLocaleString()}</span>
                </div>
                <LinearProgress
                  variant="determinate"
                  value={yearly === 0 ? 0 : Math.min(100, Math.round((q / (yearly || 1)) * 100))}
                  sx={{
                    height: 14,
                    borderRadius: 8,
                    background: '#AEAEB2',
                    '& .MuiLinearProgress-bar': { backgroundColor: '#C5FE1A' },
                  }}
                />
              </div>
            ))}
          </div>
          {/* Yearly Target */}
          <div className="bg-orange-100 rounded-lg p-4 border text-center flex flex-col gap-5">
            <h2 className="font-bold text-lg mb-2">Yearly Target</h2>
            <div className="text-3xl font-bold text-orange-500">${yearly.toLocaleString()}</div>
            <div className="text-xs text-gray-500 mt-1">
              Set monthly targets to see your projected annual revenue
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Visualization Chart */}
      <div className="bg-white rounded-lg p-4 border mt-8">
        <h2 className="font-bold text-lg mb-2">Revenue Visualization</h2>
        <LineChart
          height={280}
          xAxis={[{ scaleType: 'point', data: MONTH_NAMES }]}
          series={[
            {
              data: monthly.map(x => Number(x) || 0),
              label: 'Achieved revenue',
              color: '#C5FE1A',
              showMark: false,
              area: false,
            },
          ]}
          slotProps={{
            legend: { direction: 'row', position: { vertical: 'top', horizontal: 'left' } },
          }}
        />
      </div>
    </Container>
  );
}
