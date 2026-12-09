import React, { memo, useCallback } from 'react';
import {
  FormControl,
  FormLabel,
  FormHelperText,
  Radio,
  RadioGroup,
  Box,
  Typography,
} from '@mui/material';
import { CustomRadio, secondTypographyStyle, thirdTypographyStyle } from './style';
import formatCurrency from '../../../utils/formatCurrency';

const PaymentOptions = memo(({ values, totalAmount, touched, errors, setFieldValue }) => {
  const handlePaymentOptionChange = useCallback(
    e => {
      setFieldValue('paymentOption', e.target.value);
    },
    [setFieldValue]
  );

  return (
    <FormControl
      sx={{
        display: 'flex',
        gap: '16px',
        padding: '0 24px',
      }}
    >
      <RadioGroup
        value={values?.paymentOption}
        onChange={handlePaymentOptionChange ? handlePaymentOptionChange : undefined}
      >
        {/* <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mb: 1,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CustomRadio value="deposit" />
            <Box>
              <Typography sx={secondTypographyStyle}>Deposit</Typography>
              <Typography sx={thirdTypographyStyle}>
                Deposit fee 1 each • min fee 20AUD • 5100
              </Typography>
            </Box>
          </Box>
          <Typography variant="subtitle1">$50.00</Typography>
        </Box> */}

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CustomRadio value="payFull" checked={true} />
            <Box>
              <Typography sx={secondTypographyStyle}>Pay full</Typography>
              <Typography sx={thirdTypographyStyle}>One-time payment</Typography>
            </Box>
          </Box>
          <Typography variant="subtitle1">{formatCurrency(Number(totalAmount))}</Typography>
        </Box>
      </RadioGroup>
      {touched.paymentOption && errors.paymentOption && (
        <FormHelperText>{errors.paymentOption}</FormHelperText>
      )}
    </FormControl>
  );
});

export default PaymentOptions;
