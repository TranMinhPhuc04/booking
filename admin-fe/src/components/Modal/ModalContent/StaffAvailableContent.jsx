import React from 'react';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';
import { Box, Button, IconButton, Typography } from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import editPenIcon from '../../../assets/icon/edit-pen.png';

const styleButton = {
  backgroundColor: 'orange.main',
  color: 'white',
  padding: '6px 25px',
  borderRadius: '10px',
  fontWeight: '600',
  fontSize: '16px',
  minWidth: '120px',
  boxShadow: '0px 1px 2px 1px rgba(7, 71, 163, 0.08)',
  '&:hover': {
    backgroundColor: 'orange.main',
  },
};

const StaffAvailableContent = ({ color = '#FFB6B6', name, timeFrom, timeTo, activeRemove }) => {
  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          backgroundColor: activeRemove ? '#D1D1D6' : color,
          padding: '10px',
          borderRadius: '12px',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <Box
            sx={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              backgroundColor: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PersonIcon sx={{ fontSize: 14 }} />
          </Box>
          <Typography
            variant="h5"
            component="h4"
            sx={{
              fontSize: '14px',
            }}
          >
            {name}
          </Typography>
          <Typography
            variant="body1"
            component="p"
            sx={{
              fontSize: '12px',
            }}
          >
            {timeFrom} - {timeTo}
          </Typography>
        </Box>

      </Box>
      <Typography
        variant="h5"
        component="h5"
        sx={{
          fontSize: '14px',
          fontWeight: '600',
          margin: '10px 0',
          textAlign: 'left',
        }}
      >
        Updated schedule:
      </Typography>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          justifyContent: 'center',
          marginBottom: '30px',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {/* auto complete for hour */}
          <Autocomplete
            freeSolo
            disablePortal
            disableClearable
            value={9}
            options={Array.from({ length: 12 }, (_, i) => i + 1)}
            sx={{ width: 50 }}
            renderInput={(params) => (
              <TextField
                sx={{
                  '& .MuiInputBase-root': {
                    borderRadius: '12px 0 0 12px',
                    justifyContent: 'center',
                  },
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderRight: 'none',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#d9d9d9',
                  },
                  '& .MuiInputBase-input': {
                    textAlign: 'center',
                  },
                }}
                {...params}
              />
            )}
          />
          {/* auto complete for minute */}
          <Autocomplete
            freeSolo
            disablePortal
            disableClearable
            value={30}
            options={Array.from({ length: 60 }, (_, i) => i)}
            sx={{ width: 50 }}
            renderInput={(params) => (
              <TextField
                sx={{
                  '& .MuiInputBase-root': {
                    borderRadius: '0 0 0 0',
                    justifyContent: 'center',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#d9d9d9',
                  },
                  '& .MuiInputBase-input': {
                    textAlign: 'center',
                  },
                }}
                {...params}
              />
            )}
          />
          {/* auto complete for am/pm */}
          <Autocomplete
            freeSolo
            disablePortal
            disableClearable
            value="am"
            options={['am', 'pm']}
            sx={{ width: 50 }}
            renderInput={(params) => (
              <TextField
                sx={{
                  '& .MuiInputBase-root': {
                    borderRadius: '0 12px 12px 0',
                    justifyContent: 'center',
                  },
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderLeft: 'none',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#d9d9d9',
                  },
                  '& .MuiInputBase-input': {
                    textAlign: 'center',
                  },
                }}
                {...params}
              />
            )}
          />
        </Box>
        <span>to</span>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {/* auto complete for hour */}
          <Autocomplete
            freeSolo
            disablePortal
            disableClearable
            value={9}
            options={Array.from({ length: 12 }, (_, i) => i + 1)}
            sx={{ width: 50 }}
            renderInput={(params) => (
              <TextField
                sx={{
                  '& .MuiInputBase-root': {
                    borderRadius: '12px 0 0 12px',
                    justifyContent: 'center',
                  },
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderRight: 'none',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#d9d9d9',
                  },
                  '& .MuiInputBase-input': {
                    textAlign: 'center',
                  },
                }}
                {...params}
              />
            )}
          />
          {/* auto complete for minute */}
          <Autocomplete
            freeSolo
            disablePortal
            disableClearable
            value={30}
            options={Array.from({ length: 60 }, (_, i) => i)}
            sx={{ width: 50 }}
            renderInput={(params) => (
              <TextField
                sx={{
                  '& .MuiInputBase-root': {
                    borderRadius: '0 0 0 0',
                    justifyContent: 'center',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#d9d9d9',
                  },
                  '& .MuiInputBase-input': {
                    textAlign: 'center',
                  },
                }}
                {...params}
              />
            )}
          />
          {/* auto complete for am/pm */}
          <Autocomplete
            freeSolo
            disablePortal
            disableClearable
            value="am"
            options={['am', 'pm']}
            sx={{ width: 50 }}
            renderInput={(params) => (
              <TextField
                sx={{
                  '& .MuiInputBase-root': {
                    borderRadius: '0 12px 12px 0',
                    justifyContent: 'center',
                  },
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderLeft: 'none',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#d9d9d9',
                  },
                  '& .MuiInputBase-input': {
                    textAlign: 'center',
                  },
                }}
                {...params}
              />
            )}
          />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '20px' }}>
        <Button variant="contained" sx={styleButton}>
          Save
        </Button>
        <Button
          variant="outlined"
          sx={{
            backgroundColor: 'white',
            color: 'black',
            borderRadius: '10px',
            fontSize: '16px',
            fontWeight: '600',
            padding: '6px 23px',
            minWidth: '120px',
            border: '1px solid #D4D4D4',
            '&:hover': {
              border: '1px solid #D4D4D4',
              color: 'black',
            },
          }}
        >
          Cancel
        </Button>
      </Box>
    </>
  );
};

export default StaffAvailableContent;
