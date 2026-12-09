import React from 'react';
import { Box, Modal, IconButton, Typography } from '@mui/material';
import { X, ChevronLeft, ChevronRight } from 'feather-icons-react';
import { useSelector, useDispatch } from 'react-redux';
import { closeImageModal, setImageModalIndex } from '../../../store/reducers/media.reducer';

const ImageModal = () => {
  const dispatch = useDispatch();
  const { isOpen, imageUrls, currentIndex, title } = useSelector(state => state.MediaReducer);
  const handleClose = () => {
    dispatch(closeImageModal());
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      dispatch(setImageModalIndex(currentIndex - 1));
    }
  };

  const handleNext = () => {
    if (currentIndex < imageUrls.length - 1) {
      dispatch(setImageModalIndex(currentIndex + 1));
    }
  };

  if (!imageUrls || imageUrls.length === 0) return null;

  return (
    <Modal
      open={isOpen}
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
          bgcolor: 'rgba(0, 0, 0, 0.9)',
          width: '100vw',
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Header */}
        <Box
          sx={{
            position: 'absolute',
            top: 20,
            left: 20,
            right: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            zIndex: 1,
          }}
        >
          <Typography variant="h6" sx={{ color: 'white', fontWeight: 600 }}>
            {title} ({currentIndex + 1}/{imageUrls.length})
          </Typography>
          <IconButton onClick={handleClose} sx={{ color: 'white' }}>
            <X size={24} />
          </IconButton>
        </Box>

        {/* Prev Button */}
        {currentIndex > 0 && (
          <IconButton
            onClick={handlePrev}
            sx={{
              position: 'absolute',
              left: 20,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'white',
              bgcolor: 'rgba(0, 0, 0, 0.5)',
              '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.7)' },
            }}
          >
            <ChevronLeft size={32} />
          </IconButton>
        )}
        {/* Next Button */}
        {currentIndex < imageUrls.length - 1 && (
          <IconButton
            onClick={handleNext}
            sx={{
              position: 'absolute',
              right: 20,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'white',
              bgcolor: 'rgba(0, 0, 0, 0.5)',
              '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.7)' },
            }}
          >
            <ChevronRight size={32} />
          </IconButton>
        )}

        {/* Image */}
        <Box
          sx={{
            maxWidth: '90vw',
            maxHeight: '80vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={imageUrls[currentIndex]}
            alt={title}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              borderRadius: '8px',
            }}
          />
        </Box>
      </Box>
    </Modal>
  );
};

export default ImageModal;
