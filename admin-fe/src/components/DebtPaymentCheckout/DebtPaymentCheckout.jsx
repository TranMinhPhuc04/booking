import { Box, FormControl, FormLabel, TextField, Typography } from '@mui/material';
import React, { useState } from 'react';
import { CheckboxContainer, CustomCheckbox } from '../Modal/ModalAddInstantBooking/style';
import formatCurrency from '../../utils/formatCurrency';
import { useTranslation } from 'react-i18next';

const DebtPaymentCheckout = ({
  paymentMethods,
  selectedPaymentMethod,
  setSelectedPaymentMethod,
  renderImageUploadFields,
  amountDebt,
  setAmountDebt,
  serviceBookingDetail,
  remaining,
}) => {
  const { t } = useTranslation('global');
  // serviceBookingDetail.price
  const [amountDebtError, setAmountDebtError] = useState('');
  return (
    <div>
      <Typography
        sx={{
          fontSize: '18px',
          fontWeight: 600,
          color: '#000000',
          mb: 1,
        }}
      >
        {t('booking.serviceBookingDetail.amountUserPaid')}
      </Typography>
      <TextField
        sx={{ width: '100%', mb: 2 }}
        placeholder={t('booking.serviceBookingDetail.enterAmountToPay')}
        value={amountDebt}
        onChange={e => {
          // Chỉ cho phép nhập số nguyên dương
          const value = e.target.value.replace(/[^0-9]/g, '');
          setAmountDebt(value);
          setAmountDebtError('');
        }}
        onBlur={() => {
          const price = Number.parseFloat(serviceBookingDetail.subtotal_after_discount);
          const remainingValue = Number.parseFloat(remaining);
          const value = Number.parseInt(amountDebt, 10);
          if (!amountDebt) {
            setAmountDebtError(t('booking.serviceBookingDetail.pleaseEnterAmountToPay'));
            return;
          }
          if (Number.isNaN(value) || value < 0) {
            setAmountDebtError(t('booking.serviceBookingDetail.onlyNonNegativeNumbers'));
            return;
          }
          if (value < price) {
            setAmountDebtError(t('booking.serviceBookingDetail.amountMustBeGreaterOrEqual', { price }));
            return;
          }
          if (value > remainingValue) {
            setAmountDebtError(t('booking.serviceBookingDetail.amountMustBeLessOrEqual', { remaining: remainingValue }));
            return;
          }
          setAmountDebtError('');
        }}
        error={!!amountDebtError}
        helperText={amountDebtError}
      />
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
                  selectedPaymentMethod === method.id ? formatCurrency(Number(amountDebt)) : ''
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
    </div>
  );
};

export default DebtPaymentCheckout;
