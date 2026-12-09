import React, { useRef, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Modal, Button, Typography, IconButton, CircularProgress } from '@mui/material';
import { Camera, X, RotateCw } from 'feather-icons-react';
import Webcam from 'react-webcam';
import { closeCameraModal, setCapturing } from '../../store/reducers/media.reducer';
import cameraCallbackManager from '../../utils/cameraUtils';

const CameraCapture = () => {
  const dispatch = useDispatch();
  const { camera } = useSelector(state => state.MediaReducer);
  const webcamRef = useRef(null);
  const [error, setError] = useState(null);
  const [facingMode, setFacingMode] = useState('environment'); // environment = camera sau

  const videoConstraints = {
    width: 1280,
    height: 720,
    facingMode: facingMode,
  };

  const handleUserMediaError = useCallback(error => {
    console.error('Webcam error:', error);
    setError('Không thể truy cập camera. Vui lòng kiểm tra quyền truy cập.');
  }, []);

  const capturePhoto = useCallback(() => {
    if (!webcamRef.current) return;

    try {
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        // Chuyển base64 thành blob
        fetch(imageSrc)
          .then(res => res.blob())
          .then(blob => {
            const file = new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
            const url = URL.createObjectURL(blob);

            // Gọi callback function thông qua callback manager
            if (camera.callbackId) {
              cameraCallbackManager.executeCallback(camera.callbackId, { file, url });
            }

            dispatch(closeCameraModal());
          });
      }
    } catch (error) {
      console.error('Capture error:', error);
      setError('Không thể chụp ảnh. Vui lòng thử lại.');
    }
  }, [camera.callbackId, dispatch]);

  const switchCamera = () => {
    setFacingMode(prev => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleClose = () => {
    // Cleanup callback nếu có
    if (camera.callbackId) {
      cameraCallbackManager.removeCallback(camera.callbackId);
    }
    dispatch(closeCameraModal());
  };

  // Chỉ render khi camera.isOpen = true
  if (!camera?.isOpen) {
    return null;
  }


  return (
    <Modal
      open={camera.isOpen}
      onClose={handleClose}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Box
        sx={{
          position: 'relative',
          width: '90vw',
          maxWidth: '500px',
          height: '70vh',
          maxHeight: '600px',
          bgcolor: 'black',
          borderRadius: 2,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 10,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            p: 2,
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)',
          }}
        >
          <Typography variant="h6" color="white" fontWeight={600}>
            {camera.title}
          </Typography>
          <IconButton onClick={handleClose} sx={{ color: 'white' }}>
            <X size={24} />
          </IconButton>
        </Box>

        {/* Video */}
        <Box sx={{ flex: 1, position: 'relative' }}>
          {error ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                bgcolor: 'black',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              <Typography color="white" textAlign="center">
                {error}
              </Typography>
              <Button
                variant="contained"
                onClick={() => setError(null)}
                sx={{ bgcolor: '#F36F40', '&:hover': { bgcolor: '#E86F2C' } }}
              >
                Thử lại
              </Button>
            </Box>
          ) : (
            <Webcam
              ref={webcamRef}
              audio={false}
              screenshotFormat="image/jpeg"
              videoConstraints={videoConstraints}
              onUserMediaError={handleUserMediaError}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          )}
        </Box>

        {/* Controls */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 3,
            p: 3,
            background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)',
          }}
        >
          <IconButton
            onClick={switchCamera}
            disabled={!!error}
            sx={{
              color: 'white',
              bgcolor: 'rgba(255,255,255,0.2)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' },
              '&:disabled': { opacity: 0.5 },
            }}
          >
            <RotateCw size={24} />
          </IconButton>
          <IconButton
            onClick={capturePhoto}
            disabled={!!error}
            sx={{
              width: 80,
              height: 80,
              bgcolor: '#F36F40',
              color: 'white',
              border: '4px solid white',
              '&:hover': {
                bgcolor: '#E86F2C',
                transform: 'scale(1.05)',
              },
              '&:disabled': {
                bgcolor: '#ccc',
                borderColor: '#ccc',
              },
            }}
          >
            <Camera size={32} />
          </IconButton>
          <Box sx={{ width: 40 }} /> {/* Spacer */}
        </Box>
      </Box>
    </Modal>
  );
};

export default CameraCapture;
