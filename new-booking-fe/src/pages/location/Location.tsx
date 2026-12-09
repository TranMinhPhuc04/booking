import { CircularImage, Button } from '@/components'
import { useState, useEffect } from 'react'
import { Mail as MailIcon, Phone as PhoneIcon } from 'feather-icons-react'
import { get } from 'lodash'
import { formatPhoneNumber } from '@/utils'
import { GooglePin, SectionBackground } from '@/assets/imgs'
import { useAppSelector, useAppDispatch } from '@/store'
import { fetchLocations, setSelectedLocation, fetchServiceGroupsByLocationId } from '@/store/slice'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useConfig } from '@/context/ConfigContext'
import type { LocationItemProps } from '@/types'
import { Select, MenuItem, InputAdornment, CircularProgress, Box } from '@mui/material'

// Location Item Component

const LocationItem = ({ location, onClick, className = '', isShowContact = false }: LocationItemProps) => {
  const { name, address, contact } = location
  return (
    <div className='w-full'>
      <div className={`flex items-start pt-2 pb-4 pl-2 pr-6 cursor-pointer ${className}`} onClick={onClick}>
        <div className='w-6 h-6 bg-white flex items-center justify-center mr-3'>
          <img src={GooglePin} alt='Location' className='w-5 h-5' />
        </div>
        <div className='flex-1 text-left text-wrap text-sm'>
          <div className='text-gray-900'>{name}</div>
          <div className='text-gray-500'>
            {address.street}, {address.city}, {address.state} {address.postal_code}
          </div>
        </div>
      </div>
      {isShowContact && (
        <div className='flex items-center justify-center gap-2'>
          <a
            href={get(contact, 'email') ? `mailto:${get(contact, 'email')}` : '#'}
            className={`bg-[#FEF3EC] text-center px-2 py-1 rounded-lg border ${
              get(contact, 'email')
                ? 'border-orange-500 text-orange-500'
                : 'border-gray-200 text-gray-400 cursor-not-allowed'
            }`}
            aria-disabled={!get(contact, 'email')}
          >
            <div className='flex items-center justify-center gap-2'>
              <MailIcon size={16} />
              {get(contact, 'email', '')}
            </div>
          </a>
          <a
            href={get(contact, 'phone_number') ? `tel:${formatPhoneNumber(get(contact, 'phone_number'))}` : '#'}
            className={`bg-[#FEF3EC] text-center px-2 py-1 rounded-lg border ${
              get(contact, 'phone_number')
                ? 'border-orange-500 text-orange-500'
                : 'border-gray-200 text-gray-400 cursor-not-allowed'
            }`}
            aria-disabled={!get(contact, 'phone_number')}
          >
            <div className='flex items-center justify-center h-6'>
              <PhoneIcon size={16} />
              <span></span>
            </div>
          </a>
        </div>
      )}
    </div>
  )
}

