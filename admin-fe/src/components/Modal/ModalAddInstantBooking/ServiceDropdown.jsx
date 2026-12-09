import React, { useCallback } from 'react';
import { FormControl, Select, MenuItem, Box, Typography, FormLabel } from '@mui/material';
import {
  CheckboxContainer,
  CustomCheckbox,
  fieldStyle,
  secondTypographyStyle,
  thirdTypographyStyle,
} from './style';
import formatCurrency from '../../../utils/formatCurrency';

// const services = [
//   { id: '1', name: 'Eyelash Extension', duration: '45 mins', price: '3,000,000' },
//   { id: '2', name: 'Remove tattoo', duration: '60 mins', price: '5,000,000' },
//   { id: '3', name: 'Lip + Eyeliner (Top)', duration: '90 mins', price: '6,800,000' },
//   { id: '4', name: 'Brow Tint', duration: '30 mins', price: '1,800,000' },
// ];

const ServiceDropdown = ({ onServiceSelect, selectedServices = [], services = [] }) => {
  const handleChange = useCallback(
    e => {
      const selectedIds = e.target.value;
      const selectedServices = services.filter(service => selectedIds.includes(service.id));
      onServiceSelect(selectedServices);
    },
    [onServiceSelect]
  );

  return (
    <FormControl
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        padding: '0 24px',
      }}
      fullWidth
    >
      <FormLabel sx={secondTypographyStyle}>Services*</FormLabel>

      <Select
        multiple
        value={selectedServices.map(service => service.id)}
        onChange={handleChange}
        renderValue={() => null}
        sx={{
          ...fieldStyle,
          bgcolor: '#fff',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: '#D1D1D6',
          },
          '& .MuiSelect-select': {
            padding: '14px',
            '& .MuiBox-root': {
              display: 'none',
            },
          },
        }}
      >
        {services.map(service => (
          <MenuItem
            key={service.id}
            value={service.id}
            sx={{
              display: 'flex',
              height: '48px',
              padding: '0 12px',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <CheckboxContainer>
              <CustomCheckbox
                size="small"
                checked={selectedServices.some(s => s.id === service.id)}
              />
            </CheckboxContainer>
            <Box>
              <Box>
                <Typography sx={secondTypographyStyle}>{service.name}</Typography>
                <Typography sx={thirdTypographyStyle}>
                  {service.duration} mins • {formatCurrency(Number(service.price))}
                </Typography>
              </Box>
            </Box>
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

export default ServiceDropdown;
