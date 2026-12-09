import { Box, Typography } from '@mui/material';
import { Mail, Phone } from 'feather-icons-react';
import { get } from 'lodash';
import React from 'react';
import { useTranslation } from 'react-i18next';

const CardInformationRoster = ({ booking, canViewClientInformation }) => {
  const { t } = useTranslation('global');
  const isTherapist = false;
  console.log(booking, 'CardInformationRoster');

  const paymentMethod = get(booking, 'payment_method', '');
  const isPayAtSalon = paymentMethod === 'pay-at-salon';

  return (
    <Box flex={1} display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
      <Box>
        <Box display={'flex'} alignItems={'center'} gap={1} flexWrap={'wrap'}>
          <Typography variant="h5" fontSize={14} fontWeight={'700'} color="#000000">
            <Typography fontSize={12} fontWeight={400} fontStyle={'italic'} display={'inline'}>
              {t('booking.serviceBookingDetail.customer')}:
            </Typography>{' '}
            {get(booking, 'first_name', '')} {get(booking, 'last_name', '')}
          </Typography>
          {isPayAtSalon && (
            <Box
              sx={{
                px: 1,
                py: 0.25,
                bgcolor: '#fef6ee',
                border: '1px solid #f9dbaf',
                borderRadius: '12px',
              }}
            >
              <Typography fontSize={10} fontWeight={500} color="#b93815">
                {t('booking.serviceBookingDetail.payAtSalon')}
              </Typography>
            </Box>
          )}
        </Box>
        {canViewClientInformation && (
          <Box width={'100%'} display={'flex'} gap={1} alignItems={'center'}>
            <Typography
              color="#000000"
              variant="body1"
              fontSize={12}
              lineHeight={1.2}
              display={'flex'}
              alignItems={'center'}
              gap={0.5}
            >
              <Phone size={11} /> {get(booking, 'phone', '')}
            </Typography>
            {get(booking, 'email', '') && (
              <Typography
                color="#000000"
                variant="body1"
                fontSize={12}
                lineHeight={1.2}
                display={'flex'}
                alignItems={'center'}
                gap={0.5}
              >
                <Mail size={12} /> {get(booking, 'email', '')}
              </Typography>
            )}
          </Box>
        )}
      </Box>
      <Box>
        {/* <Edit2 onClick={() => {
          if (handleGetDataForEditServiceBooking) {
            handleGetDataForEditServiceBooking()
          }
        }} /> */}
      </Box>
    </Box>
  );
};

export default CardInformationRoster;
