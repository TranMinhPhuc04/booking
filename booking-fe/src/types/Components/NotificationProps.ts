import { AlertColor } from '@mui/material/Alert'

interface NotificationProps {
  open: boolean
  onClose: () => void
  message: string
  severity: 'success' | 'error' | 'warning' | 'info'
}

interface NotificationMethods {
  showNotification: (message: string, severity: AlertColor) => void
}

export type { NotificationProps, NotificationMethods }
