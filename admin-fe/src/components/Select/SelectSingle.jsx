import React, { useState } from 'react';
import { Box, Menu, MenuItem } from '@mui/material';
import PropTypes from 'prop-types';

/**
 * SelectSingle Component - Select dropdown theo Figma design
 * 
 * @param {string} label - Label hiển thị phía trên select
 * @param {string} name - Name attribute cho formik binding
 * @param {string} value - Giá trị được chọn
 * @param {Function} onChange - Callback khi chọn option
 * @param {Function} onBlur - Callback khi blur select
 * @param {string} placeholder - Placeholder text
 * @param {Array} options - Mảng options [{value, label}]
 * @param {string} errorMessage - Thông báo lỗi
 * @param {boolean} touch - Đã touch select hay chưa
 * @param {boolean} disabled - Disable select
 * @param {boolean} fullWidth - Full width select
 * @param {string} leadingIcon - Leading icon (optional)
 * @param {boolean} showHelpIcon - Hiển thị help icon
 * @param {string} helpTooltip - Nội dung tooltip cho help icon
 * @param {...object} props - Additional props
 */
const SelectSingle = ({
  label = '',
  name = '',
  value = '',
  onChange = () => { },
  onBlur = () => { },
  placeholder = 'Select an option',
  options = [],
  errorMessage = '',
  touch = false,
  disabled = false,
  fullWidth = true,
  leadingIcon = null,
  showHelpIcon = false,
  helpTooltip = '',
  ...props
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const isOpen = Boolean(anchorEl);
  const hasError = touch && errorMessage;

  // Tìm label của value được chọn
  const selectedOption = options.find(option => option.value === value);
  const displayText = selectedOption ? selectedOption.label : placeholder;

  const handleClick = (event) => {
    if (!disabled) {
      setAnchorEl(event.currentTarget);
    }
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSelect = (optionValue) => {
    // Create synthetic event
    const syntheticEvent = {
      target: {
        name: name,
        value: optionValue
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
        className="layout-select"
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
        {/* Leading Icon */}
        {leadingIcon && (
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
            {leadingIcon}
          </Box>
        )}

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

        {/* Help Icon */}
        {showHelpIcon && (
          <Box
            sx={{
              width: '16px',
              height: '16px',
              color: disabled ? '#A4A7AE' : '#717680',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              cursor: 'help'
            }}
            title={helpTooltip}
          >
            <Box
              component="svg"
              sx={{ width: '100%', height: '100%' }}
              viewBox="0 0 16 16"
              fill="none"
            >
              <path
                d="M6.06 6C6.21673 5.55444 6.52609 5.17873 6.93284 4.93942C7.33959 4.70012 7.81796 4.61263 8.28823 4.69247C8.7585 4.77231 9.18395 5.01434 9.49512 5.37568C9.8063 5.7370 9.98053 6.19439 9.98 6.66666C9.98 8 7.98 8.66666 7.98 8.66666M8 11.3333H8.00667M14.6667 8C14.6667 11.6819 11.6819 14.6667 8 14.6667C4.31814 14.6667 1.33334 11.6819 1.33334 8C1.33334 4.31814 4.31814 1.33334 8 1.33334C11.6819 1.33334 14.6667 4.31814 14.6667 8Z"
                stroke="currentColor"
                strokeWidth="1.33333"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Box>
          </Box>
        )}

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
        {options.map((option) => (
          <MenuItem
            key={option.value}
            onClick={() => handleSelect(option.value)}
            selected={option.value === value}
            sx={{
              fontSize: '16px',
              fontFamily: 'Inter',
              fontWeight: 400,
              padding: '10px 14px',
              color: '#181D27',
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
SelectSingle.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string,
  value: PropTypes.string,
  onChange: PropTypes.func,
  onBlur: PropTypes.func,
  placeholder: PropTypes.string,
  options: PropTypes.arrayOf(PropTypes.shape({
    value: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired
  })),
  errorMessage: PropTypes.string,
  touch: PropTypes.bool,
  disabled: PropTypes.bool,
  fullWidth: PropTypes.bool,
  leadingIcon: PropTypes.node,
  showHelpIcon: PropTypes.bool,
  helpTooltip: PropTypes.string,
};

export default SelectSingle;