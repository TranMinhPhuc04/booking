import { FC, JSX } from 'react'
import { useNavigate } from 'react-router'
import { Box, Button, Typography, useTheme } from '@mui/material'
const HomeComponent: FC = (): JSX.Element => {
  const theme = useTheme()
  const navigate = useNavigate()

  return (
    <>
      <Typography variant='largeTitle'>LargeTitle - Bold</Typography>
      <Typography variant='largeTitleSemiBold'>LargeTitle - SemiBold</Typography>
      <Typography variant='title22SemiBold'>Title 22px - SemiBold</Typography>
      <Typography variant='title22Medium'>Title 22px - Medium</Typography>
      <Typography variant='title20SemiBold'>Title 20px - SemiBold</Typography>
      <Typography variant='title20Regular'>Title 20px - Regular</Typography>
      <Typography variant='heading18Bold'>Heading 18px - Bold</Typography>
      <Typography variant='heading18Medium'>Heading 18px - Medium</Typography>
      <Typography variant='subheadline14SemiBold'>Subheadline 14px - SemiBold</Typography>
      <Typography variant='body14Regular'>Body 14px - Regular</Typography>
      <Typography variant='callout12Medium'>Callout 12px - Medium</Typography>

      <Box sx={{ backgroundColor: theme.palette.customColors.neutralWhite, padding: 2 }}>
        <Typography variant='largeTitle' color={theme.palette.primary.main}>
          Tiêu đề chính
        </Typography>
        <Typography variant='body1' color={theme.palette.customColors.accentSecondary}>
          Đây là một đoạn văn bản với màu accent
        </Typography>
        <Button
          sx={{
            backgroundColor: theme.palette.primary.dark,
            color: theme.palette.primary.contrastText,
            '&:hover': {
              backgroundColor: theme.palette.customColors.accentMain
            }
          }}
        >
          Click me
        </Button>

        <Button
          variant='contained'
          sx={{ mx: 1, color: theme.palette.customColors.primaryLightest }}
          onClick={() => navigate('/booking')}
        >
          Booking
        </Button>

        <Button variant='contained' color='info' onClick={() => navigate('/login')}>
          Login
        </Button>

        <Button variant='contained' color='info' onClick={() => navigate('/register')}>
          Register
        </Button>
      </Box>
    </>
  )
}

export default HomeComponent
