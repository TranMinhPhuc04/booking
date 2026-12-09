// components/TabMenu.jsx
import React, { useState, useEffect } from 'react';
import { Box, Tabs, Tab } from '@mui/material';
import { useTranslation } from 'react-i18next';

export default function TabMenu({ tabsData, initialIndex = 0, onTabChange, centered = false, sx }) {
  const [value, setValue] = useState(initialIndex);
  const { t } = useTranslation('global');

  useEffect(() => {
    setValue(initialIndex);
  }, [initialIndex, tabsData]);

  const handleChange = (_, newValue) => {
    // Kiểm tra xem tab có bị disabled không
    const selectedTab = tabsData[newValue];
    if (selectedTab?.disabled) {
      return; // Không cho phép chuyển tab nếu bị disabled
    }

    setValue(newValue);
    if (onTabChange) onTabChange(newValue);
  };

  return (
    <Box
      sx={{
        width: {
          xs: '100%',
          md: '50%',
        },
        mx: 'auto',
        py: 2,
        ...sx,
      }}
    >
      <Tabs
        value={value}
        onChange={handleChange}
        centered={centered}
        TabIndicatorProps={{ style: { display: 'none' } }}
        sx={{
          p: 0.5,
          borderRadius: '100px',
          bgcolor: 'rgba(246,139,70,0.2)',
        }}
      >
        {tabsData.map((tab, index) => (
          <Tab
            key={index}
            label={tab.translationKey ? t(tab.translationKey) : tab.label}
            disabled={tab.disabled}
            disableRipple
            disableFocusRipple
            sx={{
              flex: 1,
              borderRadius: '100px',
              color: tab.disabled ? '#ccc' : '#F36F40',
              transition: 'all 0.5s ease',
              cursor: tab.disabled ? 'not-allowed' : 'pointer',
              '&.Mui-selected': {
                bgcolor: '#F36F40',
                color: 'white',
                border: '2px solid #F36F40',
              },
              '&.Mui-disabled': {
                color: '#ccc',
                cursor: 'not-allowed',
              },
              '&.Mui-focusVisible': {
                backgroundColor: 'transparent',
              },
            }}
          />
        ))}
      </Tabs>
    </Box>
  );
}
