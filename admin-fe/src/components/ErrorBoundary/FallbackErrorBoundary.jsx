import React from 'react';
import PropTypes from 'prop-types';
import { Box, Button, Typography, Container, Paper } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const FallbackErrorBoundary = ({ error, resetErrorBoundary }) => {
  const navigate = useNavigate();

  return (
    <Box
      component="section"
      sx={{
        backgroundColor: 'background.default',
        color: 'text.primary',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Container maxWidth="sm">
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="error" gutterBottom>
            Error
          </Typography>
          <Typography variant="h4" gutterBottom>
            Something went wrong:
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            {error.message}
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 3 }}>
            {/* Go Back Button */}
            <Button variant="outlined" color="primary" onClick={() => navigate(-1)}>
              Go Back
            </Button>
            {/* Take Me Home Button */}
            <Button variant="contained" color="primary" onClick={() => navigate('/')}>
              Take Me Home
            </Button>
            {/* Try Again Button */}
            <Button variant="contained" color="success" onClick={resetErrorBoundary}>
              Try Again
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

FallbackErrorBoundary.propTypes = {
  error: PropTypes.shape({
    message: PropTypes.string.isRequired,
  }).isRequired,
  resetErrorBoundary: PropTypes.func.isRequired,
};

export default FallbackErrorBoundary;
