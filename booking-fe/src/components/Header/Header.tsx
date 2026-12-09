import { FC, JSX } from 'react'
import { AppBar, Toolbar, Typography } from '@mui/material'
const HeaderComponent: FC = (): JSX.Element => {
  return (
    <AppBar position='static' sx={{ bgcolor: '#fffff' }}>
      <Toolbar>
        <Typography variant='h6' fontWeight='bold'>
          Booking Komo
        </Typography>
      </Toolbar>
    </AppBar>
  )
}

export default HeaderComponent
