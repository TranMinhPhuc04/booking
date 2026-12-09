import { Box, Button, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'

import { useNavigate } from 'react-router'

const NewPincodeSuccess = () => {
  const navigate = useNavigate()

  return (
    <Box sx={{ textAlign: 'center', mt: 10 }}>
      <CheckIcon sx={{ fontSize: 60, color: 'green' }} />
      <Typography variant='h5' fontWeight='bold' sx={{ mt: 2 }}>
        Pincode Update Successfully
      </Typography>

      <Button onClick={() => navigate('/login')} variant='contained'>
        Login Now
      </Button>
    </Box>
  )
}

export default NewPincodeSuccess
