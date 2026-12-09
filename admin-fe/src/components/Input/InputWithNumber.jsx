import { Box, InputAdornment, TextField, Typography } from '@mui/material';
import React from 'react';

const InputWithNumber = ({
  labelContent,
  placeholder,
  iconStartAdornment,
  name,
  handleChangeFormik,
  onClickLayout,
  disabled,
  value,
  sx,
  formHelpText,
  error,
  readOnly = false,
  onFocus,
}) => {
  // check if onClickLayout is a function
  const onClickLayoutField = typeof onClickLayout === 'function' ? onClickLayout : undefined;

  return (
    <Box onClick={onClickLayoutField}>
      <Typography mb={1} variant="labelInputStyle">
        {labelContent}
      </Typography>
      <TextField
        value={value}
        fullWidth
        name={name}
        placeholder={placeholder}
        inputProps={{
          inputMode: 'decimal',
          pattern: '[+-]?[0-9]*[.,]?[0-9]*',
        }}
        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 }, ...sx }}
        onChange={e => {
          const normalizedValue = e.target.value.replace(',', '.');

          if (handleChangeFormik) {
            handleChangeFormik({
              ...e,
              target: {
                ...e.target,
                name,
                value: normalizedValue,
              },
            });
          }
        }}
        onFocus={onFocus}
        disabled={disabled}
        slotProps={{
          input: {
            readOnly,
            ...(iconStartAdornment && {
              startAdornment: (
                <InputAdornment position="start">{iconStartAdornment}</InputAdornment>
              ),
            }),
          },
        }}
        error={error}
        helperText={formHelpText}
      />
    </Box>
  );
};

export default InputWithNumber;
