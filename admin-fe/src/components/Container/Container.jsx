import React from 'react';
import { Box, Container as MuiContainer } from '@mui/material';
import { styled } from '@mui/material/styles';

const StyledContainer = styled(MuiContainer)(({ theme }) => ({
  maxWidth: '80% !important',
  margin: '0 auto',
  padding: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1),
  },
  [theme.breakpoints.up('md')]: {
    padding: theme.spacing(),
  },
}));

const Container = ({ children, maxWidth = '800px !important', sx = {}, ...props }) => {
  return (
    <StyledContainer
      sx={{
        maxWidth: maxWidth,
        ...sx,
        marginBottom: '100px',
      }}
      {...props}
    >
      {children}
    </StyledContainer>
  );
};

export default Container;
