import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  FormControlLabel,
  Checkbox,
  IconButton,
  Avatar,
} from '@mui/material';
import { Close, PersonAdd } from '@mui/icons-material';

const ModalAddRole = ({ open, onClose, onSave }) => {
  const [roleName, setRoleName] = useState('');
  const [fullAccess, setFullAccess] = useState(false);

  const handleSave = () => {
    if (roleName.trim()) {
      onSave({
        roleName: roleName.trim(),
        fullAccess,
      });
      handleClose();
    }
  };

  const handleClose = () => {
    setRoleName('');
    setFullAccess(false);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      PaperProps={{
        sx: {
          width: '400px',
          maxWidth: '400px',
          borderRadius: '16px',
          boxShadow: '0px 3px 3px -1.5px rgba(10, 13, 18, 0.04), 0px 8px 8px -4px rgba(10, 13, 18, 0.03), 0px 20px 24px -4px rgba(10, 13, 18, 0.08)',
          position: 'relative',
          overflow: 'hidden',
        },
      }}
    >

      {/* Header */}
      <DialogTitle
        sx={{
          padding: '24px 24px 0px',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
          <Avatar
            sx={{
              width: 48,
              height: 48,
              backgroundColor: '#F5F5F5',
              border: '1px solid #D5D7DA',
              boxShadow: '0px 1px 2px 0px rgba(10, 13, 18, 0.05), inset 0px -2px 0px 0px rgba(10, 13, 18, 0.05), inset 0px 0px 0px 1px rgba(10, 13, 18, 0.18)',
            }}
          >
            <PersonAdd sx={{ color: '#414651', fontSize: 24 }} />
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography
              variant="h6"
              sx={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#181D27',
                lineHeight: '24px',
                marginBottom: '2px',
              }}
            >
              Add role
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontSize: '14px',
                fontWeight: 400,
                color: '#535862',
                lineHeight: '20px',
              }}
            >
              Add a new role by entering a role name, supporting access control and collaboration.
            </Typography>
          </Box>
          <IconButton
            onClick={handleClose}
            sx={{
              position: 'absolute',
              top: 12,
              right: 12,
              width: 44,
              height: 44,
              borderRadius: '8px',
              '&:hover': {
                backgroundColor: 'rgba(0, 0, 0, 0.04)',
              },
            }}
          >
            <Close sx={{ color: '#A4A7AE', fontSize: 24 }} />
          </IconButton>
        </Box>
      </DialogTitle>

      {/* Content */}
      <DialogContent
        sx={{
          padding: '20px 24px',
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Role Name Input */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Typography
                sx={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#414651',
                  lineHeight: '20px',
                }}
              >
                Role name
              </Typography>
              <TextField
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="Enter a role name"
                fullWidth
                variant="outlined"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '8px',
                    '& fieldset': {
                      borderColor: '#D5D7DA',
                    },
                    '&:hover fieldset': {
                      borderColor: '#A4A7AE',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#F36F40',
                    },
                  },
                  '& .MuiInputBase-input': {
                    fontSize: '16px',
                    fontWeight: 400,
                    color: '#181D27',
                    padding: '12px 16px',
                    '&::placeholder': {
                      color: '#717680',
                      opacity: 1,
                    },
                  },
                }}
              />
            </Box>
          </Box>

          {/* Checkbox */}
          <FormControlLabel
            control={
              <Checkbox
                checked={fullAccess}
                onChange={(e) => setFullAccess(e.target.checked)}
                sx={{
                  color: '#D5D7DA',
                  '&.Mui-checked': {
                    color: '#F36F40',
                  },
                  '& .MuiSvgIcon-root': {
                    fontSize: 16,
                  },
                }}
              />
            }
            label={
              <Box>
                <Typography
                  sx={{
                    fontSize: '14px',
                    fontWeight: 500,
                    color: '#414651',
                    lineHeight: '20px',
                  }}
                >
                  Full access to the system database
                </Typography>
                <Typography
                  sx={{
                    fontSize: '14px',
                    fontWeight: 400,
                    color: '#535862',
                    lineHeight: '20px',
                  }}
                >
                  Including create, delete, and view permissions.
                </Typography>
              </Box>
            }
            sx={{
              alignItems: 'flex-start',
              margin: 0,
              width: '100%',
            }}
          />
        </Box>
      </DialogContent>

      {/* Actions */}
      <DialogActions
        sx={{
          padding: '32px 24px 24px',
          gap: '12px',
        }}
      >
        <Button
          onClick={handleClose}
          variant="outlined"
          fullWidth
          sx={{
            borderRadius: '8px',
            padding: '10px 16px',
            fontSize: '16px',
            fontWeight: 500,
            color: '#414651',
            borderColor: '#D5D7DA',
            textTransform: 'none',
            '&:hover': {
              borderColor: '#A4A7AE',
              backgroundColor: 'rgba(0, 0, 0, 0.04)',
            },
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          fullWidth
          disabled={!roleName.trim()}
          sx={{
            borderRadius: '8px',
            padding: '10px 16px',
            fontSize: '16px',
            fontWeight: 500,
            textTransform: 'none',
            backgroundColor: roleName.trim() ? '#F36F40' : '#F5F5F5',
            color: roleName.trim() ? '#FFFFFF' : '#A4A7AE',
            '&:hover': {
              backgroundColor: roleName.trim() ? '#E55A2B' : '#F5F5F5',
            },
            '&:disabled': {
              backgroundColor: '#F5F5F5 !important',
              color: '#A4A7AE !important',
            },
            '&:not(:disabled)': {
              backgroundColor: '#F36F40',
              color: '#FFFFFF',
              '&:hover': {
                backgroundColor: '#E55A2B',
              },
            },
          }}
        >
          Create new
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ModalAddRole;