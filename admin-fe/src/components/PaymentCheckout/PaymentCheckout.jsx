import { Box, FormControl, FormLabel, TextField, Typography } from '@mui/material';
import React from 'react';
import formatCurrency from '../../utils/formatCurrency';
import CardBookingIdRoster from '../Card/CardBookingIdRoster';
import { CheckboxContainer, CustomCheckbox } from '../Modal/ModalAddInstantBooking/style';
import { useTranslation } from 'react-i18next';

const PaymentCheckout = ({
  booking,
  paymentMethods,
  setSelectedPaymentMethod,
  selectedPaymentMethod,
  renderImageUploadFields,
}) => {
  const { t } = useTranslation('global');
  return (
    <>
      {Number(booking.balance) > 0 && (
        <FormControl sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <FormLabel
            sx={{
              fontSize: '18px',
              color: '#000000',
              fontWeight: 600,
            }}
          >
            {t('booking.serviceBookingDetail.paymentMethodRequired')}
          </FormLabel>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {paymentMethods.map(method => (
              <Box
                key={method.id}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <CheckboxContainer>
                    <CustomCheckbox
                      size="small"
                      checked={selectedPaymentMethod === method.id}
                      onChange={e => {
                        if (e.target.checked) {
                          setSelectedPaymentMethod(method.id);
                        } else {
                          setSelectedPaymentMethod('');
                        }
                      }}
                    />
                  </CheckboxContainer>
                  <Typography
                    sx={{
                      fontSize: '16px',
                      fontWeight: 600,
                      color: '#000000',
                    }}
                  >
                    {method.label}
                  </Typography>
                </Box>
                <TextField
                  placeholder="$00"
                  value={
                    selectedPaymentMethod === method.id
                      ? formatCurrency(Number(booking.balance))
                      : ''
                  }
                  disabled={true}
                  sx={{
                    width: '120px',
                    '& .MuiInputBase-input': {
                      textAlign: 'right',
                      color: '#000000',
                      '-webkit-text-fill-color': '#000000',
                    },
                    '& .MuiInputBase-input.Mui-disabled': {
                      '-webkit-text-fill-color': '#000000',
                      color: '#000000',
                    },
                  }}
                />
              </Box>
            ))}
          </Box>
        </FormControl>
      )}
    </>
  );
};

export default PaymentCheckout;
