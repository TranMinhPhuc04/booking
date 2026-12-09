import React from 'react';
import { Box, Typography } from '@mui/material';

const DragAndDrop = ({
  type = 'file',
  // Props cho file upload
  onFilesDrop,
  accept = '*',
  maxFiles = 1,
  maxSize = 5, // MB
  label = 'Drag & drop files here or click to select',
  helperText = 'Supported formats: All files',
  // Props cho header drag drop
  field,
  headerName,
  onDragStart,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDrop,
  onDragEnd,
  onSort,
  dragOverHeader,
}) => {
  if (type === 'header') {
    return (
      <Box
        draggable
        onDragStart={e => onDragStart(e, field)}
        onDragOver={e => onDragOver(e, field)}
        onDragEnter={e => onDragEnter(e, field)}
        onDragLeave={onDragLeave}
        onDrop={e => onDrop(e, field)}
        onDragEnd={onDragEnd}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          width: '100%',
          padding: '8px',
          cursor: 'move',
          transition: 'all 0.2s ease',
          backgroundColor: dragOverHeader === field ? '#FDD1B3' : 'transparent',
          transform: dragOverHeader === field ? 'scale(1.02)' : 'scale(1)',
          borderRadius: '4px',
          userSelect: 'none',
          '&:hover': {
            '& .sort-icon': {
              opacity: 1,
            },
          },
        }}
      >
        <Typography
          variant="body2"
          sx={{
            flex: 1,
            fontWeight: 'bold',
          }}
        >
          {headerName}
        </Typography>
      </Box>
    );
  }

  // Logic cho file upload
  const handleDragEnter = e => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = e => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragOver = e => {
    e.preventDefault();
    e.stopPropagation();
  };

  const validateFiles = files => {
    const validFiles = [];
    const errors = [];

    Array.from(files).forEach(file => {
      if (accept !== '*' && !file.type.match(accept)) {
        errors.push(`${file.name} is not a supported file type`);
        return;
      }

      if (file.size > maxSize * 1024 * 1024) {
        errors.push(`${file.name} is larger than ${maxSize}MB`);
        return;
      }

      validFiles.push(file);
    });

    if (validFiles.length > maxFiles) {
      errors.push(`Maximum ${maxFiles} files allowed`);
      return { validFiles: [], errors };
    }

    return { validFiles, errors };
  };

  const handleDrop = e => {
    e.preventDefault();
    e.stopPropagation();

    const { files } = e.dataTransfer;
    const { validFiles, errors } = validateFiles(files);

    if (errors.length > 0) {
      console.error(errors);
      return;
    }

    onFilesDrop(validFiles);
  };

  return (
    <Box
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      sx={{
        border: '2px dashed',
        borderColor: 'grey.300',
        borderRadius: 1,
        bgcolor: 'background.paper',
        p: 3,
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        '&:hover': {
          bgcolor: 'action.hover',
          borderColor: 'primary.main',
        },
      }}
    >
      <Typography variant="body1" color="textPrimary" gutterBottom>
        {label}
      </Typography>
      <Typography variant="caption" color="textSecondary">
        {helperText}
      </Typography>
    </Box>
  );
};

export default DragAndDrop;
