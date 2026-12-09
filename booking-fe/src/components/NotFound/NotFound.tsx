import { FC, JSX } from 'react'
import { Box, Typography, Button, Container } from '@mui/material'
import { useNavigate } from 'react-router'

const NotFound: FC = (): JSX.Element => {
  const navigate = useNavigate()

  return (
    <Container
      maxWidth='md'
      sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Box textAlign='center'>
        <img
          src='https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTPUvFfPPOkbPc_TFDcRBsSysBhmgZWhLGtPw&s'
          alt='Not Found'
          style={{ maxWidth: '100%', borderRadius: 8 }}
        />
        <Typography variant='h4' fontWeight='bold' sx={{ mt: 3 }}>
          Oops! Page Not Found
        </Typography>
        <Typography variant='body1' color='text.secondary' sx={{ mt: 1 }}>
          The page you're looking for might have been removed or is temporarily unavailable.
        </Typography>
        <Button variant='contained' sx={{ mt: 3 }} onClick={() => navigate('/')}>
          Go to Homepage
        </Button>
      </Box>
    </Container>
  )
}

export default NotFound
