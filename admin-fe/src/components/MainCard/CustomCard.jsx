import { Card, CardContent, CardHeader, IconButton, Typography } from '@mui/material';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';

import PropTypes from 'prop-types';
import { forwardRef } from 'react';

import { useTheme } from '@mui/material/styles';

const headerSX = {
  display: 'flex',
  justifyContent: 'space-between',
  flex: '1 0 0',
  alignItems: 'center',
  padding: '0 16px',
  height: '61px',
};

export default function CustomCard({ title, children, sx, ref, onClose, ...others }) {
  return (
    <>
      <Card
        sx={{
          height: '340px',
          width: { md: '448px', xs: '350px' },
          borderRadius: '22px',
          background: 'linear-gradient(0deg, #5C5C5C 0%, #5C5C5C 100%), rgba(255, 255, 255, 0.97)',
          backgroundBlendMode: 'color-dodge, normal',
          boxShadow: '0px 10px 100px 0px rgba(0, 0, 0, 0.30)',
          ...sx,
        }}
        ref={ref}
        {...others}
      >
        <CardHeader
          sx={headerSX}
          title={<Typography variant="h5">{title}</Typography>}
          action={
            <IconButton
              sx={{
                height: '30px',
                width: '30px',
                display: 'flex',
                height: '61px',
                alignItems: 'center',
              }}
              onClick={onClose}
            >
              <CancelOutlinedIcon />
            </IconButton>
          }
        />
        {children}
      </Card>
    </>
  );
}
