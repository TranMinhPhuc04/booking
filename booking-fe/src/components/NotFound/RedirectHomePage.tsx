import { FC, JSX } from 'react'
import { Box, Typography, Button, Container } from '@mui/material'
import { useNavigate } from 'react-router'
import { commonSettings } from '../../utils/settings'
import { clearAllStore } from '../../store'

const RedirectHomePage: FC = (): JSX.Element => {
  const navigate = useNavigate()
  const handleBackHome = () => {
    commonSettings.clearAll()
    clearAllStore()
    navigate('/')
  }
  return (
    <Container
      maxWidth='md'
      sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Box textAlign='center'>
        <Typography variant='h4' fontWeight='bold' sx={{ mt: 3 }}>
          Oops!
        </Typography>
        <Typography variant='body1' color='text.secondary' sx={{ mt: 1 }}>
          You need to go back to the homepage to book a new booking.
        </Typography>
        <Button variant='contained' sx={{ mt: 3 }} onClick={() => handleBackHome()}>
          Go to Homepage
        </Button>
      </Box>
    </Container>
  )
}

export default RedirectHomePage
