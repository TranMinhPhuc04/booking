import moment from 'moment';
import React from 'react';
import formatCurrency from '../../utils/formatCurrency';
import { Box, Typography } from '@mui/material';
import { Calendar as CalendarIcon } from 'feather-icons-react';
import { Clock } from 'feather-icons-react';
import BadgeStatusRequestIcon from '../Badge/BadgeStatusRequestIcon';
import { usePermissions } from '../../context/PermissionContext';

const CardCalendar = ({ nameCustomer, service, service_bookings, start, end }) => {
  const { canView } = usePermissions();
  const viewClientInformation = canView('booking', 'client-information');
  return (
    <>
      <Box
        display={'flex'}
        flexDirection={'column'}
        justifyContent={'space-between'}
        height={'100%'}
      >
        <Box>
          {viewClientInformation && (
            <Typography fontSize={12} fontWeight={700} color={'#000'} lineHeight={'18px'}>
              {nameCustomer}
            </Typography>
          )}

          <Typography
            fontSize={11}
            fontWeight={400}
            color={'#000'}
            lineHeight={'16px'}
            display={'flex'}
            alignItems={'center'}
            gap={1}
          >
            <Typography
              component={'span'}
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 0.5,
                fontSize: { xs: 10, md: 12 },
              }}
            >
              <CalendarIcon size={10} /> {moment(start).format('hh:mm A')}
            </Typography>
            <Typography
              component={'span'}
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 0.5,
                fontSize: { xs: 10, md: 12 },
              }}
            >
              <Clock size={10} /> {moment(end).format('hh:mm A')}
            </Typography>
          </Typography>
          <Typography
            fontSize={12}
            fontWeight={400}
            color={'#000'}
            lineHeight={'18px'}
            className="line-clamp-1"
          >
            {service}
          </Typography>
        </Box>
        <Typography fontSize={12} fontWeight={700} color={'#000'} lineHeight={'18px'}>
          {formatCurrency(Number(service_bookings?.subtotal_after_discount || 0))}
        </Typography>
      </Box>
      <div
        style={{
          position: 'absolute',
          top: 1,
          right: 1,
          width: '24px',
          height: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <BadgeStatusRequestIcon status={service_bookings.status_request} />
      </div>
    </>
  );
};

export default CardCalendar;
