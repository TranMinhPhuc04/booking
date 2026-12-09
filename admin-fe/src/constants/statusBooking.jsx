// constants/statusOptions.ts
import { yellow, orange, green, red, pink, purple, lime } from '@mui/material/colors';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import AttachMoneyOutlinedIcon from '@mui/icons-material/AttachMoneyOutlined';
import ChairAltIcon from '@mui/icons-material/ChairAlt';

export const STATUS_OPTIONS = {
  PENDING: {
    label: <p style={{ color: '#624D1D' }}>Pending</p>,
    color: '#FFAF46',
    icon: <AttachMoneyOutlinedIcon fontSize="small" />,
  },
  WAITING: {
    label: <p style={{ color: '#624D1D' }}>waiting</p>,
    color: '#FFD400',
    icon: <></>,
  },
  CONFIRMED: {
    label: <p style={{ color: '#624D1D' }}>Confirmed</p>,
    color: '#C5FE1A',
    icon: <CheckOutlinedIcon sx={{ color: '#391039' }} />,
  },
  APPROVED: {
    label: <p style={{ color: '#624D1D' }}>Approved</p>,
    color: '#C5FE1A',
    icon: <CheckOutlinedIcon sx={{ color: '#391039' }} />,
  },
  IN_SERVICE: {
    label: <p style={{ color: '#391039' }}>In Service</p>,
    color: '#C4AAFF',
    icon: <ChairAltIcon sx={{ color: '#391039' }} />,
  },
  COMPLETED: {
    label: 'Completed',
    color: '#FF54CC',
    icon: <AttachMoneyOutlinedIcon color="white" fontSize="small" />,
  },
  DONE: {
    label: 'Done',
    color: '#33C759',
    icon: <CheckOutlinedIcon color="white" fontSize="small" />,
  },
  CANCELLED: {
    label: 'Cancelled',
    color: '#DA1E27',
    icon: <CloseOutlinedIcon color="white" fontSize="small" />,
  },
};
