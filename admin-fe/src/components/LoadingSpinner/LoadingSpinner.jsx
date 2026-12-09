import { Box, CircularProgress, Typography } from '@mui/material';
import PropTypes from 'prop-types';

const LoadingSpinner = ({ message = 'Loading...', size }) => {
  const isSmall = size === 'small';

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: isSmall ? 'auto' : '100vh', // Chiều cao tự động nếu size nhỏ
      }}
    >
      <CircularProgress size={isSmall ? 20 : 40} sx={{ color: '#F36F40' }} />
    </Box>
  );
};

LoadingSpinner.propTypes = {
  message: PropTypes.string,
  size: PropTypes.oneOf(['small', 'large']),
};

export default LoadingSpinner;
