/* eslint-disable @typescript-eslint/no-explicit-any */
import { type FC, useState, useEffect } from 'react'
import { ChevronDown } from 'feather-icons-react'
import { type PhoneNumberFieldProps, type CountryFormat } from '@/types'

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

  // When component mounts or when values[name] changes from external source
  useEffect(() => {
    if (values[name]) {
      // If there's a phone number, find the country and set local state
      const country = countries.find((c) => values[name].startsWith(c.dialCode))
      if (country) {
        setSelectedCountry(country)
        // Remove dial code and format the remaining number
        const numberWithoutCode = values[name].slice(country.dialCode.length)
        setLocalPhoneNumber(numberWithoutCode)
      }
    }
  }, [values, name])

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
    if (touched[name] && errors[name]) {
      return errors[name] as string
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
    <div className='flex flex-col gap-1'>
      {/* Phone Input Field */}
      <div className='flex items-center w-full'>
        {/* Country Select */}
        <div className='relative'>
          <select
            value={selectedCountry.code}
            onChange={handleCountryChange}
            className='px-3 py-2 rounded-l-lg border border-gray-300 border-r-0 bg-white focus:outline-none hover:border-gray-400 transition-colors duration-200 appearance-none pr-8'
          >
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                ({country.dialCode})
              </option>
            ))}
          </select>
          <div className='absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none'>
            <ChevronDown size={16} className='text-gray-500' />
          </div>
        </div>

        {/* Phone Number Input */}
        <input
          type='text'
          inputMode='numeric'
          pattern='[0-9]*'
          autoComplete='tel'
          placeholder={`Enter ${selectedCountry.format.minLength} digits`}
          name={name}
          value={localPhoneNumber}
          onChange={handlePhoneChange}
          onBlur={handleBlurEvent}
          className={`flex-1 px-3 py-2 rounded-r-lg border border-gray-300 focus:outline-none hover:border-gray-400 transition-colors duration-200 ${
            touched[name] && errors[name] ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''
          }`}
        />
      </div>

      {/* Helper Text / Error Message */}
      <p className={`mt-1 text-sm ${touched[name] && errors[name] ? 'text-red-500' : 'text-gray-500'}`}>
        {getHelperText()}
      </p>
    </div>
  )
}

export default PhoneNumberField
