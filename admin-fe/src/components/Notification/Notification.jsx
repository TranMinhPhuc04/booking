import { forwardRef, useImperativeHandle, useState, memo } from 'react';
import PropTypes from 'prop-types';
import Snackbar from '@mui/material/Snackbar';
import MuiAlert from '@mui/material/Alert';

const Alert = forwardRef((props, ref) => {
  return <MuiAlert elevation={6} ref={ref} variant="filled" {...props} />;
});
Alert.displayName = 'Alert';

// Notification component
const Notification = forwardRef(({ open, onClose, message, severity }, ref) => {
  const [isOpen, setIsOpen] = useState(open);
  const [notificationMessage, setNotificationMessage] = useState(message);
  const [notificationSeverity, setNotificationSeverity] = useState(severity);

  useImperativeHandle(ref, () => ({
    showNotification: (message, severity) => {
      setNotificationMessage(message);
      setNotificationSeverity(severity);
      setIsOpen(true);
    },
    isOpen,
    onClose: () => setIsOpen(false),
    message: notificationMessage,
    severity: notificationSeverity,
  }));

  const handleClose = () => {
    setIsOpen(false);
    if (onClose) {
      onClose();
    }
  };

  return (
    <Snackbar
      open={isOpen}
      autoHideDuration={6000}
      onClose={handleClose}
      anchorOrigin={{
        vertical: 'top',
        horizontal: 'right',
      }}
    >
      <Alert onClose={handleClose} severity={notificationSeverity} sx={{ width: '100%' }}>
        {notificationMessage}
      </Alert>
    </Snackbar>
  );
});

Notification.displayName = 'Notification';

Notification.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  message: PropTypes.string.isRequired,
  severity: PropTypes.oneOf(['success', 'error', 'warning', 'info']).isRequired,
};

export default memo(Notification);
