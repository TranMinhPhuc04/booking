import { FC } from 'react'
import { useNavigate } from 'react-router'
import { FallbackProps } from 'react-error-boundary'
import { Box, Button, Container, Stack, Typography } from '@mui/material'

const FallbackErrorBoundary: FC<FallbackProps> = ({ error, resetErrorBoundary }) => {
  const navigate = useNavigate()

  return (
    <Container
      maxWidth='md'
      sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Box textAlign='center' p={4} sx={{ bgcolor: 'background.paper', borderRadius: 2, boxShadow: 3 }}>
        <Typography variant='h6' color='primary'>
          Error
        </Typography>
        <Typography variant='h4' sx={{ mt: 1, fontWeight: 'bold' }}>
          Something went wrong:
        </Typography>
        <Typography variant='body1' color='text.secondary' sx={{ mt: 2 }}>
          {error.message}
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 4, justifyContent: 'center' }}>
          <Button variant='outlined' color='inherit' onClick={() => navigate(-1)}>
            Go Back
          </Button>
          <Button variant='contained' color='primary' onClick={() => navigate('/')}>
            Take Me Home
          </Button>
          <Button variant='contained' color='success' onClick={resetErrorBoundary}>
            Try Again
          </Button>
        </Stack>
      </Box>
    </Container>
  )
}

export default FallbackErrorBoundary
