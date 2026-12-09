import React from 'react';
import PropTypes from 'prop-types';
import { Box, Typography } from '@mui/material';
import { colors, typography } from '../../constants/styles';

// Component hiển thị các khung giờ làm việc của nhân viên
const TimeSlots = ({ workingHours, staffId, selectedSlots, onSelect }) => {
  // Hiển thị thông báo khi không có giờ làm việc
  const renderNoWorkingHours = (message) => (
    <Typography
      variant="body2"
      sx={{
        ...typography.subtitle,
        textAlign: "center"
      }}
    >
      {message}
    </Typography>
  );

  if (typeof workingHours === 'string') {
    return renderNoWorkingHours(workingHours);
  }

  if (workingHours.length === 0) {
    return renderNoWorkingHours('No working hours assigned');
  }

  // Kiểm tra xem time slot đã được chọn chưa
  const isSelected = (time, date) =>
    selectedSlots[staffId]?.time === time && selectedSlots[staffId]?.date === date;

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
      {workingHours.map((slot) => (
        <Box
          key={`${slot.date}-${slot.time}`}
          onClick={() => onSelect(staffId, slot.time, slot.date)}
          sx={{
            padding: '2px 16px',
            borderRadius: '5px',
            border: `1px solid ${colors.border}`,
            backgroundColor: isSelected(slot.time, slot.date) ? colors.primary : 'transparent',
            color: isSelected(slot.time, slot.date) ? 'white' : 'inherit',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            '&:hover': {
              backgroundColor: isSelected(slot.time, slot.date) ? colors.primary : colors.primaryLight,
            }
          }}
        >
          <Typography variant="body2" sx={typography.small}>
            {slot.time}
          </Typography>
          <Typography variant="caption" sx={typography.tiny}>
            {slot.date}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

TimeSlots.propTypes = {
  /** Danh sách giờ làm việc hoặc thông báo khi không có giờ làm */
  workingHours: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.arrayOf(PropTypes.shape({
      /** Thời gian làm việc (format: HH:MM AM/PM) */
      time: PropTypes.string.isRequired,
      /** Ngày làm việc */
      date: PropTypes.string.isRequired,
    }))
  ]).isRequired,
  /** ID của nhân viên */
  staffId: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.number
  ]).isRequired,
  /** Object lưu trữ các time slot đã chọn */
  selectedSlots: PropTypes.objectOf(PropTypes.shape({
    time: PropTypes.string,
    date: PropTypes.string,
  })).isRequired,
  /** Callback khi chọn time slot */
  onSelect: PropTypes.func.isRequired,
};

export default TimeSlots; 