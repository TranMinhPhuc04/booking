import { Button, styled, ButtonProps } from '@mui/material'
import { ComponentType } from 'react'

const BootstrapButton: ComponentType<ButtonProps> = styled(Button)<ButtonProps>(({ theme }) => ({
  boxShadow: 'none',
  padding: '0',
  '&:hover': {
    bgcolor: theme.palette.primary.main,
    borderColor: theme.palette.primary.main,
    boxShadow: 'none'
  },
  '&:active': {
    boxShadow: 'none',
    backgroundColor: theme.palette.primary.main,
    borderColor: '#005cbf',
    color: 'white'
  },
  '&:focus': {
    boxShadow: '0 0 0 0.2rem rgba(243, 195, 158, 0.5)'
  }
}))

export { BootstrapButton }
