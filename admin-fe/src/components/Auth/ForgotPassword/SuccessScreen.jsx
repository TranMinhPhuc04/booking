import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../../hooks';
import {
  Box,
  Typography,
  Button,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import IllustratorIcon from '../../../assets/svg/Illustrator.svg';
import AuthLayoutV2 from '../../../layouts/AuthLayoutV2';

const SuccessScreen = () => {
  useTitle('Password Updated Successfully');
  const navigate = useNavigate();

  const handleLoginNow = () => {
    navigate('/login');
  };

  return (
    <AuthLayoutV2 backTo="/forgot-password/change">
      {/* Main Success Container */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '32px',
          width: '343px',
        }}
      >
        {/* Success Icon and Text */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '32px',
            width: '100%',
          }}
        >
          {/* Illustrator Success Icon */}
          <Box
            sx={{
              width: '150px',
              height: '150px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src={IllustratorIcon}
              alt="Success"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          </Box>

          {/* Success Text */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
            }}
          >
            <Typography
              variant="h4"
              component="h1"
              sx={{
                fontWeight: 600,
                fontSize: '24px',
                lineHeight: '32px',
                color: '#181D27',
                textAlign: 'center',
              }}
            >
              Your password has been updated
            </Typography>
            
            <Typography
              variant="body1"
              sx={{
                fontSize: '16px',
                lineHeight: '24px',
                color: '#535862',
                textAlign: 'center',
              }}
            >
              You can now use it to sign in
            </Typography>
          </Box>
        </Box>

        {/* Back to Login Button */}
        <Box sx={{ width: '100%' }}>
          <Button
            fullWidth
            onClick={handleLoginNow}
            sx={{
              height: '44px',
              backgroundColor: '#F36F40',
              color: '#FFFFFF',
              border: '1px solid #E9EAEB',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 500,
              textTransform: 'none',
              '&:hover': {
                backgroundColor: '#E04A1F',
                color: '#ffffff',
              },
            }}
            endIcon={<ArrowForwardIcon sx={{ fontSize: '20px' }} />}
          >
            Back to Login
          </Button>
        </Box>
      </Box>
    </AuthLayoutV2>
  );
};

export default SuccessScreen;
