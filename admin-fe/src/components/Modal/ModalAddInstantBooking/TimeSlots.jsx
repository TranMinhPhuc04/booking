import React from 'react';
import { Box, Button } from '@mui/material';

const TimeSlots = ({ selectedTime, onTimeSelect }) => {
  // Lấy thời gian hiện tại
  const now = new Date();

  // Hàm làm tròn thời gian về mốc tiếp theo (15, 30, 45, 00 phút)
  const roundToNextQuarter = date => {
    const minutes = date.getMinutes();
    // Làm tròn lên về mốc tiếp theo
    const roundedMinutes = Math.ceil(minutes / 15) * 15;

    const roundedDate = new Date(date);
    roundedDate.setMinutes(roundedMinutes);
    roundedDate.setSeconds(0);
    roundedDate.setMilliseconds(0);

    return roundedDate;
  };

  // Làm tròn thời gian hiện tại về mốc tiếp theo
  const roundedNow = roundToNextQuarter(now);

  // Tạo 3 mốc thời gian cách nhau 15 phút, bắt đầu từ thời gian đã làm tròn
  const timeSlots = Array.from({ length: 3 }, (_, index) => {
    const time = new Date(roundedNow);
    time.setMinutes(roundedNow.getMinutes() + index * 15);
    return time;
  });

  // Format thời gian thành HH:mm
  const formatTime = date => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <Box sx={{ display: 'flex', gap: 1 }}>
      {timeSlots.map((time, index) => {
        const timeString = formatTime(time);
        const isSelected = selectedTime === timeString;
        return (
          <Button
            key={index}
            variant={isSelected ? 'contained' : 'outlined'}
            onClick={() => onTimeSelect(timeString)}
            sx={{
              minWidth: '65px',
              borderRadius: '4px',
              bgcolor: isSelected ? '#F36F40' : 'transparent',
              color: isSelected ? 'white' : 'text.primary',
              borderColor: 'grey.300',
              '&:hover': {
                bgcolor: isSelected ? '#F36F40' : 'grey.100',
                borderColor: '#F36F40',
                color: isSelected ? 'white' : '#F36F40',
              },
            }}
          >
            {timeString}
          </Button>
        );
      })}
    </Box>
  );
};

export default TimeSlots;
