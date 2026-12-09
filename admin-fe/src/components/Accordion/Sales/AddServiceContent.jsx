import { Box, Button, IconButton, Typography } from '@mui/material';
import { ArrowLeft } from 'feather-icons-react';
import React, { useEffect, useState } from 'react';
import { LocationServices, Services } from '../../../services';
import { useDispatch, useSelector } from 'react-redux';
import AccordionServiceGroup from './AccordionServiceGroup';
import {
  setBusinessHours,
  setSelectServiceGroup,
  setTabIndexAddBookingSlot,
  setSelectedTimeSlots,
} from '../../../store/reducers/booking.reducer';
import { formLabelStyle } from '../../Modal/ModalAddInstantBooking/style';
import { setTabIndexLayoutBookingLater } from '../../../store/reducers/therapistBooking.reducer';
import { get } from 'lodash';
import { useLocation } from '../../../context/LocationContext';
import { useTranslation } from 'react-i18next';

const AddServiceContent = ({ title, isLater }) => {
  const { t } = useTranslation('global');
  const dispatch = useDispatch();
  const [expand, setExpand] = useState(false);
  const { location } = useLocation();
  const { selectServiceGroup, selectedTherapistRoster } = useSelector(
    state => state.BookingReducer
  );

  const handleGetServiceGroupByLocationId = async () => {
    const res = await Services.getServiceGroupByLocationId(location?.id, {
      therapist_id: selectedTherapistRoster || '',
    });
    dispatch(setSelectServiceGroup(res));
  };

  const getBusinessHours = async () => {
    const res = await LocationServices.getDetailLocation(location?.id);
    dispatch(setBusinessHours(get(res, 'business_hours', {})));
  };

  useEffect(() => {
    handleGetServiceGroupByLocationId();
    getBusinessHours();
  }, [selectedTherapistRoster, location]);

  return (
    <Box
      sx={{
        padding: !title ? '15px 0px 19px 0px' : '0 16px 19px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '23px',
      }}
    >
      {title && (
        <Box>
          {/* Header */}
          <IconButton
            sx={{ height: '44px', padding: '0' }}
            onClick={() => {
              dispatch(setSelectedTimeSlots({})); // Reset selectedTimeSlots khi nhấn back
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
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
            <Typography sx={{ ...formLabelStyle, padding: 0 }}>
              {t('booking.addServiceContent.mostPopular')}
            </Typography>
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
            <Typography sx={{ ...formLabelStyle, padding: 0 }}>
              {t('booking.addServiceContent.others')}
            </Typography>
          </Box>
          {/* <AccordionServiceGroup dataServiceGroup={[]} expand={expand} setExpand={setExpand} /> */}
          {/* <AccordionServiceGroup dataServiceGroup={[]} expand={expand} setExpand={setExpand} /> */}
          {selectServiceGroup?.length > 0
            ? selectServiceGroup?.map(item => {
                return (
                  <AccordionServiceGroup
                    isLater={isLater}
                    key={item.id}
                    dataServiceGroup={item}
                    expand={expand}
                    setExpand={setExpand}
                  />
                );
              })
            : null}
        </Box>
      </Box>
      <Box textAlign={'center'}>
        <Button
          onClick={() => {
            // Không xóa selectedTimeSlots khi nhấn Done để giữ lại các time slot đã chọn
            isLater
              ? dispatch(setTabIndexLayoutBookingLater('add-new-booking'))
              : dispatch(setTabIndexAddBookingSlot(0));
          }}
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
          {t('booking.addServiceContent.done')}
        </Button>
      </Box>
    </Box>
  );
};

export default AddServiceContent;
