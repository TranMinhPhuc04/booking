import { FC, JSX, ReactNode } from 'react'
import { Box } from '@mui/material'

interface IConsentLayout {
  children: ReactNode
}

const ConsentLayout: FC<IConsentLayout> = ({ children }): JSX.Element => {
  return (
    <Box
      sx={{
        display: 'flex'
      }}
    >
      <Box sx={{ flex: 1 }}>{children}</Box>
      <Box sx={{ flex: 1 }} />
    </Box>
  )
}

export default ConsentLayout
