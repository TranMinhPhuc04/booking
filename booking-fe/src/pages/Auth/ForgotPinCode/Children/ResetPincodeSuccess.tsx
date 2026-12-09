import { useNavigate } from 'react-router'
import { Box, Button, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'

const ResetPincodeSuccess = () => {
  const navigate = useNavigate()

  return (
    <Box sx={{ textAlign: 'center', mt: 10 }}>
      <CheckIcon sx={{ fontSize: 60, color: 'green' }} />
      <Typography variant='h5' fontWeight='bold' sx={{ mt: 2 }}>
        Check Mailbox
      </Typography>
      <Typography variant='body2' sx={{ mt: 1 }}>
        Please check your mailbox across inbox and spam folders to reset your pincode
      </Typography>

      {/* Home Button */}
      <Button
        onClick={() => navigate('/')}
        variant='contained'
        sx={{
          mt: 3,
          bgcolor: '#F05123',
          color: '#fff',
          fontWeight: 'bold',
          borderRadius: 2
        }}
      >
        Home Page
      </Button>
    </Box>
  )
}

export default ResetPincodeSuccess
