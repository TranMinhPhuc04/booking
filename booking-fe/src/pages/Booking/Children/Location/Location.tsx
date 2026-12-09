import { FC, useState, useMemo, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router'
import { useDebounce, useTitle } from '../../../../hooks'
import {
  Box,
  TextField,
  InputAdornment,
  IconButton,
  Typography,
  List,
  ListItem,
  ListItemText,
  // useTheme
} from '@mui/material'
import { LocationOn } from '@mui/icons-material'
import { XCircle } from 'feather-icons-react'
import { BookingLayout } from '../../../../layouts'
// import { GpsLogo, LocationLogo } from '../../../../assets/icons'
import { LocationLogo } from '../../../../assets/icons'
import { get, map, filter, includes, toLower, isEmpty } from 'lodash'
import { locationServices } from '../../../../services'
import type { Location } from '../../../../types/pages/location'
import type { AppDispatch } from '../../../../types/store'
import {
  setLocationSelected,
  // clearLocationSelected,
  // resetLocationState
} from '../../../../store/reducers/location.reducer'
import { commonSettings } from '../../../../utils/settings'
import { resetServicesState } from '../../../../store/reducers/serviceGroup.reducer'
import { cleartherapistSelected } from '../../../../store/reducers/therapist.reducer'

const LocationPage: FC = (): JSX.Element => {
  useTitle('Search Location')

  //navigate
  const navigate = useNavigate()

  //theme from mui
  // const theme = useTheme()

  //dispatch function from react-redux
  const dispatch = useDispatch<AppDispatch>()
  // const currentLocation = useSelector((state: RootState) => get(state, 'LocationReducer.currentLocation', []))
  //state from store
  const locationSelected: Location | null = commonSettings.getStorageJson('locationSelected') ?? null
  // State component
  const [locations, setLocations] = useState<Location[]>()
  const [search, setSearch] = useState<string>('')

  useEffect(() => {
    handleGetAllLocations()
  }, [])

  const handleGetAllLocations = async () => {
    try {
      const response = await locationServices.getAllLocations()
      if (isEmpty(response)) {
        setLocations([])
        return
      }
      setLocations(response)
    } catch (error: unknown) {
      console.log(error)
    }
  }

  // Debounce search value
  const debouncedSearch = useDebounce(search, 300)

  //filteredLocations base on input search
  const filteredLocations = useMemo(() => {
    if (!debouncedSearch) return locations
    return filter(locations, (loc) => {
      return includes(toLower(get(loc, 'name', '')), toLower(debouncedSearch))
    })
  }, [debouncedSearch, locations])

  const handleNavigatePreviousPage = () => navigate(-1)

  const handleSelectedLocation = (location: Location) => {
    if (!locationSelected || location.id !== locationSelected.id) {
      dispatch(setLocationSelected(location))
      dispatch(resetServicesState())
      dispatch(cleartherapistSelected())
    }
    handleNavigatePreviousPage()
  }

  // const handleDeleteRecentLocations = () => dispatch(resetLocationState())
  // const handleDeleteLocation = (location: Location) => dispatch(clearLocationSelected(location))

  return (
    <BookingLayout title='Search Location'>
      {/* Search Input */}
      <TextField
        fullWidth
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder='Enter a new location'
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
                <LocationOn color='disabled' />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position='end'>
                <IconButton onClick={() => setSearch('')}>
                  <XCircle size={20} color='gray' />
                </IconButton>
              </InputAdornment>
            )
          }
        }}
      />

      {/* Current Location */}
      {/* <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          mt: 2,
          px: 3,
          bgcolor: 'background.paper',
          borderRadius: 2
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 1 }}>
          <img src={GpsLogo} alt='Gps logo' width={24} height={24} />
        </Box>
        <Typography variant='body14Regular' sx={{ color: theme.palette.customColors.neutralBlack, flexGrow: 1 }}>
          Current location
        </Typography>
      </Box> */}

      {/* Recent Searches */}
      {/* {!isEmpty(currentLocation) && (
        <Box sx={{ mt: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant='body14SemiBold' sx={{ color: theme.palette.customColors.neutralBlack }}>
              Recent
            </Typography>
            <Typography
              variant='callout12Medium'
              sx={{ color: theme.palette.primary.main, cursor: 'pointer' }}
              onClick={handleDeleteRecentLocations}
            >
              Clear
            </Typography>
          </Box>
          <List>
            {map(currentLocation, (item) => (
              <ListItem key={get(item, 'id')} onClick={() => handleSelectedLocation(item)} sx={{ cursor: 'pointer' }}>
                <IconButton size='large' sx={{ p: '6px 8px' }}>
                  <img src={LocationLogo} alt='location logo' />
                </IconButton>
                <ListItemText
                  primary={<Typography variant='body14Regular'>{get(item, 'name')}</Typography>}
                  secondary={
                    <Typography variant='callout12Regular'>
                      {`${get(item, 'address.street')}, ${get(item, 'address.state')}, ${get(item, 'address.city')}, ${get(item, 'address.country')}`}
                    </Typography>
                  }
                />
                <IconButton
                  onClick={(event) => {
                    event.stopPropagation() // không trigger onClick ListItem
                    handleDeleteLocation(item)
                  }}
                >
                  <XCircle size={25} color='gray' />
                </IconButton>
              </ListItem>
            ))}
          </List>
        </Box>
      )} */}

      {/* Search Results */}
      {/* Hiển thị danh sách khi có kết quả */}
      {!isEmpty(filteredLocations) && (
        <List component={'nav'}>
          {map(filteredLocations, (item) => (
            <ListItem key={get(item, 'id')} sx={{ cursor: 'pointer' }} onClick={() => handleSelectedLocation(item)}>
              <IconButton size='large' sx={{ p: '6px 8px' }}>
                <img src={LocationLogo} alt='location logo' />
              </IconButton>
              <ListItemText
                primary={<Typography variant='body14Regular'>{get(item, 'name')}</Typography>}
                secondary={
                  <Typography variant='callout12Regular'>
                    {`${get(item, 'address.street')}, ${get(item, 'address.state')}, ${get(item, 'address.city')}, ${get(item, 'address.country')}`}
                  </Typography>
                }
              />
            </ListItem>
          ))}
        </List>
      )}

      {/* Hiển thị khi KHÔNG có kết quả */}
      {isEmpty(filteredLocations) && search.trim() && (
        <Box sx={{ mt: 4, px: 3 }}>
          <Typography variant='body14Regular' sx={{ color: 'text.secondary', textAlign: 'center' }}>
            There are no results matching your search.
          </Typography>
        </Box>
      )}
    </BookingLayout>
  )
}

export default LocationPage