const Location = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const locationFromQuery = searchParams.get('location')
  const { name, logo } = useConfig()
  const dispatch = useAppDispatch()
  const { locations, selectedLocation, isLoadingLocations } = useAppSelector((state) => state.booking)
  const [isButtonDisabled, setIsButtonDisabled] = useState(false)

  // Không cần lưu recent nữa vì Redux Persist đã tự động lưu selectedLocation

  // Xử lý tự động set selectedLocation từ query parameter
  useEffect(() => {
    const locationId = locationFromQuery

    if (locationId && !selectedLocation) {
      // Nếu có locationId từ query parameter và chưa có selectedLocation
      if (locations.length > 0) {
        // Nếu đã có danh sách locations, tìm location theo ID
        const foundLocation = locations.find((loc) => loc.id === locationId)
        if (foundLocation) {
          dispatch(setSelectedLocation(foundLocation))
        }
      } else {
        // Nếu chưa có danh sách locations, fetch locations trước
        dispatch(fetchLocations()).then((result) => {
          if (result.payload && Array.isArray(result.payload)) {
            const foundLocation = result.payload.find((loc: any) => loc.id === locationId)
            if (foundLocation) {
              dispatch(setSelectedLocation(foundLocation))
            }
          }
        })
      }
    }
  }, [locationFromQuery, selectedLocation, locations, dispatch])

  const handleContinue = async () => {
    if (!selectedLocation || isButtonDisabled) return

    // Disable button ngay lập tức
    setIsButtonDisabled(true)

    try {
      await dispatch(fetchServiceGroupsByLocationId({ locationId: selectedLocation.id, query: {} })).unwrap()
      navigate('/services')
    } catch (error) {
      navigate('/services')
    }
  }

  // Handle location selection
  const handleLocationSelect = (location: any) => {
    dispatch(setSelectedLocation(location))
  }

  return (
    <div className='w-full h-full flex flex-row items-center justify-center'>
      <div className='w-full h-full flex-1 flex flex-col items-center justify-center px-8'>
        <div className='flex flex-1 flex-col items-start justify-center w-full gap-4  max-w-96 max-h-96'>
          {/* Logo Section */}
          <div className='flex flex-col items-center'>
            <CircularImage src={logo} alt={name} size='xl' className='border-2 border-black' />
          </div>

          {/* Welcome Message */}
          <div className='self-stretch text-2xl font-semibold'>
            <h2>
              Welcome to <span className='text-orange-500'>{name}</span>
            </h2>
            <p>Let's book your relaxing time</p>
          </div>

          <div className='text-sm text-gray-500'>
            Pick a location, choose a time, confirm your booking, and receive instant confirmation.
          </div>

          {/* Location Selector */}
          <div className='flex flex-col gap-1.5 w-full'>
            <div className='text-sm'>Select booking location</div>
            <Select
              fullWidth
              value={selectedLocation?.id || ''}
              onChange={(e) => {
                const locationId = e.target.value
                const location = locations.find((opt) => opt.id === locationId)
                if (location) handleLocationSelect(location)
              }}
              onOpen={() => {
                if (locations.length === 0) dispatch(fetchLocations())
              }}
              displayEmpty
              renderValue={() => <div className='text-sm'>Pick a location</div>}
              startAdornment={
                <InputAdornment position='start'>
                  <img src={GooglePin} alt='Location' className='w-5 h-5 mr-1' />
                </InputAdornment>
              }
              sx={{
                borderRadius: '0.5rem',
                bgcolor: 'white',
                '& .MuiSelect-select': {
                  pr: '14px',
                  py: '10px'
                }
              }}
              MenuProps={{
                PaperProps: {
                  elevation: 0,
                  sx: {
                    mt: 1,
                    borderRadius: '0.5rem',
                    border: '1px solid #D1D5DB',
                    overflow: 'hidden',
                    '& .MuiMenuItem-root.Mui-selected': {
                      backgroundColor: 'transparent !important'
                    }
                  }
                }
              }}
            >
              {isLoadingLocations ? (
                <MenuItem value='' sx={{ p: 2 }}>
                  <Box className='flex items-center justify-center gap-2 w-full'>
                    <CircularProgress size={20} thickness={4} sx={{ color: '#f97316' }} />
                  </Box>
                </MenuItem>
              ) : (
                [
                  selectedLocation && (
                    <MenuItem key='selected' value='' sx={{ p: 0 }} className='flex flex-col'>
                      <div className='w-full text-left text-sm px-3 pt-2 font-normal'>Selected</div>
                      <LocationItem
                        location={selectedLocation}
                        onClick={() => handleLocationSelect(selectedLocation)}
                        className={'border-b border-gray-100'}
                      />
                    </MenuItem>
                  ),
                  ...locations
                    .filter((option) => option.id !== selectedLocation?.id) // Loại bỏ location đã chọn khỏi danh sách
                    .map((option, index) => (
                      <MenuItem key={option.id} value={option.id} sx={{ p: 0 }}>
                        <LocationItem location={option} onClick={() => handleLocationSelect(option)} />
                      </MenuItem>
                    ))
                ].filter(Boolean)
              )}
            </Select>
          </div>

          {/* Selected location displayed below dropdown instead of inside */}
          {selectedLocation && (
            <LocationItem
              location={selectedLocation}
              onClick={() => handleLocationSelect(selectedLocation)}
              isShowContact={true}
            />
          )}
          {/* Continue Button */}
          <div className='w-full max-w-sm'>
            <Button
              variant='primary'
              size='md'
              className='w-full'
              onClick={handleContinue}
              disabled={!selectedLocation || isButtonDisabled}
              loadingText='Loading...'
              isLoading={isButtonDisabled}
            >
              Continue
            </Button>
          </div>
        </div>
      </div>
      <div className='w-full h-full bg-green-500 flex-1 relative md:block hidden'>
        <div
          className='absolute top-0 left-0 w-full h-full bg-amber-300'
          style={{
            backgroundImage: `url(${SectionBackground})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        ></div>
      </div>
    </div>
  )
}

export default Location
