import React, { useState, useEffect } from 'react';
import { Menu, MenuItem } from '@mui/material';
import PropTypes from 'prop-types';
import US from '../../assets/svg/Flag/US.svg';
import VN from '../../assets/svg/Flag/VN.svg';
import AU from '../../assets/svg/Flag/AU.svg';
import GB from '../../assets/svg/Flag/GB.svg';

/**
 * InputPhoneNumberCountry Component - Phone input với country selector (Tailwind CSS)
 *
 * Features:
 * - Auto-parse full phone format ("+84987654321" → country: VN, number: "987654321")
 * - User tự chọn country, không auto-detect
 * - Always emit full phone format qua onChange ("+84987654321")
 * - Smart parsing và formatting cho tái sử dụng
 *
 * Usage:
 * <InputPhoneNumberCountry
 *   value="+84987654321"           // Full format hoặc empty
 *   onChange={(e) => {             // Nhận full format
 *     console.log(e.target.value); // "+84987654321"
 *   }}
 * />
 *
 * @param {string} label - Text label hiển thị phía trên input
 * @param {string} name - Name attribute cho formik binding
 * @param {string} value - Full phone format ("+84987654321") hoặc empty
 * @param {Function} onChange - Callback nhận full phone format
 * @param {Function} onBlur - Callback khi blur với full phone format
 * @param {string} errorMessage - Thông báo lỗi
 * @param {boolean} touch - Đã touch input hay chưa
 * @param {boolean} disabled - Disable input
 * @param {boolean} fullWidth - Full width input
 * @param {string} selectedCountry - Fallback country code (default: 'US')
 * @param {Function} onCountryChange - Backward compatibility callback
 * @param {...object} props - Additional props
 */
