import React, { useEffect } from 'react';
import FooterTherapist from './FooterTherapist';
import { Outlet } from 'react-router-dom';
import { Box, useTheme } from '@mui/material';
import { Header } from '../../components';
import { useMediaQuery } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { TherapistServices } from '../../services';
import { setTherapist } from '../../store/reducers/therapist.reducer';

const TherapistLayout = () => {
  const { userProfile } = useSelector((state) => state.UserReducer)
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const dispatch = useDispatch();

  const handleGetDetailTherapist = async () => {
    const res = await TherapistServices.getDetailTherapist(userProfile?.id);
    if (res) {
      dispatch(setTherapist(res));
    }
  };

  useEffect(() => {
    handleGetDetailTherapist();
  }, []);

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <Header isMobile={isMobile} />
      <Box
        component="main"
        sx={{
          width: '100%',
          flexGrow: 1,
          padding: '24px',
          marginTop: { md: '90px', sm: '90px', xs: '80px' },
        }}
      >
        <Outlet />
      </Box>
      {isMobile && <FooterTherapist />}
    </Box>
  );
};

export default TherapistLayout;
