import { FC, JSX } from 'react'
import { Modal as ModalMUI, Backdrop, Fade, Box, Typography, Stack, IconButton, Button, useTheme } from '@mui/material'
import FeatherIcon from 'feather-icons-react'
import { IModal } from '../../types/Components/ModalProps'

const Modal: FC<IModal> = ({ open, onConfirm, onClose, title, content }): JSX.Element => {
  const theme = useTheme()
  return (
    <ModalMUI
      open={open}
      onClose={onClose}
      closeAfterTransition
      slots={{ backdrop: Backdrop }}
      slotProps={{ backdrop: { timeout: 500 } }}
    >
      <Fade in={open}>
        <Box
          sx={{
            position: 'absolute' as const,
            top: '45%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            bgcolor: theme.palette.customColors.primaryLightest,
            borderRadius: 2,
            p: 3,
            width: 'calc(100vw - 40px)',
            maxWidth: 360,
            boxShadow: 24
          }}
        >
          <Stack direction='row' justifyContent='space-between' alignItems='start' mb={1}>
            <Typography variant='heading16SemiBold' sx={{ color: theme.palette.customColors.neutralBlack }}>
              {title}
            </Typography>
            <IconButton onClick={onClose} size='small'>
              <FeatherIcon icon='x-circle' />
            </IconButton>
          </Stack>
          <Typography variant='body14Regular' sx={{ color: theme.palette.customColors.neutralBlack, mb: 2 }}>
            {content}
          </Typography>

          <Stack direction='row' justifyContent='center'>
            <Button
              variant='contained'
              onClick={onConfirm}
              sx={{
                bgcolor: '#F36F40',
                textTransform: 'none',
                '&:hover': {
                  bgcolor: '#D9431F'
                },
                borderRadius: 2,
                px: 3,
                py: 1.2
              }}
            >
              <Typography variant='body14SemiBold' sx={{ color: '#fff' }}>
                Confirm
              </Typography>
            </Button>
          </Stack>
        </Box>
      </Fade>
    </ModalMUI>
  )
}

export default Modal
