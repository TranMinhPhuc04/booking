import React from 'react';
import { Box } from '@mui/material';
import PropTypes from 'prop-types';

/**
 * InputNumberWithLabel Component - Number input field với label và prefix icon theo Figma design
 * 
 * @param {string} label - Text label hiển thị phía trên input
 * @param {string} placeholder - Placeholder text trong input
 * @param {React.Node} prefixIcon - Icon hoặc text hiển thị bên trái input (optional)
 * @param {string} name - Name attribute cho formik binding
 * @param {string|number} value - Giá trị của input
 * @param {Function} onChange - Callback khi input thay đổi
 * @param {Function} onBlur - Callback khi blur input (cho formik validation)
 * @param {string} errorMessage - Thông báo lỗi
 * @param {boolean} touch - Đã touch input hay chưa (để hiển thị error)
 * @param {boolean} disabled - Disable input
 * @param {boolean} fullWidth - Full width input (default true)
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @param {number} step - Step value for input
 * @param {boolean} allowDecimal - Cho phép số thập phân (default true)
 * @param {boolean} allowNegative - Cho phép số âm (default true)
 * @param {...object} props - Additional props
 * 
 * @example
 * <InputNumberWithLabel 
 *   label="Price"
 *   placeholder="0.00"
 *   prefixIcon={<Typography>$</Typography>}
 *   name="price"
 *   value={price}
 *   onChange={handleChange}
 *   onBlur={handleBlur}
 *   errorMessage="This field is required"
 *   touch={touched.price}
 *   allowDecimal={true}
 *   allowNegative={false}
 * />
 */
const InputNumberWithLabel = ({
  label = '',
  placeholder = '',
  prefixIcon = null,
  name = '',
  value = '',
  onChange = () => { },
  onBlur = () => { },
  errorMessage = '',
  touch = false,
  disabled = false,
  fullWidth = true,
  min,
  max,
  step,
  allowDecimal = true,
  allowNegative = true,
  ...props
}) => {
  const hasError = touch && errorMessage;

  const handleInputChange = (event) => {
    let inputValue = event.target.value;

    // Handle decimal separator (comma to dot conversion)
    if (allowDecimal) {
      inputValue = inputValue.replace(',', '.');
    }

    // Number validation
    const numberRegex = allowDecimal
      ? (allowNegative ? /^-?[0-9]*\.?[0-9]*$/ : /^[0-9]*\.?[0-9]*$/)
      : (allowNegative ? /^-?[0-9]*$/ : /^[0-9]*$/);

    // Allow empty string for clearing
    if (inputValue === '' || numberRegex.test(inputValue)) {
      // Create synthetic event with processed value
      const syntheticEvent = {
        ...event,
        target: {
          ...event.target,
          name: name,
          value: inputValue
        }
      };

      if (onChange && typeof onChange === 'function') {
        onChange(syntheticEvent);
      }
    }
  };

  const handleInputBlur = (event) => {
    if (onBlur && typeof onBlur === 'function') {
      onBlur(event);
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

      {/* Input Container */}
      <Box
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
          cursor: disabled ? 'not-allowed' : 'text',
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
        {/* Prefix Icon */}
        {prefixIcon && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: disabled ? '#A4A7AE' : '#717680',
              flexShrink: 0,
              fontSize: '16px',
              fontWeight: 500
            }}
          >
            {prefixIcon}
          </Box>
        )}

        {/* Input Field */}
        <Box
          component="input"
          type="text"
          inputMode="decimal"
          id={name || undefined}
          name={name}
          value={value}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          placeholder={placeholder}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          sx={{
            border: 'none',
            outline: 'none',
            backgroundColor: 'transparent',
            fontFamily: 'Inter',
            fontSize: '16px',
            fontWeight: 400,
            lineHeight: '24px',
            color: '#181D27',
            width: '100%',
            '&::placeholder': {
              color: '#717680',
            },
            '&:disabled': {
              color: '#A4A7AE',
              cursor: 'not-allowed',
            },
          }}
        />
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
    </Box>
  );
};

// PropTypes definition
InputNumberWithLabel.propTypes = {
  label: PropTypes.string,
  placeholder: PropTypes.string,
  prefixIcon: PropTypes.node,
  name: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func,
  onBlur: PropTypes.func,
  errorMessage: PropTypes.string,
  touch: PropTypes.bool,
  disabled: PropTypes.bool,
  fullWidth: PropTypes.bool,
  min: PropTypes.number,
  max: PropTypes.number,
  step: PropTypes.number,
  allowDecimal: PropTypes.bool,
  allowNegative: PropTypes.bool,
};

export default InputNumberWithLabel;
