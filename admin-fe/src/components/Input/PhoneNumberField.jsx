/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react';
import { Box, Input, MenuItem, Select, Typography, Autocomplete, TextField } from '@mui/material';
import * as Flags from 'country-flag-icons/react/3x2';
import { ArrowDropDown } from '@mui/icons-material';
import { BookingServices } from '../../services/Booking.services';
import useDebounce from '../../hooks/useDebounce';

const countries = [
  {
    code: 'VN',
    name: 'Vietnam',
    dialCode: '+84',
    format: {
      stripLeadingZero: true,
      minLength: 9,
      maxLength: 10,
    },
  },
  {
    code: 'AU',
    name: 'Australia',
    dialCode: '+61',
    format: {
      leadingDigit: '4',
      stripLeadingZero: true,
      minLength: 9,
      maxLength: 9,
    },
  },
  {
    code: 'US',
    name: 'United States',
    dialCode: '+1',
    format: {
      stripLeadingZero: false,
      minLength: 10,
      maxLength: 10,
    },
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    dialCode: '+44',
    format: {
      stripLeadingZero: true,
      minLength: 10,
      maxLength: 10,
    },
  },
  {
    code: 'CA',
    name: 'Canada',
    dialCode: '+1',
    format: {
      stripLeadingZero: false,
      minLength: 10,
      maxLength: 10,
    },
  },
  {
    code: 'FR',
    name: 'France',
    dialCode: '+33',
    format: {
      stripLeadingZero: true,
      minLength: 9,
      maxLength: 9,
    },
  },
  {
    code: 'DE',
    name: 'Germany',
    dialCode: '+49',
    format: {
      stripLeadingZero: true,
      minLength: 10,
      maxLength: 11,
    },
  },
];

const formatPhoneNumber = (number, country) => {
  // Remove all non-digit characters
  const formatted = number.replace(/\D/g, '');

  // Handle leading zero
  // if (country.format.stripLeadingZero && formatted.startsWith('0')) {
  //   formatted = formatted.slice(1);
  // }

  const lead = country?.format?.leadingDigit;
  if (lead) {
    const ok = formatted.startsWith(lead) || formatted.startsWith(`0${lead}`);
    if (!ok) {
      return formatted;
    }
  }

  return formatted;
};

