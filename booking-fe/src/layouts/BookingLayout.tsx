import { FC, JSX } from 'react'
import { useNavigate } from 'react-router'
import { Box, IconButton, Typography } from '@mui/material'
import { IBookingLayout } from '../types/layouts'
import { ArrowLeft } from '../assets/icons'

const BookingLayout: FC<IBookingLayout> = ({ children, title }): JSX.Element => {
  // navigate
  const navigate = useNavigate()

  const handleNavigateBack = () => navigate(-1)

  return (
    <Box sx={{ pt: 2, width: '100%', maxWidth: 400 }}>
      {/* Back Button */}
      <IconButton onClick={handleNavigateBack} sx={{ mr: 1 }}>
        <img src={ArrowLeft} alt='Back' />
      </IconButton>

      <Typography variant='largeTitleSemiBold' sx={{ ml: 1 }}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}

export default BookingLayout
