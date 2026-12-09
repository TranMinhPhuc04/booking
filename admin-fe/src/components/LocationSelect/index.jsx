import React from 'react';
import PropTypes from 'prop-types';
import { Box, Typography, Select, MenuItem, FormControl } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { selectWrapper, colors, typography } from '../Modal/constants/styles';
import LocationOption from './LocationOption';

// Danh sách các địa điểm có sẵn
export const locationList = [
  {
    id: 1,
    name: 'Parramatta',
    address: '123 Church St, Parramatta NSW 2150',
  },
  {
    id: 2,
    name: 'Sydney CBD',
    address: '456 George St, Sydney NSW 2000',
  },
  {
    id: 3,
    name: 'Chatswood',
    address: '789 Victoria Ave, Chatswood NSW 2067',
  },
];


// Component cho phép chọn địa điểm từ danh sách có sẵn
const LocationSelect = ({ value, onChange }) => {
  // Render giá trị đã chọn hoặc placeholder
  const renderValue = (selected) => {
    if (!selected) {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', color: colors.text.secondary }}>
          <LocationOnIcon sx={{ color: colors.primary, fontSize: 24 }} />
          <Typography sx={typography.subtitle}>Select location</Typography>
        </Box>
      );
    }

    const location = locationList.find(loc => loc.id === selected);
    return <LocationOption name={location.name} address={location.address} />;
  };

  return (
    <FormControl fullWidth>
      <Select
        value={value}
        onChange={onChange}
        displayEmpty
        sx={selectWrapper}
        renderValue={renderValue}
      >
        {locationList.map((location) => (
          <MenuItem
            key={location.id}
            value={location.id}
            sx={{
              '&.Mui-selected': {
                backgroundColor: colors.primaryLight,
              },
              '&.Mui-selected:hover': {
                backgroundColor: colors.primaryLighter,
              },
            }}
          >
            <LocationOption name={location.name} address={location.address} />
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

LocationSelect.propTypes = {
  /** Giá trị đã chọn (ID của địa điểm) */
  value: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.number
  ]),
  /** Callback khi thay đổi địa điểm */
  onChange: PropTypes.func.isRequired,
};

LocationSelect.defaultProps = {
  value: '',
};

export default LocationSelect; 