const PhoneNumberField = ({
  name,
  values,
  setFieldValue,
  errors,
  touched,
  handleBlur,
  enableAutocomplete = false,
  onCustomerSelect,
}) => {
  const [localPhoneNumber, setLocalPhoneNumber] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(countries[0]); // Default: Vietnam
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);

  const debouncedPhoneNumber = useDebounce(localPhoneNumber, 300);

  // When component mounts or when values changes from external source
  useEffect(() => {
    if (values) {
      // Nếu có số điện thoại, tìm quốc gia và cập nhật state nội bộ
      const country = countries.find(c => values.startsWith(c.dialCode));
      if (country) {
        setSelectedCountry(country);
        // Xóa mã vùng và định dạng phần số còn lại
        const numberWithoutCode = values.slice(country.dialCode.length);
        setLocalPhoneNumber(numberWithoutCode);
      } else {
        // Nếu không tìm thấy mã quốc gia, xem như số gốc
        setLocalPhoneNumber(values);
      }
    } else {
      setLocalPhoneNumber('');
    }
  }, [values]);

  useEffect(() => {
    if (enableAutocomplete && debouncedPhoneNumber && debouncedPhoneNumber.length >= 1) {
      const formattedNumber = formatPhoneNumber(debouncedPhoneNumber, selectedCountry);
      searchCustomers(formattedNumber);
    } else if (enableAutocomplete) {
      setCustomers([]);
    }
  }, [debouncedPhoneNumber, selectedCountry, enableAutocomplete]);

  const searchCustomers = async phoneNumber => {
    try {
      setLoading(true);
      const response = await BookingServices.searchCustomerByPhone(phoneNumber);
      if (response?.data?.customers) {
        setCustomers(response.data.customers);
      } else {
        setCustomers([]);
      }
    } catch (error) {
      console.error('Error searching customers:', error);
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerSelect = customer => {
    if (onCustomerSelect) {
      onCustomerSelect(customer);
    }
  };

  const handleCountryChange = event => {
    const newCountry = countries.find(c => c.code === event.target.value);
    if (newCountry) {
      setSelectedCountry(newCountry);
      // Update the full phone number with new country code
      const formattedNumber = formatPhoneNumber(localPhoneNumber, newCountry);
      setFieldValue(name, newCountry.dialCode + formattedNumber);
    }
  };

  const handlePhoneChange = e => {
    const newLocalNumber = e.target.value;
    setLocalPhoneNumber(newLocalNumber);

    // Format the number before saving to formik
    const formattedNumber = formatPhoneNumber(newLocalNumber, selectedCountry);
    setFieldValue(name, selectedCountry.dialCode + formattedNumber);
  };

  const handleBlurEvent = e => {
    handleBlur(e);
    // Format the display number on blur
    const formattedNumber = formatPhoneNumber(localPhoneNumber, selectedCountry);
    setLocalPhoneNumber(formattedNumber);
  };

  const getHelperText = () => {
    if (touched && errors) {
      return errors;
    }

    // Show format hint based on country
    const format = selectedCountry.format;
    let hint = `Enter ${format.minLength} digits`;
    if (format.stripLeadingZero) {
      hint += ' (leading 0 will be removed)';
    }
    if (format.leadingDigit) {
      hint += ` starting with ${format.leadingDigit}`;
    }
    return hint;
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      {/* Phone Input Field */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          borderRadius: 3,
          overflow: 'hidden',
          width: '100%',
        }}
      >
        {/* Country Select */}
        <Select
          value={selectedCountry.code}
          onChange={handleCountryChange}
          sx={{
            height: '56px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRight: '1px solid #ccc',
            borderRadius: '12px',
            mr: 1,
            '& .MuiSelect-select': {
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '0 8px',
            },
          }}
          IconComponent={ArrowDropDown}
          renderValue={select => {
            const FlagIcon = Flags[select] || null;
            return <FlagIcon width={20} height={15} style={{ borderRadius: '4px' }} />;
          }}
        >
          {countries.map(country => {
            const FlagIcon = Flags[country.code] || null;
            return (
              <MenuItem
                key={country.code}
                value={country.code}
                sx={{ display: 'flex', gap: 1, alignItems: 'center' }}
              >
                {FlagIcon && <FlagIcon width={20} height={15} style={{ borderRadius: '4px' }} />}
                <Typography variant="body2">{country.name}</Typography>
              </MenuItem>
            );
          })}
        </Select>

        {/* Phone Number Input */}
        {enableAutocomplete ? (
          <Autocomplete
            freeSolo
            options={customers}
            filterOptions={options => options}
            getOptionLabel={option => {
              if (typeof option === 'string') return option;
              // Extract number without dialCode for display
              const phone = option.phone_number;
              const matchingCountry = countries.find(c => phone.startsWith(c.dialCode));
              if (matchingCountry) {
                return phone.replace(matchingCountry.dialCode, '');
              }
              return phone;
            }}
            inputValue={localPhoneNumber}
            isOptionEqualToValue={(option, value) => {
              if (typeof option === 'object' && option !== null) {
                // Extract number without dialCode from customer phone
                const phone = option.phone_number;
                const matchingCountry = countries.find(c => phone.startsWith(c.dialCode));
                const phoneWithoutCode = matchingCountry
                  ? phone.replace(matchingCountry.dialCode, '')
                  : phone;
                return phoneWithoutCode === value;
              }
              return option === value;
            }}
            onChange={(event, newValue) => {
              if (typeof newValue === 'object' && newValue !== null) {
                // User selected a customer from dropdown
                handleCustomerSelect(newValue);

                // Find the correct country based on phone number
                const customerPhone = newValue.phone_number;
                const matchingCountry = countries.find(country =>
                  customerPhone.startsWith(country.dialCode)
                );

                if (matchingCountry) {
                  setSelectedCountry(matchingCountry);
                  // Extract phone number without country code
                  const numberWithoutCode = customerPhone.replace(matchingCountry.dialCode, '');
                  setLocalPhoneNumber(numberWithoutCode);
                } else {
                  // If no matching country found, use current country
                  let numberWithoutCode = customerPhone;
                  if (numberWithoutCode.startsWith(selectedCountry.dialCode)) {
                    numberWithoutCode = numberWithoutCode.replace(selectedCountry.dialCode, '');
                  }
                  setLocalPhoneNumber(numberWithoutCode);
                }

                setFieldValue(name, newValue.phone_number);
              } else if (newValue === null) {
                // User cleared the input
                setLocalPhoneNumber('');
                setFieldValue(name, '');
              }
            }}
            onInputChange={(event, newInputValue, reason) => {
              // Only handle manual input, ignore when selecting from dropdown or resetting
              if (reason === 'input') {
                // Chỉ cho phép nhập số (bao gồm số 0 đầu)
                const numericValue = newInputValue.replace(/[^0-9]/g, '');
                setLocalPhoneNumber(numericValue);
                // Lưu số đầy đủ vào formik (giữ nguyên số 0 đầu)
                const fullPhoneNumber = selectedCountry.dialCode + numericValue;
                setFieldValue(name, fullPhoneNumber);
              } else if (reason === 'clear') {
                setLocalPhoneNumber('');
                setFieldValue(name, '');
              }
            }}
            sx={{
              flex: 1,
              width: '100%',
            }}
            renderInput={params => (
              <TextField
                {...params}
                fullWidth
                placeholder={`Enter ${selectedCountry.format.minLength} digits`}
                name={name}
                onBlur={handleBlurEvent}
                error={touched && Boolean(errors)}
                InputProps={{
                  ...params.InputProps,
                  startAdornment: (
                    <>
                      <span style={{ marginRight: '10px' }}>{selectedCountry.dialCode}</span>
                      {params.InputProps.startAdornment}
                    </>
                  ),
                  inputProps: {
                    ...params.inputProps,
                    inputMode: 'numeric',
                    pattern: '[0-9]*',
                    type: 'tel',
                  },
                }}
                sx={{
                  width: '100%',
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    py: '10px',
                    pr: '14px',
                    pl: '12px',
                    border: '1px solid #ccc',
                    height: '56px',
                    width: '100%',
                  },
                  '& .MuiInputBase-input': {
                    width: '100%',
                  },
                }}
              />
            )}
            renderOption={(props, option, state) => (
              <Box
                component="li"
                {...props}
                key={`${option?.id || option?.phone_number}-${state.inputValue}-${selectedCountry.code}`}
              >
                <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                  <Typography variant="body2" fontWeight={500}>
                    {option.first_name} {option.last_name} - {option.phone_number}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {option.email}
                  </Typography>
                </Box>
              </Box>
            )}
            loading={loading}
            noOptionsText="No customer found"
            loadingText="Loading..."
            ListboxProps={{
              style: {
                maxHeight: 200,
              },
            }}
            inputProps={{
              inputMode: 'numeric',
              pattern: '[0-9]*',
              type: 'tel',
            }}
          />
        ) : (
          <Input
            fullWidth
            placeholder={`Enter ${selectedCountry.format.minLength} digits`}
            startAdornment={<span style={{ marginRight: '10px' }}>{selectedCountry.dialCode}</span>}
            name={name}
            value={localPhoneNumber}
            onChange={handlePhoneChange}
            onBlur={handleBlurEvent}
            error={touched && Boolean(errors)}
            inputProps={{
              inputMode: 'numeric',
              pattern: '[0-9]*',
              type: 'tel',
            }}
            sx={{
              py: '10px',
              pr: '14px',
              pl: '12px',
              border: '1px solid #ccc',
              borderRadius: '12px',
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                border: 'none',
              },
            }}
          />
        )}
      </Box>

      {/* Helper Text / Error Message */}
      <Typography
        variant="caption"
        sx={{
          color: touched && errors ? 'red' : 'textSecondary',
        }}
      >
        {getHelperText()}
      </Typography>
    </Box>
  );
};

export default PhoneNumberField;
