import React, { useState, useEffect } from 'react';
import { Box } from '@mui/material';
import PropTypes from 'prop-types';
import useDebounce from '../../hooks/useDebounce';

/**
 * InputSearch Component - Search input với icon và debounce
 * 
 * @param {string} value - Giá trị input hiện tại  
 * @param {Function} onChange - Callback được debounce khi input thay đổi
 * @param {string} placeholder - Placeholder text
 * @param {number} debounceTime - Thời gian debounce (ms)
 * @param {...object} props - Additional props
 * 
 * @example
 * <InputSearch 
 *   value={searchValue}
 *   onChange={handleSearch}
 *   placeholder="Search by name"
 *   debounceTime={300}
 * />
 */
const InputSearch = ({
  value = '',
  onChange = () => { },
  placeholder = 'Search by name',
  debounceTime = 300,
  ...props
}) => {
  // Internal state để UI responsive
  const [internalValue, setInternalValue] = useState(value);

  // Debounced value để gọi onChange callback
  const debouncedValue = useDebounce(internalValue, debounceTime);

  // Sync internal value với prop value
  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  // Gọi onChange khi debounced value thay đổi
  useEffect(() => {
    if (onChange && typeof onChange === 'function') {
      onChange(debouncedValue);
    }
  }, [debouncedValue, onChange]);

  const handleInputChange = (event) => {
    const newValue = event.target.value;
    setInternalValue(newValue);
  };

  return (
    <Box sx={{ maxWidth: '500px', minWidth: '400px' }} {...props}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          padding: '8px 12px',
          border: '1px solid #D5D7DA',
          borderRadius: '8px',
          backgroundColor: '#FFFFFF',
          boxShadow: '0px 1px 2px 0px rgba(10, 13, 18, 0.05)',
          '&:hover': {
            borderColor: '#A4A7AE',
          },
          '&:focus-within': {
            borderColor: '#F36F40',
            boxShadow: '0px 0px 0px 4px rgba(243, 111, 64, 0.12)',
          },
        }}
      >
        {/* Search Icon */}
        <Box
          component="svg"
          sx={{
            width: 20,
            height: 20,
            color: '#717680',
            flexShrink: 0,
          }}
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            d="M17.5 17.5L13.875 13.875M15.8333 9.16667C15.8333 12.8486 12.8486 15.8333 9.16667 15.8333C5.48477 15.8333 2.5 12.8486 2.5 9.16667C2.5 5.48477 5.48477 2.5 9.16667 2.5C12.8486 2.5 15.8333 5.48477 15.8333 9.16667Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Box>

        {/* Input Field */}
        <Box
          component="input"
          value={internalValue}
          onChange={handleInputChange}
          placeholder={placeholder}
          sx={{
            border: 'none',
            outline: 'none',
            backgroundColor: 'transparent',
            fontFamily: 'Inter',
            fontSize: '16px',
            fontWeight: 400,
            lineHeight: '24px',
            color: '#181D27',
            flex: 1,
            '&::placeholder': {
              color: '#717680',
            },
          }}
        />
      </Box>
    </Box>
  );
};

// PropTypes definition
InputSearch.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func,
  placeholder: PropTypes.string,
  debounceTime: PropTypes.number,
};

export default InputSearch;
