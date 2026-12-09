import React, { memo, useCallback, useState } from 'react';
import { FormControl, FormHelperText, Box, Typography, TextField } from '@mui/material';
import { Field } from 'formik';
import {
  CheckboxContainer,
  CustomCheckbox,
  secondTypographyStyle,
} from '../ModalAddInstantBooking/style';

const paymentMethods = [
  { id: 'cash', label: 'Cash' },
  { id: 'card', label: 'Card' },
  { id: 'bankTransfer', label: 'Bank Transfer' },
  { id: 'payID', label: 'PayID' },
  { id: 'stripe', label: 'Stripe' },
  { id: 'afterPay', label: 'Afterpay' },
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
    case 'afterPay':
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
        // Reset amount của phương thức bị bỏ chọn
        setFieldValue(`paymentAmounts.${methodId}`, '');
        setIsTotalValid(false);
      } else {
        // Nếu chọn phương thức khác thì reset phương thức cũ
        if (currentMethod) {
          setFieldValue(`paymentAmounts.${currentMethod}`, '');
        }
        // Chọn phương thức mới
        setFieldValue('paymentMethod', [methodId]);
      }
    },
    [setFieldValue, values.paymentMethod]
  );

  const handleAmountChange = useCallback(
    (methodId, amount) => {
      // Update the amount for the selected method
      setFieldValue(`paymentAmounts.${methodId}`, amount);

      const currentAmount = Number.parseInt(amount) || 0;
      const isValid = currentAmount === totalAmount;
      setIsTotalValid(isValid);

      // Tính tổng số tiền bao gồm phí
      const totalWithFees = calculateAmountWithFee(currentAmount, methodId);
      setTotalWithFees(totalWithFees);

      // Kiểm tra xem số tiền có bằng totalAmount không
      setFieldValue('isAmountValid', isValid);
    },
    [setFieldValue, totalAmount]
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
                disabled={values.paymentMethod?.[0] !== method.id}
                onChange={e => handleAmountChange(method.id, e.target.value)}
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
            {method.id === 'stripe' && values.paymentMethod?.[0] === 'stripe' && (
              <Typography sx={{ fontSize: '12px', color: '#666', ml: 4 }}>
                * An additional 4% Stripe processing fee will be added to the total payment amount.
              </Typography>
            )}
            {method.id === 'afterPay' && values.paymentMethod?.[0] === 'afterPay' && (
              <Typography sx={{ fontSize: '12px', color: '#666', ml: 4 }}>
                * A 9% Afterpay fee will be added to the total payment amount.
              </Typography>
            )}
          </Box>
        ))}
      </Box>
      {isTotalValid && values.paymentMethod?.length > 0 && (
        <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
          <Typography sx={{ fontSize: '14px', fontWeight: 500 }}>
            Total Amount (including fees): ${roundAmount(totalWithFees)}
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
