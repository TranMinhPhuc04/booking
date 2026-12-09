import React from 'react';
import { Box } from '@mui/material';
import PropTypes from 'prop-types';
import { DatePicker } from '@mui/x-date-pickers';

const InputSelectDate = ({
  label = '',
  name = '',
  value = null,
  onChange = () => {},
  onBlur = () => {},
  errorMessage = '',
  touch = false,
  disabled = false,
  fullWidth = true,
  format = 'DD/MM/YYYY',
  disableFuture = false,
  disablePast = false,
  minDate,
  maxDate,
  ...props
}) => {
  const hasError = touch && Boolean(errorMessage);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        width: fullWidth ? '100%' : 'auto',
      }}
      {...props}
    >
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
            gap: '2px',
          }}
        >
          {label}
        </Box>
      )}

      <DatePicker
        value={value}
        disableFuture={disableFuture}
        disablePast={disablePast}
        minDate={minDate}
        maxDate={maxDate}
        format={format}
        onChange={(newVal) => {
          if (typeof onChange === 'function') {
            onChange(newVal);
          }
        }}
        slotProps={{
          textField: {
            name,
            onBlur,
            fullWidth: true,
            variant: 'outlined',
            disabled,
            error: hasError,
            helperText: hasError ? errorMessage : '',
            sx: {
              '& .MuiInputBase-root': {
                height: '46px',
              },
              '& .MuiOutlinedInput-input': {
                padding: '10px 14px',
              },
              '& .MuiOutlinedInput-root': {
                borderRadius: '8px',
                backgroundColor: disabled ? '#FAFAFA' : '#FFFFFF',
              },
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: hasError ? '#F04438' : (disabled ? '#E9EAEB' : '#D5D7DA'),
              },
              '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': {
                borderColor: disabled ? '#E9EAEB' : (hasError ? '#F04438' : '#A4A7AE'),
              },
              '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderColor: disabled ? '#E9EAEB' : (hasError ? '#F04438' : '#F36F40'),
              },
              '& .MuiOutlinedInput-root.Mui-focused': {
                boxShadow: disabled
                  ? 'none'
                  : hasError
                    ? '0px 0px 0px 4px rgba(240, 68, 56, 0.12)'
                    : '0px 0px 0px 4px rgba(243, 111, 64, 0.12)',
              },
              '& .MuiOutlinedInput-root.Mui-disabled .MuiOutlinedInput-input': {
                color: '#A4A7AE',
                cursor: 'not-allowed',
              },
            },
          },
        }}
      />
    </Box>
  );
};

InputSelectDate.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string,
  value: PropTypes.any,
  onChange: PropTypes.func,
  onBlur: PropTypes.func,
  errorMessage: PropTypes.string,
  touch: PropTypes.bool,
  disabled: PropTypes.bool,
  fullWidth: PropTypes.bool,
  format: PropTypes.string,
  disableFuture: PropTypes.bool,
  disablePast: PropTypes.bool,
  minDate: PropTypes.any,
  maxDate: PropTypes.any,
};

export default InputSelectDate;