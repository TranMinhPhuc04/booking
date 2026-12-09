import PropTypes from 'prop-types';
import { Drawer, Box, Divider, Stack, IconButton, Button, Typography } from '@mui/material';
const DrawerComponent = ({ children, open, onClose }) => {
  return (
    <Drawer anchor="bottom" open={open} onClose={onClose(false)}>
      <Box
        sx={{ width: '100vw', height: '90vh', borderRadius: '2px' }}
        role="presentation"
      >

        {children}

      </Box>
    </Drawer>
  );
};

export default DrawerComponent;
DrawerComponent.propTypes = {
  children: PropTypes.node.isRequired,
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};
