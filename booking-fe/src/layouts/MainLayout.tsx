import { FC, JSX } from 'react'
import { Box, Container } from '@mui/material'
import { IMainLayout } from '../types/layouts'
// import { HeaderComponent } from '../components'

const MainLayout: FC<IMainLayout> = ({ children }): JSX.Element => {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* <HeaderComponent /> */}
      {/* Main Content */}
      <Container
        sx={{
          maxWidth: { xs: '100%', sm: 414, md: 600, lg: 960, xl: 1200 },
          bgcolor: 'white',
          borderRadius: 2,
          boxShadow: { xs: 'none', md: 3 },
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          paddingBottom: '20px'
        }}
      >
        {children}
      </Container>
    </Box>
  )
}

export default MainLayout
