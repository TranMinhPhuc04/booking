import React, { useEffect, useState } from 'react'
import CardBookingIdRoster from '../Card/CardBookingIdRoster'
import { Box, Button, IconButton, InputAdornment, TextField, Typography } from '@mui/material'
import { useSelector } from 'react-redux'
import BadgeStatusRequest from '../Badge/BadgeStatusRequest'
import { Calendar } from 'feather-icons-react'
import moment from 'moment'
import { Clock } from 'feather-icons-react'
import { caculateTotalMinutes } from '../../utils/timeUtils'
import formatCurrency from '../../utils/formatCurrency'
import AddServiceContent from '../Accordion/Sales/AddServiceContent'
import { useDispatch } from 'react-redux'
import { LocationServices, Services } from '../../services'
import { setBusinessHours, setChooseDay, setSelectServiceGroup } from '../../store/reducers/booking.reducer'
import { get } from 'lodash'
import { Search } from 'feather-icons-react'
import { XCircle } from 'feather-icons-react'
import { formLabelStyle } from '../Modal/ModalAddInstantBooking/style'
import AccordionServiceGroup from '../Accordion/Sales/AccordionServiceGroup'
import { BookingServices } from '../../services/Booking.services'

const EditServiceBooking = ({ setTabIndex, handleEditServiceBooking }) => {
  const dispatch = useDispatch();
  const { serviceBooking: serviceBookingDetail, selectNewServiceBooking } = useSelector(state => state.EditServiceBookingReducer);
  const { listTherapist: listTherapistReducer } = useSelector(state => {
    return state.RosterReducer;
  });

  const [expand, setExpand] = useState(false);


  const isCancel = serviceBookingDetail.status_request === 'Rejected';

  const { location, selectServiceGroup, selectedTherapistRoster } = useSelector(
    state => state.BookingReducer
  );

  const handleGetServiceGroupByLocationId = async () => {
    const res = await Services.getServiceGroupByLocationId(location?.value, {
      therapist_id: '',
    });
    dispatch(setSelectServiceGroup(res));
  };

  const getBusinessHours = async () => {
    const res = await LocationServices.getDetailLocation(location?.value);
    dispatch(setBusinessHours(get(res, 'business_hours', {})));
  };

  useEffect(() => {
    handleGetServiceGroupByLocationId();
    getBusinessHours();
  }, [selectedTherapistRoster, location]);

  useEffect(() => {
    const chooseDay = moment(serviceBookingDetail.from_time).format('YYYY-MM-DD');
    dispatch(setChooseDay(chooseDay));
  }, [serviceBookingDetail])

  return (
    <Box px={1} py={2}>
      <Typography fontSize={25} fontWeight={700}>Edit Service Booking</Typography>
      <Box
        sx={{
          backgroundColor: !isCancel ? '#D9C3FF' : '#D1D1D6',
          borderLeftWidth: '3px',
          borderLeftStyle: 'solid',
          borderLeftColor: !isCancel ? '#624C1B' : '#DA1E28',
          padding: '8px 6px 12px 12px',
          position: 'relative',
        }}
      >
        {serviceBookingDetail.status_request !== 'Undentified' && (
          <>
            <Box position={'absolute'} top={10} right={5}>
              {<BadgeStatusRequest status={serviceBookingDetail.status_request} />}
            </Box>

            <Box display={'flex'} gap={1} alignItems={'center'}>
              <Typography
                color="#000000"
                variant="body1"
                fontWeight={'500'}
                fontSize={12}
                display={'flex'}
                alignItems={'center'}
                gap={0.5}
              >
                <Calendar size={11} />{' '}
                {moment(serviceBookingDetail.from_time).format('hh:mm a')}
                {/* {formatServiceTime(listFirstTherapist)} */}
              </Typography>
              <Typography
                color="#000000"
                variant="body1"
                fontWeight={'500'}
                fontSize={12}
                display={'flex'}
                alignItems={'center'}
                gap={0.5}
              >
                {/* lấy thời gian from_time và to_time từ selectedEvent trỏ vào service_bookings */}
                <Clock size={11} />
                {caculateTotalMinutes(
                  serviceBookingDetail.from_time,
                  serviceBookingDetail.to_time
                )}
                m{/* {formatServiceTime(listFirstTherapist)} */}
              </Typography>
            </Box>
          </>
        )}
        <Typography fontSize={14} fontWeight={500}>
          {serviceBookingDetail.service_name}
        </Typography>
        <Typography fontSize={11} fontWeight={400} fontStyle={'italic'}>
          with{' '}
          <Typography fontSize={14} display={'inline'}>
            {listTherapistReducer
              ? listTherapistReducer[serviceBookingDetail.therapist_id]?.name
              : ''}
          </Typography>
        </Typography>
        <Typography variant="body1" fontWeight={'bold'}>
          {formatCurrency(Number(serviceBookingDetail.subtotal_after_discount))}
        </Typography>
      </Box>
      <Box
        sx={{
          padding: "15px 0px 19px 0px",
          display: 'flex',
          flexDirection: 'column',
          gap: '23px',
        }}
      >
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
            {selectServiceGroup?.map(item => {
              return (
                <AccordionServiceGroup
                  isLater={false}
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
            onClick={handleEditServiceBooking}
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
            Update service
          </Button>
        </Box>
      </Box>
    </Box>
  )
}

export default EditServiceBooking