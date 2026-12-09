import React from 'react';
import { Box, Stack, Typography, IconButton } from '@mui/material';
import { Link } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EmailIcon from '@mui/icons-material/Email';
import bgLogin from '../assets/images/bgLogin.png';
import Stars from '../assets/svg/Stars.svg';
import Grid from '../assets/svg/Grid.svg';
import Blocks from '../assets/svg/Blocks.svg';

const AuthLayoutV2 = ({
  children,
  backTo = "/login",
  showBackButton = true,
  showFooter = true
}) => {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        width: '100%',
      }}
    >
      {/* Left Section - Content */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '32px',
          backgroundColor: '#FFFFFF',
          position: 'relative',
        }}
      >
        {/* Back Button */}
        {showBackButton && (
          <IconButton
            component={Link}
            to={backTo}
            sx={{
              position: 'absolute',
              top: '32px',
              left: '32px',
              width: '44px',
              height: '44px',
              color: '#181D27',
              '&:hover': {
                bgcolor: 'rgba(24, 29, 39, 0.1)',
              },
            }}
          >
            <ArrowBackIcon />
          </IconButton>
        )}

        {/* Main Content */}
        {children}

        {/* Footer */}
        {/* {showFooter && (
          <Box
            sx={{
              position: 'absolute',
              bottom: '32px',
              left: '32px',
              right: '32px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Typography
              variant="body2"
              sx={{
                fontSize: '14px',
                color: '#535862',
              }}
            >
              © Untitled UI 2077
            </Typography>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <EmailIcon sx={{ fontSize: '16px', color: '#A4A7AE' }} />
              <Typography
                variant="body2"
                sx={{
                  fontSize: '14px',
                  color: '#535862',
                }}
              >
                help@komo.com
              </Typography>
            </Box>
          </Box>
        )} */}
      </Box>

      {/* Right Section - Background Image */}
      <Box
        sx={{
          flex: 1,
          position: 'relative',
          backgroundImage: `url(${bgLogin})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          display: { xs: 'none', md: 'block' },
        }}
      >
        {/* Background Pattern Overlay */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 50% 0%, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0) 95%)',
            opacity: 0.4,
            zIndex: 1,
          }}
        />

        {/* Bottom Panel */}
        <Box
          sx={{
            position: 'absolute',
            bottom: '96px',
            left: '64px',
            right: '64px',
            background: 'linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.4) 100%)',
            padding: '96px 64px',
            borderRadius: '8px',
            zIndex: 3,
          }}
        >
          <Stack spacing={4} alignItems="flex-start">
            {/* Stars */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                height: '80px',
                width: '100%',
              }}
            >
              <Box
                component="img"
                src={Stars}
                alt="Stars"
                sx={{
                  height: '80px',
                  width: 'auto',
                }}
              />
            </Box>

            {/* Text Content */}
            <Stack spacing={2.5} alignItems="flex-start">
              <Typography
                variant="h2"
                sx={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '60px',
                  fontWeight: 600,
                  fontStyle: 'normal',
                  lineHeight: '72px',
                  letterSpacing: '-2%',
                  color: '#FFFFFF',
                }}
              >
                Showcase your <br /> services, reach more clients
              </Typography>
              <Typography
                variant="h6"
                sx={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '18px',
                  fontWeight: 500,
                  lineHeight: '28px',
                  color: '#FFFFFF',
                }}
              >
                Create a free account and get started in 2 minutes.
              </Typography>
            </Stack>
          </Stack>
        </Box>

        {/* Background Pattern Blocks - Behind text */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `url(${Blocks})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: 0.1,
            zIndex: 2,
          }}
        />
      </Box>
    </Box>
  );
};

export default AuthLayoutV2;
