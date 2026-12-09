import { Box, Button, Typography, Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import React, { useState } from 'react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { confirmButton, modalHeader } from '../../constants/styles';
import LocationSelect from '../../../LocationSelect';
import TimeSlots from '../../../StaffAccordion/TimeSlots';

// Danh sách nhân viên mẫu
const staffMembers = [
  {
    id: 1,
    name: 'Emily',
    workingHours: 'No working hours assigned',
    backgroundColor: '#E6FBFB'
  },
  {
    id: 2,
    name: 'Henry',
    workingHours: [
      { time: '09:00 AM', date: '3 Feb 25' },
      { time: '12:00 AM', date: '3 Feb 25' },
      { time: '10:00 AM', date: '17 Feb 25' },
      { time: '09:00 AM', date: '18 Feb 25' }
    ],
    backgroundColor: '#F3EEFF'
  },
  {
    id: 3,
    name: 'PK',
    workingHours: [],
    backgroundColor: '#E6FBFB'
  }
];

// Component chính để thêm và phân công nhân viên
const StaffAssignmentContent = () => {
  // State quản lý trạng thái mở rộng của accordion
  const [expanded, setExpanded] = useState(false);
  // State lưu trữ các time slot đã chọn cho từng nhân viên
  const [selectedTimeSlots, setSelectedTimeSlots] = useState({});
  // State lưu trữ địa điểm được chọn
  const [selectedLocation, setSelectedLocation] = useState('');

  // Xử lý mở/đóng accordion
  const handleExpand = (panel) => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  // Xử lý khi chọn time slot cho nhân viên
  const handleTimeSlotSelect = (staffId, time, date) => {
    setSelectedTimeSlots(prev => ({
      ...prev,
      [staffId]: { time, date }
    }));
  };

  // Xử lý khi chọn địa điểm
  const handleLocationChange = (event) => {
    setSelectedLocation(event.target.value);
  };

  return (
    <>
      <Box sx={modalHeader}>
        <Typography variant="h5" component="h5">
          Parramatta
        </Typography>
        <Typography variant="body2" component={'p'}>
          Tuesday 21 Jan, 2025
        </Typography>
      </Box>

      <Box>
        <Typography variant='h5' component='h5' sx={{ mb: 1 }}>
          Location
        </Typography>
        <LocationSelect
          value={selectedLocation}
          onChange={handleLocationChange}
        />
      </Box>

      <Box sx={{ mt: 2 }}>
        <Typography variant='h5' component='h5' sx={{ mb: 1 }}>
          Staff
        </Typography>
        {staffMembers.map((staff) => (
          <Accordion
            key={staff.id}
            expanded={expanded === `panel${staff.id}`}
            onChange={handleExpand(`panel${staff.id}`)}
            sx={{
              boxShadow: 'none',
              '&:before': {
                display: 'none',
              },
              mb: 1,
              borderRadius: '12px !important',
              overflow: 'hidden',
            }}
          >
            <AccordionSummary
              expandIcon={expanded === `panel${staff.id}` ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              sx={{
                backgroundColor: staff.backgroundColor,
                '& .MuiAccordionSummary-content': {
                  margin: '12px 0',
                }
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Box
                  sx={{
                    width: '30px',
                    height: '30px',
                    backgroundColor: '#FF9B6A',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Typography sx={{ color: 'white', fontWeight: '500' }}>
                    {staff.name.charAt(0)}
                  </Typography>
                </Box>
                <Typography variant="h5" sx={{ fontSize: '16px', fontWeight: '500' }}>
                  {staff.name}
                </Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails sx={{ pt: 2, pb: 2, px: 2 }}>
              <TimeSlots
                workingHours={staff.workingHours}
                staffId={staff.id}
                selectedSlots={selectedTimeSlots}
                onSelect={handleTimeSlotSelect}
              />
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2, mb: 2 }}>
        <Button variant='contained' sx={confirmButton}>
          Confirm
        </Button>
      </Box>
    </>
  );
};

export default StaffAssignmentContent; 