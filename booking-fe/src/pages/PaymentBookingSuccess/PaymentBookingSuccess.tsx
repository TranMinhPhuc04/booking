import { Box, Typography } from '@mui/material'
import { Check } from 'feather-icons-react'

const PaymentBookingSuccess = () => {
  return (
    <Box
      display={'flex'}
      minHeight={600}
      sx={{
        padding: '50px 0 50px'
      }}
      flexDirection={'column'}
      alignItems={'center'}
      gap={1}
      justifyContent={'center'}
    >
      <Box display={'flex'} flexDirection={'column'} alignItems={'center'} gap={1}>
        <Check size={60} color='#34C759' />
        <Typography fontSize={34} fontWeight={600}>
          Booking Successfuly
        </Typography>
        <Typography fontSize={16} textAlign={'center'}>
          Please contact sales for confirmation. Have a nice day!
        </Typography>
      </Box>
      {/* <Box display={'flex'} gap={2} flexDirection={'column'} width={'100%'}>
        <Button
          sx={{
            flex: '1',
            borderRadius: '10px',
            background: '#F36F40',
            color: '#fff',
            fontWeight: 600,
            fontSize: '16px'
          }}
          variant='contained'
          color='primary'
        >
          View Detail
        </Button>
        <Button
          sx={{
            flex: '1',
            borderRadius: '10px',
            borderColor: '#F36F40',
            color: '#F36F40',
            fontWeight: 600,
            fontSize: '16px'
          }}
          variant='outlined'
          color='secondary'
        >
          To Roster
        </Button>
      </Box> */}
    </Box>
  )
}

export default PaymentBookingSuccess
