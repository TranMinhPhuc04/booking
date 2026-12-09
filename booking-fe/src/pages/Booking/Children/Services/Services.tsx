import { FC, JSX, useEffect, useState, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router'
import { useDebounce, useTitle, useSelectedDate } from '../../../../hooks'
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemText,
  TextField,
  Typography,
  useTheme
} from '@mui/material'
import {
  Search,
  XCircle,
  Scissors,
  Star,
  Eye,
  Heart,
  User,
  Shield,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'feather-icons-react'
// import { BookingLayout } from '../../../../layouts'
import { Modal } from '../../../../components'
import { filter, get, includes, isEmpty, toLower } from 'lodash'
import { ServiceGroup } from '../../../../types/pages/service'
import { AppDispatch, RootState } from '../../../../types/store'
import { setServicesSelected } from '../../../../store/reducers/serviceGroup.reducer'
import { commonSettings } from '../../../../utils/settings'
import { serviceGroupBookingServices } from '../../../../services'
import { setSelectedServices } from '../../../../store/reducers/therapist.reducer'
import { Location } from '../../../../types/pages/location'
import TherapistPage from '../Therapist'

interface ServicesPageProps {
  selectedDate: string
  serviceGroups: ServiceGroup[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  therapistData?: any // Will be passed from SelectTime
}

const ServicesPage: FC<ServicesPageProps> = ({ serviceGroups, therapistData }): JSX.Element => {
  useTitle('Search Services')
  const theme = useTheme()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const { selectedDate } = useSelectedDate()

  const selectedService = useSelector((state: RootState) => get(state, 'ServiceGroupReducer.servicesSelected'))
  // const roster = useSelector((state: RootState) => get(state, 'BookingDetailReducer.roster', []))

  // State component
  const [search, setSearch] = useState<string>('')
  const [openConfirm, setOpenConfirm] = useState<boolean>(false)
  const locationId = get(commonSettings.getStorageJson('locationSelected'), 'id', '')

  const [loading, setLoading] = useState<boolean>(false)
  const [unavailableService, setUnavailableService] = useState<ServiceGroup | null>(null)
  const [suggestLocations, setSuggestLocations] = useState<Location[]>([])
  const [locationToChange, setLocationToChange] = useState<Location | null>(null)
  const [expandedServiceId, setExpandedServiceId] = useState<string | null>(null)

  useEffect(() => {
    if (!isEmpty(locationId)) {
      setLoading(true)
      handleGetCategoriesServicesWithLocations()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationId])

  const handleGetCategoriesServicesWithLocations = async () => {
    try {
      const response = await serviceGroupBookingServices.getServiceGroup(locationId)

      if (isEmpty(response)) {
        setUnavailableService(null)
        return
      }
      setUnavailableService(response)
    } catch (error: unknown) {
      console.log(error)
    } finally {
      setLoading(false)
    }
  }

  const debouncedSearch = useDebounce(search, 300)

  const filteredServicesGroup = useMemo(() => {
    if (!debouncedSearch) return serviceGroups
    return filter(serviceGroups, (item) => includes(toLower(get(item, 'name', '')), toLower(debouncedSearch)))
  }, [debouncedSearch, serviceGroups])

  // const handleNavigatePreviousPage = () => navigate(-1)

  const handleSelectedServicesGroup = async (item: ServiceGroup) => {
    dispatch(setServicesSelected(item))
    const newExpandedId = expandedServiceId === item.id ? null : item.id
    setExpandedServiceId(newExpandedId)
  }

  const renderTherapists = (serviceGroup: ServiceGroup) => {
    return (
      <Box>
        <TherapistPage serviceGroupId={serviceGroup.id} therapistData={therapistData} />
      </Box>
    )
  }

  const serviceIcons: Record<string, JSX.Element> = {
    'Lash and Brow': <Scissors size={20} color={theme.palette.primary.main} />,
    Makeup: <Star size={20} color={theme.palette.primary.main} />,
    'Hair Services': <Eye size={20} color={theme.palette.primary.main} />,
    'Nail Services': <Heart size={20} color={theme.palette.primary.main} />,
    'Skin Care': <User size={20} color={theme.palette.primary.main} />,
    'Massage Therapy': <Shield size={20} color={theme.palette.primary.main} />
  }
  const groupedByTag = useMemo(() => {
    if (!filteredServicesGroup) return {}

    return filteredServicesGroup.reduce(
      (acc, group) => {
        try {
          const tags: string[] = JSON.parse(group.tag || '[]')
          tags.forEach((tag) => {
            if (!acc[tag]) acc[tag] = []
            acc[tag].push(group)
          })
        } catch (err: unknown) {
          console.warn('Invalid tag JSON in group:', group, err)
        }
        return acc
      },
      {} as Record<string, ServiceGroup[]>
    )
  }, [filteredServicesGroup])

  const handleServiceSearch = async () => {
    if (!serviceGroups || !search.trim()) return

    const matched = serviceGroups.find((s) => toLower(s.name || '').includes(toLower(search.trim())))

    //  Nếu tìm thấy rồi thì KHÔNG cần gợi ý, không gọi API nữa
    if (matched) {
      setUnavailableService(null)
      setSuggestLocations([])
      return
    }

    // ✅ Nếu KHÔNG tìm thấy → gọi API để gợi ý
    const suggest = await serviceGroupBookingServices.getLocationsWithService(search.trim())

    // Nếu có suggest location → hiển thị gợi ý
    if (suggest.length > 0) {
      setUnavailableService({ name: search.trim() } as ServiceGroup)
      // giả lập service chưa có
      setSuggestLocations(suggest)
    } else {
      setUnavailableService(null)
      setSuggestLocations([])
    }
  }

  // 2) click 1 location gợi ý
  const handleSelectSuggestLocation = (loc: Location) => {
    setLocationToChange(loc)
    setOpenConfirm(true)
  }

  // 3) confirm đổi location
  const onConfirmChangeLocation = () => {
    if (!locationToChange) return

    // Update location in storage
    commonSettings.setStorageJson('locationSelected', locationToChange)

    // Clear previous selections
    dispatch(setServicesSelected({} as ServiceGroup))
    commonSettings.clearStorageItem('therapistSelected')
    commonSettings.clearStorageItem('currentServices')
    dispatch(setSelectedServices([]))

    // Close modal and navigate to booking page
    setOpenConfirm(false)
    navigate('/')
  }
  useEffect(() => {
    handleServiceSearch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  return (
    <Box>
      {selectedDate ? (
        <>
          {/* Search Input */}

          <TextField
            fullWidth
            label='Enter a service'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder='Enter a service'
            sx={{
              mt: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: 'neutralLightest'
              }
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position='start'>
                    <Search size={20} color='gray' />
                  </InputAdornment>
                ),
                endAdornment: search && (
                  <InputAdornment position='end'>
                    <IconButton onClick={() => setSearch('')}>
                      <XCircle size={20} color='gray' />
                    </IconButton>
                  </InputAdornment>
                )
              }
            }}
          />
          {loading ? (
            <Box display='flex' justifyContent='center' mt={3}>
              <CircularProgress color='primary' />
            </Box>
          ) : (
            <>
              {!isEmpty(groupedByTag) ? (
                Object.entries(groupedByTag)
                  .sort(([tagA], [tagB]) => {
                    if (tagA === 'Popular') return -1
                    if (tagB === 'Popular') return 1
                    return tagA.localeCompare(tagB)
                  })
                  .map(([tag, services]) => (
                    <Box key={tag}>
                      {' '}
                      <Box>
                        <Typography
                          variant='heading18SemiBold'
                          sx={{ color: theme.palette.customColors.neutralBlack, mt: 2, mb: 2 }}
                        >
                          {tag}
                        </Typography>
                        <List>
                          {services.map((service) => {
                            const isSelected = get(selectedService, 'id') === service.id
                            const isExpanded = expandedServiceId === service.id

                            return (
                              <Box key={service.id}>
                                <ListItem
                                  onClick={() => handleSelectedServicesGroup(service)}
                                  sx={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    cursor: 'pointer',
                                    height: '72px',
                                    borderRadius: 2,
                                    bgcolor: isSelected ? 'rgba(246, 139, 70, 0.2)' : 'transparent',
                                    transition: 'background 0.3s ease',
                                    px: 2,
                                    py: 1
                                  }}
                                >
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    {serviceIcons[service.name] || (
                                      <User size={20} color={theme.palette.primary.main} />
                                    )}
                                    <ListItemText
                                      primary={
                                        <Typography
                                          variant='body14Regular'
                                          sx={{
                                            color: isSelected ? theme.palette.primary.main : theme.palette.text.primary
                                          }}
                                        >
                                          {service.name}
                                        </Typography>
                                      }
                                    />
                                  </Box>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                  </Box>
                                </ListItem>
                                {isExpanded && renderTherapists(service)}
                              </Box>
                            )
                          })}
                        </List>
                      </Box>
                    </Box>
                  ))
              ) : (
                <Box
                  sx={{
                    backgroundColor: '#F1F1F5',
                    borderRadius: 3,
                    px: 2,
                    mt: 2,
                    py: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2
                  }}
                >
                  {/* Icon */}
                  <AlertCircle size={20} color='#9E9E9E' />

                  {/* Nội dung */}
                  <Box>
                    <Typography variant='subtitle2' sx={{ color: 'text.secondary' }}>
                      {search || 'Service'}
                    </Typography>
                    <Typography variant='body2' sx={{ color: 'error.main', fontWeight: 500 }}>
                      This service isn't available in your location.
                    </Typography>
                  </Box>
                </Box>
              )}
              {unavailableService && (
                <Box
                  sx={{
                    mt: 2,

                    borderRadius: 2
                  }}
                >
                  {suggestLocations.map((loc) => (
                    <Box
                      key={loc.id}
                      onClick={() => handleSelectSuggestLocation(loc)}
                      sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 1,
                        px: 1,
                        py: 1.5,
                        cursor: 'pointer',
                        '&:hover': {
                          backgroundColor: theme.palette.action.hover
                        }
                      }}
                    >
                      <Box mt={0.3}>
                        <svg
                          xmlns='http://www.w3.org/2000/svg'
                          width='18'
                          height='18'
                          fill='none'
                          viewBox='0 0 24 24'
                          stroke='currentColor'
                          strokeWidth={2}
                          color={theme.palette.primary.main}
                        >
                          <path
                            strokeLinecap='round'
                            strokeLinejoin='round'
                            d='M12 11.25a1.5 1.5 0 100-3 1.5 1.5 0 000 3z'
                          />
                          <path
                            strokeLinecap='round'
                            strokeLinejoin='round'
                            d='M19.5 10.5c0 7.5-7.5 12-7.5 12s-7.5-4.5-7.5-12a7.5 7.5 0 1115 0z'
                          />
                        </svg>
                      </Box>
                      <Box>
                        <Typography fontSize={14} fontWeight={600}>
                          {loc.name}
                        </Typography>
                        <Typography fontSize={13} color='text.secondary'>
                          {loc.address?.state}, {loc.address?.country}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </>
          )}
          <Modal
            open={openConfirm}
            onClose={() => setOpenConfirm(false)}
            onConfirm={onConfirmChangeLocation}
            title='Are you sure you want to change to a new location?'
            content='The services you have selected will be canceled.'
          />
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 2
            }}
          >
            <Button
              fullWidth
              variant='contained'
              sx={{
                color: 'black',
                backgroundColor: 'white',
                border: '1px solid #E0E0E0',
                height: 50,
                margin: '16px 0',
                fontSize: '16px',
                fontWeight: 'bold',
                borderRadius: 2,
                textTransform: 'none',
                '&:hover': { bgcolor: 'white' }
              }}
              onClick={() => {
                commonSettings.clearStorageItem('therapistSelected')
                commonSettings.clearStorageItem('currentServices')
                dispatch(setSelectedServices([]))
                navigate('/')
              }}
            >
              Cancel
            </Button>
            <Button
              fullWidth
              variant='contained'
              sx={{
                color: '#fff',
                height: 50,
                margin: '16px 0',
                fontSize: '16px',
                fontWeight: 'bold',
                borderRadius: 2,
                textTransform: 'none'
              }}
              onClick={() => {
                navigate('/')
              }}
            >
              Done
            </Button>
          </Box>
        </>
      ) : (
        <></>
      )}
    </Box>
  )
}

export default ServicesPage
