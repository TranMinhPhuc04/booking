import { Box, Button, FormControl, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material';
import React, { useState } from 'react';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useSelector } from 'react-redux';
import { get } from 'lodash';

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

const AssignAllBookingContent = ({ handleCloseModal, }) => {
  const { bookingScheduleDetail } = useSelector((state) => get(state, 'RosterReducer', {}));
  const [selectedStaff, setSelectedStaff] = useState(null);


  return (
    <>
      <Box sx={{
        borderBottom: "1px solid #D4D4D4",
        paddingBottom: "10px",
        width: "80%",
      }}>
        <Typography variant="h5" component="h5">
          Parramatta
        </Typography>
        <Typography variant="body2" component={'p'}>
          Tuesday 21 Jan, 2025
        </Typography>
      </Box>
      <Box sx={{
        marginTop: "10px"
      }}>
        <Typography variant="h5" component="h5">
          Staff:
        </Typography>
        <FormControl
          sx={{
            width: '100%',
            margin: "10px 0",
            '& .MuiFormControlLabel-root': {
              flexDirection: 'row-reverse',
              justifyContent: 'space-between',
            },
          }}
        >
          <RadioGroup
            aria-labelledby="demo-radio-buttons-group-label"
            defaultValue="female"
            value={selectedStaff}
            name="radio-buttons-group"
            onChange={(e) => setSelectedStaff(e.target.value)}
            sx={{
              "& .MuiFormControlLabel-root": {
                marginRight: "0",
                width: "100%",
                marginLeft: "0",
                marginBottom: "10px",
                borderRadius: "12px",
              },
              "& .MuiSvgIcon-root": {
                borderRadius: "50%",
              }
            }}
          >
            <FormControlLabel
              value="PK"
              control={
                <Radio
                  // icon={<CheckBoxOutlineBlankIcon />}
                  checkedIcon={<CheckCircleIcon sx={{ color: '#F05123' }} />}
                />
              }
              sx={{
                border: selectedStaff === "PK" ? "2px solid #F05123" : "1px solid #D1D1D6",
              }}
              label={
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <Box
                    sx={{
                      width: '25px',
                      height: '25px',
                      backgroundColor: 'orange.lighter',
                      borderRadius: '50%',
                      marginLeft: '10px',
                    }}
                  />
                  <Typography variant='h5' component="p">PK</Typography>
                </Box>
              }
            />
            <FormControlLabel
              value="Cherry"
              control={
                <Radio
                  // icon={<CheckBoxOutlineBlankIcon />}
                  checkedIcon={<CheckCircleIcon sx={{ color: '#F05123' }} />}
                />
              }
              sx={{
                border: selectedStaff === "Cherry" ? "2px solid #F05123" : "1px solid #D1D1D6",
              }}
              label={
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <Box
                    sx={{
                      width: '25px',
                      height: '25px',
                      backgroundColor: 'orange.lighter',
                      borderRadius: '50%',
                      marginLeft: '10px',
                    }}
                  />
                  <Typography variant='h5' component="p">Cherry</Typography>
                </Box>
              }
            />
          </RadioGroup>
        </FormControl>
      </Box >
      <Box sx={{
        display: "flex",
        justifyContent: "center",
        marginBottom: "20px"
      }}>
        <Button variant="contained" sx={styleButton}>
          Confirm
        </Button>
      </Box>
    </>
  );
};

export default AssignAllBookingContent;
