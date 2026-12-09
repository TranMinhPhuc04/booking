import React, { useState, useMemo } from 'react';
import { Box, Menu, MenuItem } from '@mui/material';
import PropTypes from 'prop-types';

/**
 * SelectTime Component - Time picker dropdown theo Figma design
 * 
 * @param {string} label - Label hiển thị phía trên select
 * @param {string} name - Name attribute cho formik binding
 * @param {string} value - Giá trị time được chọn (format: "HH:mm A")
 * @param {Function} onChange - Callback khi chọn time
 * @param {Function} onBlur - Callback khi blur select
 * @param {string} placeholder - Placeholder text
 * @param {string} errorMessage - Thông báo lỗi
 * @param {boolean} touch - Đã touch select hay chưa
 * @param {boolean} disabled - Disable select
 * @param {boolean} fullWidth - Full width select
 * @param {number} stepMinutes - Khoảng cách phút (default: 30)
 * @param {...object} props - Additional props
 */
const SelectTime = ({
  label = '',
  name = '',
  value = '',
  onChange = () => { },
  onBlur = () => { },
  placeholder = 'Select time',
  errorMessage = '',
  touch = false,
  disabled = false,
  fullWidth = true,
  stepMinutes = 30,
  ...props
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const isOpen = Boolean(anchorEl);
  const hasError = touch && errorMessage;

  // Generate time options (00:00 AM đến 11:30 PM)
  const timeOptions = useMemo(() => {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += stepMinutes) {
        // Convert to 12-hour format với AM/PM
        const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        const ampm = hour < 12 ? 'AM' : 'PM';
        const timeString = `${hour12.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')} ${ampm}`;

        options.push({
          value: timeString,
          label: timeString
        });
      }
    }
    return options;
  }, [stepMinutes]);

  // Tìm label của value được chọn
  const selectedOption = timeOptions.find(option => option.value === value);
  const displayText = selectedOption ? selectedOption.label : placeholder;

  const handleClick = (event) => {
    if (!disabled) {
      setAnchorEl(event.currentTarget);
    }
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSelect = (timeValue) => {
    // Create synthetic event
    const syntheticEvent = {
      target: {
        name: name,
        value: timeValue
      }
    };

    if (onChange && typeof onChange === 'function') {
      onChange(syntheticEvent);
    }

    setAnchorEl(null);
  };

  const handleSelectBlur = () => {
    const syntheticEvent = {
      target: {
        name: name,
        value: value
      }
    };

    if (onBlur && typeof onBlur === 'function') {
      onBlur(syntheticEvent);
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        width: fullWidth ? '100%' : 'auto'
      }}
      {...props}
    >
      {/* Label */}
      {label && (
        <Box
          component="label"
          htmlFor={name || undefined}
          sx={{
            fontFamily: 'Inter',
            fontSize: '14px',
            fontWeight: 500,
            lineHeight: '20px',
            color: disabled ? '#A4A7AE' : '#414651',
            display: 'flex',
            alignItems: 'center',
            gap: '2px'
          }}
        >
          {label}
        </Box>
      )}

      {/* Select Container */}
      <Box
        onClick={handleClick}
        onBlur={handleSelectBlur}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 14px',
          border: hasError
            ? '1px solid #F04438'
            : disabled
              ? '1px solid #E9EAEB'
              : '1px solid #D5D7DA',
          borderRadius: '8px',
          backgroundColor: disabled ? '#FAFAFA' : '#FFFFFF',
          cursor: disabled ? 'not-allowed' : 'pointer',
          '&:hover': {
            borderColor: disabled
              ? '#E9EAEB'
              : hasError
                ? '#F04438'
                : '#A4A7AE',
          },
          '&:focus-within': {
            borderColor: disabled
              ? '#E9EAEB'
              : hasError
                ? '#F04438'
                : '#F36F40',
            boxShadow: disabled
              ? 'none'
              : hasError
                ? '0px 0px 0px 4px rgba(240, 68, 56, 0.12)'
                : '0px 0px 0px 4px rgba(243, 111, 64, 0.12)',
          },
        }}
      >
        {/* Clock Icon */}
        <Box
          sx={{
            width: '20px',
            height: '20px',
            color: disabled ? '#A4A7AE' : '#717680',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <Box
            component="svg"
            sx={{ width: '100%', height: '100%' }}
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              d="M10 5V10L13.33 11.67M18.33 10C18.33 14.6024 14.6024 18.33 10 18.33C5.39763 18.33 1.67 14.6024 1.67 10C1.67 5.39763 5.39763 1.67 10 1.67C14.6024 1.67 18.33 5.39763 18.33 10Z"
              stroke="currentColor"
              strokeWidth="1.67"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Box>
        </Box>

        {/* Text Content */}
        <Box
          sx={{
            fontFamily: 'Inter',
            fontSize: '16px',
            fontWeight: 400,
            lineHeight: '24px',
            color: selectedOption
              ? (disabled ? '#A4A7AE' : '#181D27')
              : (disabled ? '#A4A7AE' : '#717680'),
            flex: 1,
            textAlign: 'left'
          }}
        >
          {displayText}
        </Box>

        {/* Chevron Down Icon */}
        <Box
          component="svg"
          sx={{
            width: '20px',
            height: '20px',
            color: disabled ? '#A4A7AE' : '#717680',
            flexShrink: 0,
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease'
          }}
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            d="M5 7.5L10 12.5L15 7.5"
            stroke="currentColor"
            strokeWidth="1.66667"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Box>
      </Box>

      {/* Error Message */}
      {hasError && (
        <Box
          sx={{
            fontFamily: 'Inter',
            fontSize: '14px',
            fontWeight: 400,
            lineHeight: '20px',
            color: '#F04438',
            marginTop: '4px'
          }}
        >
          {errorMessage}
        </Box>
      )}

      {/* Dropdown Menu */}
      <Menu
        anchorEl={anchorEl}
        open={isOpen}
        onClose={handleClose}
        PaperProps={{
          sx: {
            mt: 1,
            minWidth: anchorEl ? anchorEl.offsetWidth : '200px',
            maxHeight: '300px',
            boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.15)',
            borderRadius: '8px',
            border: '1px solid #E9EAEB'
          }
        }}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
      >
        {timeOptions.map((option) => (
          <MenuItem
            key={option.value}
            onClick={() => handleSelect(option.value)}
            selected={option.value === value}
            sx={{
              fontSize: '16px',
              fontFamily: 'Inter',
              fontWeight: 400,
              padding: '8px 14px',
              color: '#181D27',
              minHeight: '40px',
              '&:hover': {
                backgroundColor: '#F8F9FA',
              },
              '&.Mui-selected': {
                backgroundColor: '#F36F40',
                color: '#FFFFFF',
                '&:hover': {
                  backgroundColor: '#E55A2B',
                }
              }
            }}
          >
            {option.label}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
};

// PropTypes definition
SelectTime.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string,
  value: PropTypes.string,
  onChange: PropTypes.func,
  onBlur: PropTypes.func,
  placeholder: PropTypes.string,
  errorMessage: PropTypes.string,
  touch: PropTypes.bool,
  disabled: PropTypes.bool,
  fullWidth: PropTypes.bool,
  stepMinutes: PropTypes.number,
};

export default SelectTime;