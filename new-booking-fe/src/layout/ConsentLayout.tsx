import type { FC, JSX, ReactNode } from 'react'
import { Box } from '@mui/material'

interface IConsentLayout {
  children: ReactNode
}

const ConsentLayout: FC<IConsentLayout> = ({ children }): JSX.Element => {
  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex'
      }}
    >
      <Box sx={{ flex: 1 }}>{children}</Box>
      <Box
        sx={{
          flex: {
            xs: 0,
            sm: 0,
            md: 1,
            lg: 1,
            xl: 1,
            xxl: 1
          }
        }}
      />
    </Box>
  )
}

export default ConsentLayout
