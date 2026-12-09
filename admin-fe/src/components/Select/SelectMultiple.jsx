import React, { useState } from 'react';
import { Box, Menu, MenuItem, Chip } from '@mui/material';
import PropTypes from 'prop-types';

/**
 * SelectMultiple Component - Multiple select dropdown theo Figma design
 * 
 * @param {string} label - Label hiển thị phía trên select
 * @param {string} name - Name attribute cho formik binding
 * @param {Array} value - Mảng các giá trị được chọn
 * @param {Function} onChange - Callback khi chọn/bỏ chọn option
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
 * @param {number} maxDisplayChips - Số chips tối đa hiển thị trước khi show "+X more"
 * @param {string} chipSize - Size của chips ("small" | "medium")
 * @param {boolean} allowRemoveChips - Cho phép remove chips từ display area
 * @param {...object} props - Additional props
 */
const SelectMultiple = ({
  label = '',
  name = '',
  value = [],
  onChange = () => { },
  onBlur = () => { },
  placeholder = 'Select options',
  options = [],
  errorMessage = '',
  touch = false,
  disabled = false,
  fullWidth = true,
  leadingIcon = null,
  showHelpIcon = false,
  helpTooltip = '',
  maxDisplayChips = 3,
  chipSize = 'small',
  allowRemoveChips = true,
  ...props
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const isOpen = Boolean(anchorEl);
  const hasError = touch && errorMessage;

  // Ensure value is always an array
  const selectedValues = Array.isArray(value) ? value : [];

  // Get display text and chips
  const getDisplayContent = () => {
    if (selectedValues.length === 0) {
      return { text: placeholder, chips: [] };
    }

    const selectedOptions = selectedValues.map(val =>
      options.find(option => option.value === val)
    ).filter(Boolean);

    if (selectedOptions.length <= maxDisplayChips) {
      return {
        text: null,
        chips: selectedOptions.map(opt => ({ value: opt.value, label: opt.label }))
      };
    } else {
      const visibleChips = selectedOptions.slice(0, maxDisplayChips - 1);
      return {
        text: null,
        chips: [
          ...visibleChips.map(opt => ({ value: opt.value, label: opt.label })),
          { value: '__more__', label: `+${selectedOptions.length - maxDisplayChips + 1} more`, isMore: true }
        ]
      };
    }
  };

  const { text: displayText, chips } = getDisplayContent();

  const handleClick = (event) => {
    if (!disabled) {
      setAnchorEl(event.currentTarget);
    }
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleToggleOption = (optionValue) => {
    const newValue = selectedValues.includes(optionValue)
      ? selectedValues.filter(val => val !== optionValue)
      : [...selectedValues, optionValue];

    // Create synthetic event
    const syntheticEvent = {
      target: {
        name: name,
        value: newValue
      }
    };

    if (onChange && typeof onChange === 'function') {
      onChange(syntheticEvent);
    }
  };

  const handleRemoveChip = (chipValue) => {
    if (!allowRemoveChips || disabled) return;

    const newValue = selectedValues.filter(val => val !== chipValue);

    const syntheticEvent = {
      target: {
        name: name,
        value: newValue
      }
    };

    if (onChange && typeof onChange === 'function') {
      onChange(syntheticEvent);
    }
  };

  const handleSelectBlur = () => {
    const syntheticEvent = {
      target: {
        name: name,
        value: selectedValues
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
          minHeight: '44px',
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

        {/* Content Area */}
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '4px',
            minHeight: '24px'
          }}
        >
          {displayText ? (
            // Placeholder text
            <Box
              sx={{
                fontFamily: 'Inter',
                fontSize: '16px',
                fontWeight: 400,
                lineHeight: '24px',
                color: disabled ? '#A4A7AE' : '#717680',
              }}
            >
              {displayText}
            </Box>
          ) : (
            // Chips display
            chips.map((chip) => (
              <Chip
                key={chip.value}
                label={chip.label}
                size={chipSize}
                onDelete={
                  chip.isMore || !allowRemoveChips || disabled
                    ? undefined
                    : () => handleRemoveChip(chip.value)
                }
                sx={{
                  backgroundColor: chip.isMore ? '#F8F9FA' : '#F36F40',
                  color: chip.isMore ? '#717680' : '#FFFFFF',
                  fontFamily: 'Inter',
                  fontSize: '12px',
                  fontWeight: 500,
                  '& .MuiChip-deleteIcon': {
                    color: chip.isMore ? '#717680' : 'rgba(255, 255, 255, 0.7)',
                    '&:hover': {
                      color: chip.isMore ? '#414651' : '#FFFFFF',
                    }
                  }
                }}
              />
            ))
          )}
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
        {options.map((option) => {
          const isSelected = selectedValues.includes(option.value);
          return (
            <MenuItem
              key={option.value}
              onClick={() => handleToggleOption(option.value)}
              selected={isSelected}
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
          );
        })}
      </Menu>
    </Box>
  );
};

// PropTypes definition
SelectMultiple.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string,
  value: PropTypes.array,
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
  maxDisplayChips: PropTypes.number,
  chipSize: PropTypes.oneOf(['small', 'medium']),
  allowRemoveChips: PropTypes.bool,
};

export default SelectMultiple;
