import PropTypes from 'prop-types';
import { Box } from '@mui/material';
import Grid from '@mui/material/Grid2';
import { AuthBackground, AuthCard } from './Children';
const AuthWrapper = ({ children }) => {
  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AuthBackground />
      <Grid
        container
        direction={'column'}
        justifyContent={'flex-end'}
        sx={{ minHeight: '100vh', overflow: 'hidden' }}
      >
        <Grid size={{ xs: 12 }} sx={{ ml: 3, mt: 3 }}>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Grid
            container
            size={{ xs: 12 }}
            justifyContent={'center'}
            alignItems={'center'}
            sx={{
              minHeight: {
                xs: 'calc(100vh - 210px)',
                sm: 'calc(100vh - 134px)',
                md: 'calc(100vh - 112px)',
              },
            }}
          >
            <Grid>
              <AuthCard>{children}</AuthCard>
            </Grid>
          </Grid>
        </Grid>


      </Grid>
    </Box>
  );
};

AuthWrapper.propTypes = { children: PropTypes.node };
export default AuthWrapper;
