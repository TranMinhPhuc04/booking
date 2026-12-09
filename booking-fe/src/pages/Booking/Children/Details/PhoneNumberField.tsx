/* eslint-disable @typescript-eslint/no-explicit-any */
import { type FC, useState, useEffect } from 'react'
import { Box, Input, MenuItem, Select, Typography } from '@mui/material'
import { FormikProps } from 'formik'
import { IBookingDetail } from '../../../../types/pages/bookingDetails'
import * as Flags from 'country-flag-icons/react/3x2'
import { ArrowDropDown } from '@mui/icons-material'

interface PhoneNumberFieldProps {
  name: string
  formik: FormikProps<IBookingDetail>
}

interface CountryFormat {
  code: string
  name: string
  dialCode: string
  format: {
    leadingDigit?: string
    stripLeadingZero: boolean
    minLength: number
    maxLength: number
  }
}

const countries: CountryFormat[] = [
  {
    code: 'AU',
    name: 'Australia',
    dialCode: '+61',
    format: {
      leadingDigit: '4',
      stripLeadingZero: true,
      minLength: 9,
      maxLength: 9
    }
  },
  {
    code: 'US',
    name: 'United States',
    dialCode: '+1',
    format: {
      stripLeadingZero: false,
      minLength: 10,
      maxLength: 10
    }
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    dialCode: '+44',
    format: {
      stripLeadingZero: true,
      minLength: 10,
      maxLength: 10
    }
  },
  {
    code: 'CA',
    name: 'Canada',
    dialCode: '+1',
    format: {
      stripLeadingZero: false,
      minLength: 10,
      maxLength: 10
    }
  },
  {
    code: 'FR',
    name: 'France',
    dialCode: '+33',
    format: {
      stripLeadingZero: true,
      minLength: 9,
      maxLength: 9
    }
  },
  {
    code: 'DE',
    name: 'Germany',
    dialCode: '+49',
    format: {
      stripLeadingZero: true,
      minLength: 10,
      maxLength: 11
    }
  }
]

const formatPhoneNumber = (number: string, country: CountryFormat): string => {
  // Remove all non-digit characters
  let formatted = number.replace(/\D/g, '')

  // Handle leading zero
  if (country.format.stripLeadingZero && formatted.startsWith('0')) {
    formatted = formatted.slice(1)
  }

  // Handle specific country format
  if (country.format.leadingDigit && !formatted.startsWith(country.format.leadingDigit)) {
    // If number doesn't start with required digit (e.g., '4' for AU), might be invalid
    return formatted
  }

  return formatted
}

const PhoneNumberField: FC<PhoneNumberFieldProps> = ({ name, formik }) => {
  const { values, setFieldValue, errors, touched, handleBlur } = formik
  const [localPhoneNumber, setLocalPhoneNumber] = useState('')
  const [selectedCountry, setSelectedCountry] = useState(countries[0]) // Default: Australia

  // When component mounts or when values.phoneNumber changes from external source
  useEffect(() => {
    if (values.phoneNumber) {
      // If there's a phone number, find the country and set local state
      const country = countries.find((c) => values.phoneNumber.startsWith(c.dialCode))
      if (country) {
        setSelectedCountry(country)
        // Remove dial code and format the remaining number
        const numberWithoutCode = values.phoneNumber.slice(country.dialCode.length)
        setLocalPhoneNumber(numberWithoutCode)
      }
    }
  }, [values.phoneNumber])

  const handleCountryChange = (event: any) => {
    const newCountry = countries.find((c) => c.code === event.target.value)
    if (newCountry) {
      setSelectedCountry(newCountry)
      // Update the full phone number with new country code
      const formattedNumber = formatPhoneNumber(localPhoneNumber, newCountry)
      setFieldValue(name, newCountry.dialCode + formattedNumber)
    }
  }

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newLocalNumber = e.target.value
    setLocalPhoneNumber(newLocalNumber)

    // Format the number before saving to formik
    const formattedNumber = formatPhoneNumber(newLocalNumber, selectedCountry)
    setFieldValue(name, selectedCountry.dialCode + formattedNumber)
  }

  const handleBlurEvent = (e: React.FocusEvent<HTMLInputElement>) => {
    handleBlur(e)
    // Format the display number on blur
    const formattedNumber = formatPhoneNumber(localPhoneNumber, selectedCountry)
    setLocalPhoneNumber(formattedNumber)
  }

  const getHelperText = () => {
    if (touched.phoneNumber && errors.phoneNumber) {
      return errors.phoneNumber
    }

    // Show format hint based on country
    const format = selectedCountry.format
    let hint = `Enter ${format.minLength} digits`
    if (format.stripLeadingZero) {
      hint += ' (leading 0 will be removed)'
    }
    if (format.leadingDigit) {
      hint += ` starting with ${format.leadingDigit}`
    }
    return hint
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {/* Phone Input Field */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          borderRadius: 3,
          overflow: 'hidden',
          width: '100%'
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
              padding: '0 8px'
            }
          }}
          IconComponent={ArrowDropDown}
          renderValue={(select) => {
            const FlagIcon = (Flags as any)[select] || null
            return <FlagIcon width={20} height={15} style={{ borderRadius: '4px' }} />
          }}
        >
          {countries.map((country) => {
            const FlagIcon = (Flags as any)[country.code] || null
            return (
              <MenuItem key={country.code} value={country.code} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                {FlagIcon && <FlagIcon width={20} height={15} style={{ borderRadius: '4px' }} />}
                <Typography variant='body2'>{country.name}</Typography>
              </MenuItem>
            )
          })}
        </Select>

        {/* Phone Number Input */}
        <Input
          fullWidth
          placeholder={`Enter ${selectedCountry.format.minLength} digits`}
          startAdornment={<span style={{ marginRight: '10px' }}>{selectedCountry.dialCode}</span>}
          name={name}
          value={localPhoneNumber}
          onChange={handlePhoneChange}
          onBlur={handleBlurEvent}
          error={touched.phoneNumber && Boolean(errors.phoneNumber)}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 3,
              border: 'none'
            }
          }}
        />
      </Box>

      {/* Helper Text / Error Message */}
      <Typography variant='caption' color={touched.phoneNumber && errors.phoneNumber ? 'error' : 'textSecondary'}>
        {getHelperText()}
      </Typography>
    </Box>
  )
}

export default PhoneNumberField
