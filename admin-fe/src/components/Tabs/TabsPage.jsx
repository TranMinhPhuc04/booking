import React from 'react';
import { Box, styled } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';

// Styled components để match thiết kế Figma

// Styled Link component để kết hợp Link với Tab styling
const StyledLink = styled(Link)(({ theme, disabled, active }) => ({
  minHeight: '36px',
  height: '36px',
  borderRadius: '6px',
  textTransform: 'none',
  fontFamily: 'Inter',
  fontSize: '14px',
  fontWeight: 600,
  lineHeight: '20px',
  padding: '8px 16px',
  color: disabled ? '#A4A7AE' : (active ? '#181D27' : '#717680'),
  minWidth: 'auto',
  flex: 1,
  textDecoration: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: disabled ? 'not-allowed' : 'pointer',
  backgroundColor: active ? '#FFFFFF' : 'transparent',
  boxShadow: active ? '0px 1px 2px -1px rgba(10, 13, 18, 0.1), 0px 1px 3px 0px rgba(10, 13, 18, 0.1)' : 'none',

  '&:hover': {
    backgroundColor: disabled ? 'transparent' : (active ? '#FFFFFF' : 'rgba(255, 255, 255, 0.5)'),
    color: disabled ? '#A4A7AE' : (active ? '#181D27' : '#414651'),
    textDecoration: 'none',
  },

  '&:focus': {
    outline: 'none',
  },

  // Disabled pointer events nếu tab bị disabled
  pointerEvents: disabled ? 'none' : 'auto',
}));

/**
 * TabsPage Component - Horizontal tabs with Figma design và Link navigation
 * 
 * @param {Array} tabs - Array of tab objects with label, route, disabled properties
 * @param {string|number} width - Custom width or 'auto' for calculated width
 * @param {string} align - Alignment: 'left', 'center', 'right'
 * @param {...object} props - Additional props
 * 
 * @example
 * // Sử dụng với locationTabs
 * import { locationTabs } from '../constants/tabItem';
 * 
 * <TabsPage tabs={locationTabs} align="left" />
 * <TabsPage tabs={locationTabs} align="center" />
 * <TabsPage tabs={locationTabs} align="right" />
 */
const TabsPage = ({
  tabs = [],
  width = 'auto',
  align = 'center',
  ...props
}) => {
  const location = useLocation();

  // Fallback data nếu không có props tabs
  const defaultTabs = [
    {
      label: 'KPI dashboard',
      route: '/tools/kpi-dashboard',
      disabled: false,
    },
    {
      label: 'KPI assignment',
      route: '/tools/kpi-assignment',
      disabled: false,
    },
  ];

  // Sử dụng tabs từ props hoặc fallback
  const tabData = tabs.length > 0 ? tabs : defaultTabs;

  // Tự động tính width dựa trên số lượng tabs
  const calculateWidth = () => {
    if (width !== 'auto') return width;

    const baseWidth = 140; // Width cơ bản cho mỗi tab
    const padding = 32; // Padding cho container
    return `${(tabData.length * baseWidth) + padding}px`;
  };

  // Tính toán margin style dựa trên alignment
  const getMarginStyle = () => {
    switch (align) {
      case 'left':
        return '0';
      case 'right':
        return '0 0 0 auto';
      case 'center':
      default:
        return '0 auto';
    }
  };

  // Check active tab dựa trên current route
  const isActiveTab = (route) => {
    return location.pathname === route;
  };

  return (
    <Box sx={{
      width: calculateWidth(),
      margin: getMarginStyle(),
      maxWidth: '100%' // Đảm bảo responsive
    }}>
      <Box
        sx={{
          backgroundColor: '#FAFAFA',
          border: '1px solid #E9EAEB',
          borderRadius: '10px',
          padding: '4px',
          display: 'flex',
          gap: '4px',
        }}
        {...props}
      >
        {tabData.map((tab, index) => (
          <StyledLink
            key={index}
            to={tab.route || '#'}
            disabled={tab.disabled || false}
            active={isActiveTab(tab.route)}
          >
            {tab.label}
          </StyledLink>
        ))}
      </Box>
    </Box>
  );
};

// PropTypes definition
TabsPage.propTypes = {
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      route: PropTypes.string.isRequired, // Required vì cần để navigation
      module: PropTypes.string,
      viewName: PropTypes.string,
      disabled: PropTypes.bool,
    })
  ),
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  align: PropTypes.oneOf(['left', 'center', 'right']),
};

export default TabsPage;