import React, { useState } from 'react';
import { Box } from '@mui/material';
import PropTypes from 'prop-types';
import EyeOutlined from '@ant-design/icons/EyeOutlined';
import EyeInvisibleOutlined from '@ant-design/icons/EyeInvisibleOutlined';

/**
 * InputWithLabelV2 Component - Input field với label theo Figma design
 *
 * @param {string} label - Text label hiển thị phía trên input
 * @param {string} placeholder - Placeholder text trong input
 * @param {string} typeInput - Loại input (text, email, password, etc.)
 * @param {string} name - Name attribute cho formik binding
 * @param {string} value - Giá trị của input
 * @param {Function} onChange - Callback khi input thay đổi
 * @param {Function} onBlur - Callback khi blur input (cho formik validation)
 * @param {string} errorMessage - Thông báo lỗi
 * @param {boolean} touch - Đã touch input hay chưa (để hiển thị error)
 * @param {boolean} disabled - Disable input
 * @param {boolean} fullWidth - Full width input (default true)
 * @param {...object} props - Additional props
 *
 * @example
 * <InputWithLabelV2
 *   label="First name"
 *   placeholder="Enter first name"
 *   typeInput="text"
 *   name="firstName"
 *   value={firstName}
 *   onChange={handleChange}
 *   onBlur={handleBlur}
 *   errorMessage="This field is required"
 *   touch={touched.firstName}
 *   disabled={false}
 * />
 */
const InputWithLabelV2 = ({
  label = '',
  placeholder = '',
  typeInput = 'text',
  name = '',
  value = '',
  onChange = () => {},
  onBlur = () => {},
  errorMessage = '',
  touch = false,
  disabled = false,
  fullWidth = true,
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const hasError = touch && errorMessage;
  const isPasswordType = typeInput === 'password';

  const handleInputChange = event => {
    if (onChange && typeof onChange === 'function') {
      onChange(event);
    }
  };

  const handleInputBlur = event => {
    if (onBlur && typeof onBlur === 'function') {
      onBlur(event);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(prev => !prev);
  };

  // Determine actual input type
  const actualInputType = isPasswordType ? (showPassword ? 'text' : 'password') : typeInput;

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
            gap: '2px',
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
            borderColor: disabled ? '#E9EAEB' : hasError ? '#F04438' : '#A4A7AE',
          },
          '&:focus-within': {
            borderColor: disabled ? '#E9EAEB' : hasError ? '#F04438' : '#F36F40',
            boxShadow: disabled
              ? 'none'
              : hasError
                ? '0px 0px 0px 4px rgba(240, 68, 56, 0.12)'
                : '0px 0px 0px 4px rgba(243, 111, 64, 0.12)',
          },
        }}
      >
        {/* Input Field */}
        <Box
          component="input"
          type={actualInputType}
          id={name || undefined}
          name={name}
          value={value}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          placeholder={placeholder}
          disabled={disabled}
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

        {/* Password Toggle Icon */}
        {isPasswordType && !disabled && (
          <Box
            component="button"
            type="button"
            onClick={togglePasswordVisibility}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
              border: 'none',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              color: '#535862',
              transition: 'color 0.2s ease',
              '&:hover': {
                color: '#181D27',
              },
            }}
          >
            {showPassword ? (
              <EyeOutlined style={{ fontSize: '20px' }} />
            ) : (
              <EyeInvisibleOutlined style={{ fontSize: '20px' }} />
            )}
          </Box>
        )}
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
            marginTop: '4px',
          }}
        >
          {errorMessage}
        </Box>
      )}
    </Box>
  );
};

// PropTypes definition
InputWithLabelV2.propTypes = {
  label: PropTypes.string,
  placeholder: PropTypes.string,
  typeInput: PropTypes.string,
  name: PropTypes.string,
  value: PropTypes.string,
  onChange: PropTypes.func,
  onBlur: PropTypes.func,
  errorMessage: PropTypes.string,
  touch: PropTypes.bool,
  disabled: PropTypes.bool,
  fullWidth: PropTypes.bool,
};

export default InputWithLabelV2;
