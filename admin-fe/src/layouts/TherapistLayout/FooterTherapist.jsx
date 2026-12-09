import { BottomNavigation, BottomNavigationAction, Box } from '@mui/material';
import React from 'react'
import RestoreIcon from '@mui/icons-material/Restore';
import CalendarBookingIcon from '../../components/Icons/CalendarBookingIcon';
import RosterTherapistIcon from '../../components/Icons/RosterTherapistIcon';


const FooterTherapist = () => {
  const [value, setValue] = React.useState(0);

  return (
    <Box sx={{
      width: '100%',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
    }}>
      <Box sx={{ width: 500 }}>
        <BottomNavigation
          showLabels
          value={value}
          onChange={(event, newValue) => {
            setValue(newValue);
          }}
        >
          <BottomNavigationAction label="Roster" icon={<RosterTherapistIcon />} />
          <BottomNavigationAction label="Booking" icon={<CalendarBookingIcon />} />
        </BottomNavigation>
      </Box>
    </Box>
  )
}

export default FooterTherapist