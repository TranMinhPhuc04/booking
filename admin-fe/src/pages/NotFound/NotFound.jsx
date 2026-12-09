import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../hooks';
import { Box, Button, Container, Typography, IconButton, Stack } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';

const NotFound = () => {
  useTitle('404 Not Found');
  const navigate = useNavigate();

  const handleBackHomePage = () => navigate('/');
  const handleGoBack = () => navigate(-1);

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100vw',
        height: '100vh',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
      }}
    >
      <IconButton
        onClick={handleGoBack}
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

      {/* Main Content Container */}
      <Container
        maxWidth={false}
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '0 32px',
        }}
      >
        <Stack
          spacing={3}
          alignItems="center"
          sx={{
            textAlign: 'center',
            maxWidth: 500,
          }}
        >
          {/* Error Icon */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: '12px',
                border: '1px solid #E0E0E0',
                boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ErrorOutlineOutlinedIcon
                  sx={{
                    fontSize: 24,
                    color: '#333',
                  }}
                />
              </Box>
            </Box>
          </Box>

          {/* 404 Number */}
          <Typography
            variant="h1"
            sx={{
              fontSize: { xs: '100px', sm: '120px', md: '72px' },
              fontWeight: 700,
              color: '#181D27',
              lineHeight: 0.8,
              letterSpacing: '-0.02em',
              marginTop: 1,
            }}
          >
            404
          </Typography>

          {/* Error Message */}
          <Typography
            variant="body1"
            sx={{
              fontSize: '14px',
              color: '#181D27',
              lineHeight: 1.4,
              maxWidth: 400,
              marginTop: 1,
            }}
          >
            The page you're looking for doesn't exist.
          </Typography>

          {/* Back Home Button */}
          <Button
            variant="contained"
            onClick={handleBackHomePage}
            endIcon={<ArrowForwardIcon />}
            sx={{
              backgroundColor: '#f36f40',
              color: '#FFFFFF',
              padding: '10px 14px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 500,
              textTransform: 'none',
              minWidth: 160,
              marginTop: 2,
              '&:hover': {
                backgroundColor: '#e05a2e',
              },
            }}
          >
            Back home
          </Button>
        </Stack>
      </Container>
    </Box>
  );
};

export default NotFound;