import { Box, Button, IconButton, Typography } from '@mui/material';
import React from 'react';
import PersonIcon from '@mui/icons-material/Person';
import editPenIcon from '../../../assets/icon/edit-pen.png';
import moment from 'moment';
import { useSelector } from 'react-redux';
import { get } from 'lodash';
import StaffAddAssignContent from './StaffAddAssignContent';
import AssignAllBookingContent from './AssignAllBookingContent';
const bookingData = [
  {
    id: 1,
    name: 'Alison Brown',
    status: 'Confirmed',
    isVIP: true,
    phone: '+1 (555) 234-5678',
    email: 'sophia.brown@example.com',
    time: {
      from: '5:45pm',
      to: '8:15pm',
    },
    service: 'Lip tattoo, Combination with Henry',
    price: 500,
  },
  {
    id: 2,
    name: 'Robert Johnson',
    status: 'Waiting Confirm',
    isVIP: false,
    phone: '+1 (555) 234-5678',
    email: 'sophia.brown@example.com',
    time: {
      from: '11:15am',
      to: '1:30Pm',
    },
    service: 'Microblading with Henry',
    price: 300,
  },
  {
    id: 3,
    name: 'Richard Thompson',
    status: 'Confirmed',
    isVIP: false,
    phone: '+1 (555) 234-5678',
    email: 'sophia.brown@example.com',
    time: {
      from: '3:15pm',
      to: '5:15pm',
    },
    service: 'Hairstrokes, Tattoo removal with Henry',
    price: 1200,
  },
];

const styleButton = {
  backgroundColor: 'orange.main',
  color: 'white',
  padding: '6px 10px',
  borderRadius: '10px',
  fontWeight: '600',
  fontSize: '14px',
  maxWidth: '90px',
  boxShadow: '0px 1px 2px 1px rgba(7, 71, 163, 0.08)',
  '&:hover': {
    backgroundColor: 'orange.main',
    color: 'white',
  },
};

const StaffAddDetailContent = ({
  activeRemove,
  handleSetContentModalRosterWeek,
  handleCloseModal,
}) => {
  const { bookingScheduleDetail, therapistDetail: therapist } = useSelector(state =>
    get(state, 'RosterReducer', {})
  );

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          backgroundColor: activeRemove ? '#D1D1D6' : '#' + therapist.color,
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
            {therapist.therapist_name}
          </Typography>
          <Typography
            variant="body1"
            component="p"
            sx={{
              fontSize: '12px',
            }}
          >
            {/* {timeFrom} - {timeTo} */}
          </Typography>
        </Box>
        <IconButton>
          <img width={20} height={20} src={editPenIcon} alt="edit-pen" />
        </IconButton>
      </Box>
      <Box
        sx={{
          marginTop: '15px',
        }}
      >
        {bookingScheduleDetail?.service_bookings?.map(item => {
          return (
            <Box
              key={item.booking_id}
              sx={{
                position: 'relative',
                backgroundColor: 'green.light',
                padding: '10px 15px',
                marginBottom: '15px',
                borderLeft: '3px solid #F05123',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Typography
                  sx={{
                    fontWeight: '600',
                  }}
                >
                  {item.booking?.customer_name}
                </Typography>
                {/* {item.isVIP && <Typography sx={{
                  fontWeight: "700",
                  fontStyle: "italic",
                  fontSize: "14px",
                  backgroundColor: "orange.lighter",
                  borderRadius: "12px",
                  padding: "2px 7px 2px 5px",
                  color: 'white'
                }}>VIP</Typography>} */}
              </Box>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: '0px 12px',
                  border: item.status === 'Confirmed' ? '1px solid #34C759' : '1px solid #6D6D6D',
                  color: item.status === 'Confirmed' ? '#34C759' : '#6D6D6D',
                  backgroundColor: item.status === 'Confirmed' ? 'unset' : '#6D6D6D66',
                  fontWeight: '600',
                  borderRadius: '4px',
                  fontSize: '12px',
                  width: 'max-content',
                  marginBottom: '5px',
                }}
              >
                {item?.status === 'Waiting' ? 'Waiting Confirm' : item?.status}
              </Box>
              <Typography
                sx={{
                  fontSize: '11px',
                }}
              >
                {item?.booking?.customer_phone}
              </Typography>
              <Typography
                sx={{
                  fontSize: '11px',
                }}
              >
                {item?.booking?.customer_email}
              </Typography>
              <Typography
                sx={{
                  fontWeight: '600',
                  fontSize: '12px',
                }}
              >
                {moment(item?.from_time).format('HH:mm A')} -{' '}
                {moment(item?.to_time).format('HH:mm A')}
              </Typography>
              <Typography
                sx={{
                  color: '#6D6D6D',
                  fontSize: '12px',
                }}
              >
                {item?.service?.name} with {therapist?.therapist_name}
              </Typography>
              <Typography
                sx={{
                  fontSize: '12px',
                  fontWeight: '600',
                }}
              >
                ${item?.price}
              </Typography>
              <Button
                onClick={() => {
                  handleSetContentModalRosterWeek(
                    <StaffAddAssignContent
                      handleCloseModal={handleCloseModal}
                      schedule={item}
                      bookingData={item}
                    />
                  );
                }}
                sx={{
                  ...styleButton,
                  position: 'absolute',
                  right: '15px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              >
                Assign to
              </Button>
            </Box>
          );
        })}
      </Box>
      <Box
        sx={{ display: 'flex', justifyContent: 'center', marginBottom: '20px', marginTop: '20px' }}
      >
        <Button
          onClick={() => {
            handleSetContentModalRosterWeek(
              <AssignAllBookingContent handleCloseModal={handleCloseModal} />
            );
          }}
          variant="outlined"
          sx={{
            backgroundColor: 'white',
            color: 'orange.main',
            borderRadius: '10px',
            fontSize: '16px',
            fontWeight: '600',
            padding: '4px 23px',
            minWidth: '120px',
            border: '2px solid #F05123',
            '&:hover': {
              border: '2px solid #F05123',
              color: 'orange.main',
            },
          }}
        >
          Assign all bookings
        </Button>
      </Box>
    </>
  );
};

export default StaffAddDetailContent;
