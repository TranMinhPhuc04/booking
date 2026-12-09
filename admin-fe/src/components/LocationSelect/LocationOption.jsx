import React from 'react';
import PropTypes from 'prop-types';
import { Box, Typography } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { colors, typography } from '../Modal/constants/styles';

const LocationOption = ({ name, address }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
    <LocationOnIcon sx={{ color: colors.primary, fontSize: 24 }} />
    <Box>
      <Typography sx={typography.title}>
        {name}
      </Typography>
      <Typography sx={typography.subtitle}>
        {address}
      </Typography>
    </Box>
  </Box>
);

LocationOption.propTypes = {
  /** Tên địa điểm */
  name: PropTypes.string.isRequired,
  /** Địa chỉ chi tiết */
  address: PropTypes.string.isRequired,
};

export default LocationOption; 