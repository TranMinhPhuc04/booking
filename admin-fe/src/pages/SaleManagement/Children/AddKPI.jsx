import React, { useState, useEffect } from 'react';
import { Select, MenuItem, Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import formatCurrency from '../../../utils/formatCurrency';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// Dummy data for sales and their assigned locations
const DUMMY_SALES_DATA = {
  sales: [
    {
      id: 'SALE_001',
      first_name: 'John',
      last_name: 'Doe',
      email: 'john.doe@example.com',
      assigned_locations: [
        { id: 'LOC_001', name: 'Quận 1 Branch' },
        { id: 'LOC_002', name: 'Quận 2 Branch' },
        { id: 'LOC_003', name: 'Quận 3 Branch' },
      ],
    },
    {
      id: 'SALE_002',
      first_name: 'Jane',
      last_name: 'Smith',
      email: 'jane.smith@example.com',
      assigned_locations: [
        { id: 'LOC_004', name: 'Quận 4 Branch' },
        { id: 'LOC_005', name: 'Quận 5 Branch' },
      ],
    },
  ],
};

// Thêm dummy data theo năm
const DUMMY_DATA_BY_YEAR = {
  2024: {
    1: { kpiPercentage: '80', kpiAmount: '400,000', reminder: '7' },
    2: { kpiPercentage: '85', kpiAmount: '425,000', reminder: '7' },
    3: { kpiPercentage: '90', kpiAmount: '450,000', reminder: '7' },
    4: { kpiPercentage: '75', kpiAmount: '375,000', reminder: '7' },
    5: { kpiPercentage: '95', kpiAmount: '475,000', reminder: '7' },
    6: { kpiPercentage: '85', kpiAmount: '425,000', reminder: '7' },
    7: { kpiPercentage: '80', kpiAmount: '400,000', reminder: '7' },
    8: { kpiPercentage: '90', kpiAmount: '450,000', reminder: '7' },
    9: { kpiPercentage: '85', kpiAmount: '425,000', reminder: '7' },
    10: { kpiPercentage: '95', kpiAmount: '475,000', reminder: '7' },
    11: { kpiPercentage: '80', kpiAmount: '400,000', reminder: '7' },
    12: { kpiPercentage: '100', kpiAmount: '500,000', reminder: '7' },
  },
  2023: {
    1: { kpiPercentage: '70', kpiAmount: '350,000', reminder: '5' },
    2: { kpiPercentage: '75', kpiAmount: '375,000', reminder: '5' },
    3: { kpiPercentage: '80', kpiAmount: '400,000', reminder: '5' },
    4: { kpiPercentage: '85', kpiAmount: '425,000', reminder: '5' },
    5: { kpiPercentage: '90', kpiAmount: '450,000', reminder: '5' },
    6: { kpiPercentage: '85', kpiAmount: '425,000', reminder: '5' },
    7: { kpiPercentage: '80', kpiAmount: '400,000', reminder: '5' },
    8: { kpiPercentage: '75', kpiAmount: '375,000', reminder: '5' },
    9: { kpiPercentage: '70', kpiAmount: '350,000', reminder: '5' },
    10: { kpiPercentage: '85', kpiAmount: '425,000', reminder: '5' },
    11: { kpiPercentage: '90', kpiAmount: '450,000', reminder: '5' },
    12: { kpiPercentage: '95', kpiAmount: '475,000', reminder: '5' },
  },
};

const MonthCard = ({ month, monthIndex, data, onChange }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempData, setTempData] = useState({
    ...data,
    locationKpiAmount: 500000, // Default KPI Amount for location
    kpiAmount: '', // Remove default value
    kpiPercentage: '',
  });

  const formatNumberWithCommas = value => {
    // Loại bỏ tất cả dấu phẩy hiện có
    const numberWithoutCommas = value.replace(/,/g, '');
    // Chuyển thành số và format lại với dấu phẩy
    return numberWithoutCommas.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const handleEdit = () => {
    setIsEditing(true);
    setTempData({
      ...data,
      locationKpiAmount: 500000, // Ensure default value when editing
      kpiAmount: data.kpiAmount || '', // Remove default value
      kpiPercentage: data.kpiPercentage || '',
    });
  };

  const handleCancel = () => {
    setIsEditing(false);
    setTempData(data);
  };

  const handleSave = () => {
    onChange(monthIndex, 'locationKpiAmount', tempData.locationKpiAmount);
    onChange(monthIndex, 'kpiPercentage', tempData.kpiPercentage);
    onChange(monthIndex, 'kpiAmount', tempData.kpiAmount.replace(/,/g, '')); // Loại bỏ dấu phẩy khi lưu
    onChange(monthIndex, 'reminder', tempData.reminder);
    setIsEditing(false);
  };

  const calculateAmount = percentage => {
    return (tempData.locationKpiAmount * Number(percentage)) / 100;
  };

  const calculatePercentage = amount => {
    // Loại bỏ dấu phẩy trước khi tính toán
    const numberAmount = amount.replace(/,/g, '');
    return ((Number(numberAmount) / tempData.locationKpiAmount) * 100).toFixed(2);
  };

  const handleChange = (field, value) => {
    if (field === 'kpiPercentage') {
      const newAmount = calculateAmount(value);
      setTempData(prev => ({
        ...prev,
        kpiPercentage: value,
        kpiAmount: formatNumberWithCommas(newAmount.toString()),
      }));
    } else if (field === 'kpiAmount') {
      // Format số với dấu phẩy
      const formattedValue = formatNumberWithCommas(value);
      const newPercentage = calculatePercentage(formattedValue);
      setTempData(prev => ({
        ...prev,
        kpiAmount: formattedValue,
        kpiPercentage: newPercentage,
      }));
    } else {
      setTempData(prev => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  return (
    <div
      className={`bg-white rounded-lg border transition-all ${
        isEditing ? 'border-blue-400 shadow-lg' : 'border-gray-200 hover:border-gray-300'
      } p-4`}
    >
      {/* Header with Month */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <h4 className="text-base font-medium text-gray-800">{month}</h4>
        </div>
        {!isEditing && (
          <button
            onClick={handleEdit}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            Edit
          </button>
        )}
      </div>

      {/* KPI Target by Location */}
      <div className="mb-4">
        <p className="text-sm text-gray-700 font-medium mb-2">KPI Target by Location</p>
        <div className="relative">
          <input
            type="text"
            value={formatCurrency(tempData.locationKpiAmount)}
            className="w-full px-3 py-2 border rounded text-sm bg-gray-50 text-gray-700 cursor-not-allowed"
            readOnly
          />
        </div>
      </div>

      {/* KPI Target by Sale */}
      <div className="mb-4">
        <p className="text-sm text-gray-700 font-medium mb-2">KPI Target by Sale</p>
        <div className="flex gap-2">
          <div className="relative w-[30%]">
            <input
              type="number"
              min="0"
              max="100"
              value={isEditing ? tempData.kpiPercentage : data.kpiPercentage}
              onChange={e => handleChange('kpiPercentage', e.target.value)}
              className={`w-full pl-3 pr-8 py-2 border rounded text-sm ${
                isEditing
                  ? 'border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500'
                  : 'border-transparent bg-gray-50'
              }`}
              placeholder="Enter %"
              readOnly={!isEditing}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
              %
            </span>
          </div>
          <div className="relative flex-1">
            <input
              type="text"
              value={isEditing ? tempData.kpiAmount : data.kpiAmount}
              onChange={e => handleChange('kpiAmount', e.target.value.replace(/[^0-9]/g, ''))}
              className={`w-full px-3 py-2 border rounded text-sm ${
                isEditing
                  ? 'border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500'
                  : 'bg-gray-50 border-transparent'
              }`}
              placeholder="Enter amount"
              readOnly={!isEditing}
            />
          </div>
        </div>
      </div>

      {/* Reminder */}
      <div className="mb-4">
        <p className="text-sm text-gray-700 font-medium mb-2">Reminder (Days)</p>
        <input
          type="number"
          min="0"
          value={isEditing ? tempData.reminder : data.reminder}
          onChange={e => handleChange('reminder', e.target.value)}
          className={`w-full px-3 py-2 border rounded text-sm ${
            isEditing
              ? 'border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500'
              : 'border-transparent bg-gray-50'
          }`}
          placeholder="Enter days"
          readOnly={!isEditing}
        />
      </div>

      {/* Action Buttons */}
      {isEditing && (
        <div className="flex items-center justify-end space-x-2 mt-6 pt-4 border-t border-gray-200">
          <button
            onClick={handleCancel}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 text-sm font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-[#F36F40] text-white rounded hover:bg-[#E55D2E] text-sm font-medium transition-colors"
          >
            Save
          </button>
        </div>
      )}
    </div>
  );
};

const LocationAccordion = ({ location }) => {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [monthsData, setMonthsData] = useState(
    MONTHS.map((month, index) => ({
      month,
      monthIndex: index + 1,
      ...getInitialMonthData(index + 1, selectedYear),
    }))
  );

  function getInitialMonthData(monthIndex, year) {
    if (DUMMY_DATA_BY_YEAR[year] && DUMMY_DATA_BY_YEAR[year][monthIndex]) {
      return DUMMY_DATA_BY_YEAR[year][monthIndex];
    }
    return {
      kpiPercentage: '',
      kpiAmount: '',
      reminder: '',
    };
  }

  const years = Array.from({ length: new Date().getFullYear() - 2010 + 1 }, (_, i) => 2010 + i);

  const handleKPIChange = (monthIndex, field, value) => {
    setMonthsData(prev =>
      prev.map(item => (item.monthIndex === monthIndex ? { ...item, [field]: value } : item))
    );
  };

  const handleYearChange = event => {
    event.stopPropagation();
    const newYear = Number(event.target.value);
    setSelectedYear(newYear);

    // Cập nhật data theo năm mới
    setMonthsData(
      MONTHS.map((month, index) => ({
        month,
        monthIndex: index + 1,
        ...getInitialMonthData(index + 1, newYear),
      }))
    );
  };

  const handleYearClick = event => {
    event.stopPropagation();
  };

  const totalMonthsWithKPI = monthsData.filter(
    month => month.kpiPercentage || month.kpiAmount
  ).length;

  return (
    <Accordion
      className="shadow-none border border-gray-200 rounded-lg mb-4"
      sx={{
        '& .MuiAccordionSummary-expandIconWrapper': {
          color: '#6B7280', // text-gray-500
          '&.Mui-expanded': {
            transform: 'rotate(90deg)',
          },
        },
      }}
    >
      <AccordionSummary
        expandIcon={
          <svg
            className="w-6 h-6 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        }
        className="bg-white hover:bg-gray-50"
      >
        <div className="flex items-center justify-between w-full mr-4">
          <div className="flex items-center space-x-4">
            <h3 className="text-lg font-semibold text-gray-800">{location.name}</h3>
            <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm">
              {totalMonthsWithKPI}/12 months set
            </span>
          </div>
          <div className="relative">
            <select
              value={selectedYear}
              onChange={handleYearChange}
              onClick={handleYearClick}
              className="appearance-none px-8 py-1 pr-10 border border-gray-300 bg-transparent rounded-md text-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {years.map(year => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>
        </div>
      </AccordionSummary>
      <AccordionDetails className="p-4">
        <div className="grid grid-cols-3 gap-4">
          {monthsData.map(monthData => (
            <MonthCard
              key={monthData.monthIndex}
              month={monthData.month}
              monthIndex={monthData.monthIndex}
              data={monthData}
              onChange={handleKPIChange}
            />
          ))}
        </div>
      </AccordionDetails>
    </Accordion>
  );
};

const AddKPIPage = () => {
  const [selectedSale, setSelectedSale] = useState('');
  const [availableLocations, setAvailableLocations] = useState([]);

  useEffect(() => {
    if (selectedSale) {
      const selectedSaleData = DUMMY_SALES_DATA.sales.find(sale => sale.id === selectedSale);
      if (selectedSaleData) {
        setAvailableLocations(selectedSaleData.assigned_locations);
      }
    } else {
      setAvailableLocations([]);
    }
  }, [selectedSale]);

  const selectedStaffInfo = DUMMY_SALES_DATA.sales.find(staff => staff.id === selectedSale);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="space-y-6">
        {/* Sale Selection */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <p className="text-sm text-black font-semibold mb-4">Sale name</p>
          <Select
            fullWidth
            value={selectedSale}
            onChange={e => setSelectedSale(e.target.value)}
            displayEmpty
            size="small"
            className="mb-6"
          >
            <MenuItem value="" disabled>
              -- Select a salesperson --
            </MenuItem>
            {DUMMY_SALES_DATA.sales.map(staff => (
              <MenuItem key={staff.id} value={staff.id}>
                {[staff.first_name, staff.last_name].filter(Boolean).join(' ')}
              </MenuItem>
            ))}
          </Select>

          {selectedSale && selectedStaffInfo && (
            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-gray-600 mb-1">Fullname</p>
                <input
                  type="text"
                  value={[selectedStaffInfo.first_name, selectedStaffInfo.last_name]
                    .filter(Boolean)
                    .join(' ')}
                  disabled
                  className="w-full px-3 py-2 bg-gray-50 border-0 rounded text-sm"
                />
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Email</p>
                <input
                  type="email"
                  value={selectedStaffInfo.email}
                  disabled
                  className="w-full px-3 py-2 bg-gray-50 border-0 rounded text-sm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Locations Accordions */}
        {selectedSale && (
          <div className="space-y-4">
            {availableLocations.map(location => (
              <LocationAccordion key={location.id} location={location} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AddKPIPage;
