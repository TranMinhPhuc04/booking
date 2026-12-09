import React from 'react';
import { Box } from '@mui/material';
import PropTypes from 'prop-types';

/**
 * ButtonCustom Component - Button theo Figma design với 2 variants
 *
 * @param {string} variant - Style variant ("default" hoặc "outline")
 * @param {string} size - Size của button ("sm", "md", "lg")
 * @param {boolean} disabled - Disable button
 * @param {boolean} fullWidth - Full width button
 * @param {string} children - Text hiển thị trong button
 * @param {Function} onClick - Callback khi click button
 * @param {string} type - Type của button (button, submit, reset)
 * @param {boolean} loading - Loading state
 * @param {...object} props - Additional props
 */
const ButtonCustom = ({
  variant = 'default',
  size = 'lg',
  disabled = false,
  fullWidth = false,
  children = 'Button',
  onClick = () => {},
  type = 'button',
  loading = false,
  leadingIcon = null,
  trailingIcon = null,
  ...props
}) => {
  // Size configurations
  const sizeConfig = {
    sm: {
      padding: '8px 12px',
      fontSize: '14px',
      lineHeight: '20px',
      fontWeight: 600,
      gap: '4px',
      iconSize: 20,
    },
    md: {
      padding: '8px 14px',
      fontSize: '14px',
      lineHeight: '20px',
      fontWeight: 600,
      gap: '6px',
      iconSize: 20,
    },
    lg: {
      padding: '10px 16px',
      fontSize: '16px',
      lineHeight: '24px',
      fontWeight: 600,
      gap: '8px',
      iconSize: 24,
    },
  };

  // Variant styles
  const getVariantStyles = () => {
    const baseStyles = {
      borderRadius: '8px',
      cursor: disabled || loading ? 'not-allowed' : 'pointer',
      transition: 'all 0.2s ease',
      opacity: disabled ? 0.5 : 1,
      ...sizeConfig[size],
    };

    switch (variant) {
      case 'outline': // Outline style
        return {
          ...baseStyles,
          backgroundColor: disabled ? '#FAFAFA' : '#FFFFFF',
          border: '1px solid #D5D7DA',
          color: disabled ? '#A4A7AE' : '#414651',
          '&:hover':
            disabled || loading
              ? {}
              : {
                  borderColor: '#A4A7AE',
                  backgroundColor: '#F8F9FA',
                },
          '&:active':
            disabled || loading
              ? {}
              : {
                  borderColor: '#717680',
                  backgroundColor: '#E9EAEB',
                },
          '&:focus': {
            outline: 'none',
            boxShadow: '0px 0px 0px 4px rgba(65, 70, 81, 0.12)',
          },
        };

      case 'default': // Filled style
      default:
        return {
          ...baseStyles,
          backgroundColor: disabled ? '#F5F5F5' : '#F36F40',
          border: '1px solid transparent',
          color: disabled ? '#A4A7AE' : '#FFFFFF',
          background: disabled
            ? '#F5F5F5'
            : 'linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 100%), #F36F40',
          '&:hover':
            disabled || loading
              ? {}
              : {
                  backgroundColor: '#E55A2B',
                  background:
                    'linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 100%), #E55A2B',
                },
          '&:active':
            disabled || loading
              ? {}
              : {
                  backgroundColor: '#D14A20',
                  background:
                    'linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 100%), #D14A20',
                },
          '&:focus': {
            outline: 'none',
            boxShadow: '0px 0px 0px 4px rgba(243, 111, 64, 0.12)',
          },
        };
    }
  };

  const handleClick = event => {
    if (!disabled && !loading && onClick) {
      onClick(event);
    }
  };

  return (
    <Box
      component="button"
      type={type}
      onClick={handleClick}
      disabled={disabled || loading}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: sizeConfig[size]?.gap,
        fontFamily: 'Inter',
        border: 'none',
        outline: 'none',
        width: fullWidth ? '100%' : 'auto',
        ...getVariantStyles(),
      }}
      {...props}
    >
      {/* Leading Icon */}
      {leadingIcon && (
        <Box
          aria-hidden
          sx={{
            display: 'inline-flex',
            width: sizeConfig[size]?.iconSize,
            height: sizeConfig[size]?.iconSize,
            color: 'inherit',
          }}
        >
          {leadingIcon}
        </Box>
      )}
      {/* Loading Spinner */}
      {loading && (
        <Box
          sx={{
            width: '16px',
            height: '16px',
            border: '2px solid',
            borderColor:
              variant === 'default' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(65, 70, 81, 0.3)',
            borderTopColor: variant === 'default' ? '#FFFFFF' : '#414651',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            '@keyframes spin': {
              '0%': { transform: 'rotate(0deg)' },
              '100%': { transform: 'rotate(360deg)' },
            },
          }}
        />
      )}

      {/* Button Text */}
      {!loading && (
        <Box
          component="span"
          sx={{
            fontFamily: 'Inter',
            fontSize: 'inherit',
            fontWeight: 'inherit',
            lineHeight: 'inherit',
            color: 'inherit',
          }}
        >
          {children}
        </Box>
      )}
      {/* Trailing Icon */}
      {trailingIcon && !loading && (
        <Box
          aria-hidden
          sx={{
            display: 'inline-flex',
            width: sizeConfig[size]?.iconSize,
            height: sizeConfig[size]?.iconSize,
            color: 'inherit',
          }}
        >
          {trailingIcon}
        </Box>
      )}
    </Box>
  );
};

// PropTypes definition
ButtonCustom.propTypes = {
  variant: PropTypes.oneOf(['default', 'outline']),
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  disabled: PropTypes.bool,
  fullWidth: PropTypes.bool,
  children: PropTypes.node,
  onClick: PropTypes.func,
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
  loading: PropTypes.bool,
  leadingIcon: PropTypes.node,
  trailingIcon: PropTypes.node,
};

export default ButtonCustom;
