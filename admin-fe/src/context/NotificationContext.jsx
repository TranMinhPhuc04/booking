import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { Snackbar, Alert, LinearProgress, Box, Typography } from '@mui/material';

export const NotificationContext = createContext(undefined);

export const NotificationProvider = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(100);
  const [opts, setOpts] = useState({
    message: '',
    severity: 'success',
    duration: 1000,
  });

  const handleClose = useCallback(() => {
    setOpen(false);
    setProgress(100);
  }, []);

  const notification = useCallback(({ message, severity = 'success', duration = 1000 }) => {
    setOpts({
      message,
      severity: severity === 'error' ? 'error' : 'success',
      duration,
    });
    setProgress(100);
    setOpen(true);
  }, []);

  useEffect(() => {
    let timer;
    if (open) {
      timer = setInterval(() => {
        setProgress(oldProgress => {
          const diff = (100 * 100) / opts.duration;
          const newProgress = oldProgress - diff;

          if (newProgress <= 0) {
            clearInterval(timer);
            handleClose();
            return 0;
          }
          return newProgress;
        });
      }, 100);
    }

    return () => {
      if (timer) {
        clearInterval(timer);
      }
    };
  }, [open, opts.duration, handleClose]);

  const alertStyles = useMemo(
    () => ({
      width: '100%',
      marginBottom: '2px',
    }),
    []
  );

  const boxStyles = useMemo(
    () => ({
      minWidth: '300px',
      backgroundColor: 'transparent',
    }),
    []
  );

  const progressStyles = useMemo(
    () => ({
      height: 2,
      borderBottomLeftRadius: 4,
      borderBottomRightRadius: 4,
      backgroundColor: 'rgba(0,0,0,0.1)',
      '& .MuiLinearProgress-bar': {
        backgroundColor: opts.severity === 'error' ? '#ff4d4f' : '#52c41a',
      },
    }),
    [opts.severity]
  );

  const contextValue = useMemo(() => ({ notification }), [notification]);

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      <Snackbar
        open={open}
        autoHideDuration={opts.duration}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={boxStyles}>
          <Alert onClose={handleClose} severity={opts.severity} sx={alertStyles} variant="filled">
            <Typography variant="body2">{opts.message}</Typography>
          </Alert>
          <LinearProgress variant="determinate" value={progress} sx={progressStyles} />
        </Box>
      </Snackbar>
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotification must be used within NotificationProvider');
  return context;
};
