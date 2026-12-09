import { Search } from '@mui/icons-material';
import { Box, Button, IconButton, InputAdornment, TextField, Typography } from '@mui/material';
import { ArrowLeft, XCircle } from 'feather-icons-react';
import React, { useEffect, useState } from 'react';
import { LocationServices, Services } from '../../../services';
import { useDispatch, useSelector } from 'react-redux';
import AccordionServiceGroup from '../../Accordion/Therapist/AccordionServiceGroup';
import {
  setBusinessHours,
  setListServiceBooking,
  setSelectServiceGroup,
  setTabIndexAddBookingSlot,
  setSelectedTimeSlots,
} from '../../../store/reducers/booking.reducer';
import { formLabelStyle } from '../ModalAddInstantBooking/style';
import { setTabIndexLayoutBookingLater } from '../../../store/reducers/therapistBooking.reducer';
import { get } from 'lodash';

const AddServiceContent = ({ title, isLater }) => {
  const dispatch = useDispatch();
  const [expand, setExpand] = useState(false);
  const { location, selectServiceGroup } = useSelector(state => state.BookingReducer);

  const handleGetServiceGroupByLocationId = async () => {
    const res = await Services.getServiceGroupByLocationId(location?.value);
    dispatch(setSelectServiceGroup(res));
  };

  const getBusinessHours = async () => {
    const res = await LocationServices.getDetailLocation(location?.value);

    dispatch(setBusinessHours(get(res, 'business_hours', {})));
  };

  useEffect(() => {
    handleGetServiceGroupByLocationId();
    getBusinessHours();
  }, []);

  return (
    <Box
      sx={{
        padding: '0 16px 19px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '23px',
      }}
    >
      <Box>
        {/* Header */}
        <IconButton
          sx={{ height: '44px', padding: '0' }}
          onClick={() => {
            // dispatch(setListServiceBooking([]));
            // dispatch(setSelectedTimeSlots({}));
            isLater
              ? dispatch(setTabIndexLayoutBookingLater('add-new-booking'))
              : dispatch(setTabIndexAddBookingSlot(0));
          }}
        >
          <ArrowLeft />
        </IconButton>
        <Typography fontSize={34} fontWeight={600} lineHeight={'51px'}>
          {title}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Search Input */}
        <TextField
          fullWidth
          // value={search}
          // onChange={(e) => setSearch(e.target.value)}
          placeholder="Enter a service"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 3,
              bgcolor: 'neutralLightest',
            },
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={20} color="gray" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton sx={{ padding: '0' }}>
                    <XCircle size={20} color="gray" />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        <Box>
          <Box
            sx={{
              height: '48px',
              width: '100%',
              padding: '0 12px',
              alignItems: 'center',
              display: 'flex',
            }}
          >
            <Typography sx={{ ...formLabelStyle, padding: 0 }}>Most popular</Typography>
          </Box>
          {/* <AccordionServiceGroup dataServiceGroup={[]} expand={expand} setExpand={setExpand} />
          <AccordionServiceGroup dataServiceGroup={[]} expand={expand} setExpand={setExpand} /> */}
          <Box
            sx={{
              height: '48px',
              width: '100%',
              padding: '0 12px',
              alignItems: 'center',
              display: 'flex',
            }}
          >
            <Typography sx={{ ...formLabelStyle, padding: 0 }}>Others</Typography>
          </Box>
          {/* <AccordionServiceGroup dataServiceGroup={[]} expand={expand} setExpand={setExpand} /> */}
          {/* <AccordionServiceGroup dataServiceGroup={[]} expand={expand} setExpand={setExpand} /> */}
          {selectServiceGroup.map(item => {
            return (
              <AccordionServiceGroup
                isLater={isLater}
                key={item.id}
                dataServiceGroup={item}
                expand={expand}
                setExpand={setExpand}
              />
            );
          })}
        </Box>
      </Box>
      <Box textAlign={'center'}>
        <Button
          onClick={() =>
            isLater
              ? dispatch(setTabIndexLayoutBookingLater('add-new-booking'))
              : dispatch(setTabIndexAddBookingSlot(0))
          }
          variant="contained"
          sx={{
            minWidth: '132px',
            background: '#F36F40',
            fontWeight: '600',
            fontSize: '16px',
            borderRadius: '10px',
            color: 'white',
            '&.Mui-disabled': {
              background: '#F36F40',
              color: 'white',
              borderWidth: '2px',
              opacity: '0.5',
              cursor: 'not-allowed',
            },
          }}
        >
          Done
        </Button>
      </Box>
    </Box>
  );
};

export default AddServiceContent;
