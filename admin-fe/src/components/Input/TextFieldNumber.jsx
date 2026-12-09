import { TextField } from '@mui/material';
import React from 'react';

const TextFieldNumber = ({
  placeholder,
  name,
  value,
  onChange,
  onBlur,
  error,
  helperText,
  disabled,
  className,
  type,
  inputProps,
  InputProps,
  label,
}) => {
  const handleChange = e => {
    const normalizedValue = e.target.value.replace(',', '.');

    // Nếu muốn UI cập nhật ngay thì phải set value = normalizedValue
    onChange &&
      onChange({
        ...e,
        target: {
          ...e.target,
          name,
          value: normalizedValue,
        },
      });
  };

  return (
    <TextField
      label={label}
      type={type}
      className={className}
      value={value}
      fullWidth
      name={name}
      placeholder={placeholder}
      inputProps={{
        inputMode: 'decimal',
        pattern: '[+-]?[0-9]*[.,]?[0-9]*',
        ...inputProps,
      }}
      InputProps={InputProps}
      onChange={handleChange}
      onBlur={onBlur}
      disabled={disabled}
      error={error}
      helperText={helperText}
    />
  );
};

export default TextFieldNumber;
