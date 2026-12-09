import React, { memo, useCallback, useState } from 'react';
import { FormControl, FormHelperText, Box, Typography, TextField } from '@mui/material';
import { Field } from 'formik';
import { CheckboxContainer, CustomCheckbox, secondTypographyStyle } from './style';
import formatCurrency from '../../../utils/formatCurrency';

const paymentMethods = [
  { id: 'cash', label: 'Cash' },
  { id: 'card', label: 'Card' },
  { id: 'bank-transfer', label: 'Bank Transfer' },
  { id: 'pay-id', label: 'PayID' },
  // { id: 'stripe', label: 'Stripe' },
  // { id: 'after-pay', label: 'Afterpay' },
];

// Hàm làm tròn số tiền
const roundAmount = amount => {
  return Math.round(amount * 100) / 100;
};

// Hàm tính số tiền sau khi cộng phí
const calculateAmountWithFee = (amount, methodId) => {
  const baseAmount = Number.parseInt(amount) || 0;
  switch (methodId) {
    case 'stripe':
      return roundAmount(baseAmount + baseAmount * 0.04); // Thêm 4% phí
    case 'after-pay':
      return roundAmount(baseAmount + baseAmount * 0.09); // Thêm 9% phí
    default:
      return baseAmount;
  }
};

const PaymentMethods = memo(({ totalAmount = 0, values, touched, errors, setFieldValue }) => {
  const [totalWithFees, setTotalWithFees] = useState(0);
  const [isTotalValid, setIsTotalValid] = useState(false);

  const handlePaymentMethodChange = useCallback(
    methodId => {
      const currentMethod = values.paymentMethod?.[0];

      // Nếu đang chọn phương thức này thì bỏ chọn nó
      if (currentMethod === methodId) {
        setFieldValue('paymentMethod', []);
        setFieldValue(`paymentAmounts.${methodId}`, '');
        setIsTotalValid(false);
        setTotalWithFees(0);
      } else {
        if (currentMethod) {
          setFieldValue(`paymentAmounts.${currentMethod}`, '');
        }
        setFieldValue('paymentMethod', [methodId]);
        setFieldValue(`paymentAmounts.${methodId}`, totalAmount);
        const totalWithFees = calculateAmountWithFee(totalAmount, methodId);
        setTotalWithFees(totalWithFees);
        setIsTotalValid(true);
        setFieldValue('isAmountValid', true);
      }
    },
    [setFieldValue, values.paymentMethod, totalAmount]
  );

  return (
    <FormControl
      sx={{ padding: '0 24px', display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}
      error={touched.paymentMethod && Boolean(errors.paymentMethod)}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {paymentMethods.map(method => (
          <Box
            key={method.id}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 0.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <CheckboxContainer>
                  <CustomCheckbox
                    size="small"
                    checked={values.paymentMethod?.[0] === method.id}
                    onChange={() => handlePaymentMethodChange(method.id)}
                  />
                </CheckboxContainer>
                <Typography sx={secondTypographyStyle}>{method.label}</Typography>
              </Box>
              <Field
                as={TextField}
                name={`paymentAmounts.${method.id}`}
                placeholder="$00"
                size="small"
                disabled={true}
                value={values.paymentMethod?.[0] === method.id ? formatCurrency(totalAmount) : ''}
                sx={{
                  width: '118px',
                  padding: '12px',
                  height: '40px',
                  '&.MuiTextField-root': {
                    padding: 0,
                  },
                  '& .MuiInputBase-input.Mui-disabled': {
                    WebkitTextFillColor: '#000',
                    backgroundColor: '#f5f5f5',
                  },
                }}
              />
            </Box>
            {/* {method.id === 'stripe' && values.paymentMethod?.[0] === 'stripe' && (
              <Typography sx={{ fontSize: '12px', color: '#666', ml: 4 }}>
                * An additional 4% Stripe processing fee will be added to the total payment amount.
              </Typography>
            )}
            {method.id === 'after-pay' && values.paymentMethod?.[0] === 'after-pay' && (
              <Typography sx={{ fontSize: '12px', color: '#666', ml: 4 }}>
                * A 9% Afterpay fee will be added to the total payment amount.
              </Typography>
            )} */}
          </Box>
        ))}
      </Box>
      {isTotalValid && values.paymentMethod?.length > 0 && (
        <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
          <Typography sx={{ fontSize: '14px', fontWeight: 500 }}>
            Total Amount (including fees): {formatCurrency(totalWithFees)}
          </Typography>
        </Box>
      )}
      {touched.paymentMethod && errors.paymentMethod && (
        <FormHelperText>{errors.paymentMethod}</FormHelperText>
      )}
    </FormControl>
  );
});

export default PaymentMethods;
