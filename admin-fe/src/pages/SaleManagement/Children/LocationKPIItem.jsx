import React, { useState, useEffect } from 'react';
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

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

const LocationKPIItem = ({ location, reminderDays }) => {
  const [monthsData, setMonthsData] = useState(
    MONTHS.map((month, index) => ({
      month: month,
      monthIndex: index + 1,
      kpiPercentage: '',
      kpiAmount: '',
      reminder: reminderDays || '',
    }))
  );

  useEffect(() => {
    if (reminderDays) {
      setMonthsData(prev =>
        prev.map(item => ({
          ...item,
          reminder: reminderDays,
        }))
      );
    }
  }, [reminderDays]);

  const handleKPIChange = (monthIndex, field, value) => {
    setMonthsData(prev =>
      prev.map(item => (item.monthIndex === monthIndex ? { ...item, [field]: value } : item))
    );
  };

  // Tính tổng số tháng đã được set KPI
  const totalMonthsWithKPI = monthsData.filter(
    month => month.kpiPercentage || month.kpiAmount
  ).length;

  return (
    <Accordion className="shadow-none border border-gray-200 rounded-lg mb-2">
      <AccordionSummary expandIcon={<ExpandMoreIcon />} className="bg-white hover:bg-gray-50">
        <div className="flex items-center justify-between w-full mr-4">
          <div className="flex items-center space-x-4">
            <h3 className="text-lg font-semibold text-gray-800">{location.name}</h3>
            <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm">
              {totalMonthsWithKPI}/12 months set
            </span>
          </div>
        </div>
      </AccordionSummary>

      <AccordionDetails className="p-0">
        <TableContainer component={Paper} elevation={0}>
          <Table>
            <TableHead>
              <TableRow className="bg-gray-50">
                <TableCell width="20%" className="font-medium">
                  Month
                </TableCell>
                <TableCell width="25%" className="font-medium">
                  KPI Target (%)
                </TableCell>
                <TableCell width="25%" className="font-medium">
                  KPI Amount ($)
                </TableCell>
                <TableCell width="30%" className="font-medium">
                  Reminder (days)
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {monthsData.map(monthData => (
                <TableRow key={monthData.monthIndex} className="hover:bg-gray-50 transition-colors">
                  <TableCell>
                    <span className="font-medium">{monthData.month}</span>
                  </TableCell>
                  <TableCell>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={monthData.kpiPercentage}
                        onChange={e =>
                          handleKPIChange(monthData.monthIndex, 'kpiPercentage', e.target.value)
                        }
                        className="w-full pl-3 pr-8 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter KPI %"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                        %
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                        $
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={monthData.kpiAmount}
                        onChange={e =>
                          handleKPIChange(monthData.monthIndex, 'kpiAmount', e.target.value)
                        }
                        className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter amount"
                      />
                    </div>
                  </TableCell>
                  <TableCell>
                    <input
                      type="number"
                      min="0"
                      value={monthData.reminder}
                      onChange={e =>
                        handleKPIChange(monthData.monthIndex, 'reminder', e.target.value)
                      }
                      className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter reminder days"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </AccordionDetails>
    </Accordion>
  );
};

export default LocationKPIItem;