const InputPhoneNumberCountry = ({
  label = 'Phone number',
  name = '',
  nameContry = '',
  value = '',
  onChange = () => {},
  onBlur = () => {},
  errorMessage = '',
  touch = false,
  disabled = false,
  fullWidth = true,
  selectedCountry = 'US',
  onCountryChange = () => {},
  placeholder = 'Enter phone number',
  ...props
}) => {
  // Country codes mapping cho 4 nước
  const countries = {
    US: { code: '+1', name: 'United States', flag: US },
    VN: { code: '+84', name: 'Vietnam', flag: VN },
    AU: { code: '+61', name: 'Australia', flag: AU },
    GB: { code: '+44', name: 'United Kingdom', flag: GB },
  };

  /**
   * Parse full phone number thành country và number
   * @param {string} fullPhone - "+84987654321"
   * @returns {object} - {country: "VN", number: "987654321"}
   */
  const parsePhoneNumber = (fullPhone = '') => {
    if (!fullPhone || typeof fullPhone !== 'string') {
      return { country: selectedCountry, number: '' };
    }

    // Remove spaces và non-digits trừ +
    const cleanPhone = fullPhone.replace(/[^\d+]/g, '');

    // Check từng country code
    for (const [countryKey, countryData] of Object.entries(countries)) {
      if (cleanPhone.startsWith(countryData.code)) {
        const number = cleanPhone.slice(countryData.code.length);
        return { country: countryKey, number };
      }
    }

    // Nếu không match country code nào, return as-is
    return { country: selectedCountry, number: cleanPhone.replace('+', '') };
  };

  /**
   * Format country + number thành full phone
   * @param {string} countryKey - "VN"
   * @param {string} number - "0342024746" hoặc "342024746"
   * @returns {string} - "+84342024746"
   */
  const formatPhoneNumber = (countryKey, number) => {
    if (!number || !countryKey || !countries[countryKey]) {
      return '';
    }
    let cleanNumber = number.replace(/[^\d]/g, '');

    // Bỏ số 0 đầu tiên nếu có (format nội địa → quốc tế)
    // Áp dụng cho tất cả các nước vì đây là chuẩn quốc tế
    if (cleanNumber.startsWith('0')) {
      cleanNumber = cleanNumber.slice(1);
    }

    return `${countries[countryKey].code}${cleanNumber}`;
  };

  // States
  const hasError = touch && errorMessage;
  const [anchorEl, setAnchorEl] = useState(null);
  const isDropdownOpen = Boolean(anchorEl);

  // Internal states cho component
  const [internalCountry, setInternalCountry] = useState(selectedCountry);

  const [internalNumber, setInternalNumber] = useState('');

  // Parse initial value khi component mount hoặc value thay đổi
  useEffect(() => {
    const parsed = parsePhoneNumber(value);
    // Nếu value rỗng: giữ nguyên country người dùng đã chọn, chỉ reset số
    if (value === '' || parsed.number === '') {
      setInternalNumber('');
      return;
    }
    setInternalCountry(parsed.country);
    setInternalNumber(parsed.number);
  }, [value]);

  const currentCountry = countries[internalCountry] || countries.US;

  const handlePhoneChange = event => {
    const inputValue = event.target.value;

    const cleanNumber = inputValue.replace(/[^\d]/g, '');

    // Update internal number
    setInternalNumber(cleanNumber);

    // KHÔNG auto-detect country - giữ nguyên country user đã chọn
    // User sẽ tự chọn country, validation sẽ kiểm tra số hợp lệ

    // Format và emit full phone number với country hiện tại
    const fullPhone = formatPhoneNumber(internalCountry, cleanNumber);

    // Create synthetic event với full phone format
    const syntheticEvent = {
      ...event,
      target: {
        ...event.target,
        name: name,
        value: fullPhone,
      },
    };

    if (onChange && typeof onChange === 'function') {
      onChange(syntheticEvent);
    }
  };

  const handlePhoneBlur = event => {
    // Create synthetic event với full phone format
    const fullPhone = formatPhoneNumber(internalCountry, internalNumber);
    const syntheticEvent = {
      ...event,
      target: {
        ...event.target,
        name: name,
        value: fullPhone,
      },
    };

    if (onBlur && typeof onBlur === 'function') {
      onBlur(syntheticEvent);
    }
  };

  const handleCountryClick = event => {
    if (!disabled) {
      setAnchorEl(event.currentTarget);
    }
  };

  const handleCountrySelect = countryCode => {
    // Update internal country
    setInternalCountry(countryCode);

    // Format và emit full phone number với country mới
    const fullPhone = formatPhoneNumber(countryCode, internalNumber);

    // Create synthetic event
    const syntheticEvent = {
      target: {
        name: name,
        value: fullPhone,
      },
    };

    // Emit onChange với full format
    if (onChange && typeof onChange === 'function') {
      onChange(syntheticEvent);
    }

    // Backward compatibility
    if (onCountryChange && typeof onCountryChange === 'function') {
      onCountryChange(countryCode);
    }

    setAnchorEl(null);
  };

  const handleDropdownClose = () => {
    setAnchorEl(null);
  };

  // Dynamic classes
  const containerClass = `flex flex-col gap-1.5 ${fullWidth ? 'w-full' : 'w-auto'}`;

  const labelClass = `text-sm font-medium leading-5 flex items-center gap-0.5 ${
    disabled ? 'text-[#A4A7AE]' : 'text-[#414651]'
  }`;

  const inputContainerClass = `
    flex items-stretch rounded-lg transition-all
    ${hasError ? 'border border-[#F04438]' : disabled ? 'border border-[#E9EAEB]' : 'border border-[#D5D7DA]'}
    ${disabled ? 'bg-[#FAFAFA] cursor-not-allowed' : 'bg-white cursor-text'}
    ${!disabled && !hasError ? 'hover:border-[#A4A7AE]' : ''}
    ${!disabled && !hasError ? 'focus-within:border-[#F36F40] focus-within:shadow-[0_0_0_4px_rgba(243,111,64,0.12)]' : ''}
    ${!disabled && hasError ? 'focus-within:shadow-[0_0_0_4px_rgba(240,68,56,0.12)]' : ''}
  `;

  const countryButtonClass = `
    flex items-center gap-0.5 py-2.5 pl-3 pr-0 min-w-[80px] rounded-l-lg
    ${disabled ? 'border-r border-[#E9EAEB] cursor-not-allowed' : 'border-r border-[#D5D7DA] cursor-pointer hover:bg-[#F8F9FA]'}
  `;

  return (
    <div className={containerClass} {...props}>
      {/* Label */}
      {label && (
        <label htmlFor={name || undefined} className={labelClass}>
          {label}
        </label>
      )}

      {/* Input Container */}
      <div className={inputContainerClass}>
        {/* Country Dropdown Section */}
        <button
          type="button"
          onClick={handleCountryClick}
          disabled={disabled}
          name={nameContry}
          className={countryButtonClass}
        >
          {/* Country Flag */}
          <div
            className={`flex items-center gap-1 text-base leading-6 ${disabled ? 'text-[#A4A7AE]' : 'text-[#181D27]'}`}
          >
            <img
              src={currentCountry.flag}
              alt={currentCountry.name}
              className="w-[18px] h-[18px] object-contain shrink-0"
            />
            <span className="text-sm font-medium">{internalCountry}</span>
          </div>

          {/* Chevron Down Icon */}
          <svg
            className={`w-4 h-4 shrink-0 ${disabled ? 'text-[#A4A7AE]' : 'text-[#717680]'}`}
            viewBox="0 0 16 16"
            fill="none"
          >
            <path
              d="M4 6L8 10L12 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Phone Input Section */}
        <div className="flex items-center flex-1 py-2 px-2.5 gap-1">
          {/* Country Code Prefix */}
          <span
            className={`text-base leading-6 whitespace-nowrap ${disabled ? 'text-[#A4A7AE]' : 'text-[#181D27]'}`}
          >
            {currentCountry.code}
          </span>

          {/* Phone Number Input */}
          <input
            type="tel"
            id={name || undefined}
            name={name}
            value={internalNumber}
            onChange={handlePhoneChange}
            onBlur={handlePhoneBlur}
            placeholder={placeholder}
            disabled={disabled}
            className={`
              flex-1 min-w-0 bg-transparent border-none outline-none
              text-base leading-6
              ${disabled ? 'text-[#A4A7AE] cursor-not-allowed' : 'text-[#181D27]'}
              placeholder:text-[#717680]
            `}
          />
        </div>
      </div>

      {/* Error Message */}
      {hasError && <span className="text-sm leading-5 text-[#F04438] mt-1">{errorMessage}</span>}

      {/* Country Dropdown Menu - Giữ nguyên MUI */}
      <Menu
        anchorEl={anchorEl}
        open={isDropdownOpen}
        onClose={handleDropdownClose}
        PaperProps={{
          sx: {
            mt: 1,
            minWidth: '200px',
            maxHeight: '300px',
            boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.15)',
            borderRadius: '8px',
            border: '1px solid #E9EAEB',
          },
        }}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
      >
        {Object.entries(countries).map(([countryCode, country]) => (
          <MenuItem
            key={countryCode}
            onClick={() => handleCountrySelect(countryCode)}
            selected={countryCode === internalCountry}
            sx={{
              fontSize: '14px',
              fontFamily: 'Inter',
              padding: '8px 16px',
              '&:hover': {
                backgroundColor: '#F8F9FA',
              },
              '&.Mui-selected': {
                backgroundColor: '#F36F40',
                color: '#FFFFFF',
                '&:hover': {
                  backgroundColor: '#E55A2B',
                },
              },
            }}
          >
            <div className="flex items-center gap-2 w-full">
              <img
                src={country.flag}
                alt={country.name}
                className="w-[18px] h-[18px] object-contain shrink-0"
              />
              <div className="flex flex-col flex-1">
                <span className="text-sm font-medium">{country.name}</span>
                <span className="text-xs opacity-70">{country.code}</span>
              </div>
              <span className="text-sm font-medium text-[#717680]">{countryCode}</span>
            </div>
          </MenuItem>
        ))}
      </Menu>
    </div>
  );
};

// PropTypes definition
InputPhoneNumberCountry.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string,
  value: PropTypes.string,
  onChange: PropTypes.func,
  onBlur: PropTypes.func,
  errorMessage: PropTypes.string,
  touch: PropTypes.bool,
  disabled: PropTypes.bool,
  fullWidth: PropTypes.bool,
  selectedCountry: PropTypes.string,
  onCountryChange: PropTypes.func,
  placeholder: PropTypes.string,
};

export default InputPhoneNumberCountry;
