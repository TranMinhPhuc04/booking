import { Typography } from '@mui/material'
import React from 'react'
import { AntSwitch } from '../../Roster/styles'

const SwitchConfirmedBooking = ({ checked, handleConfirm }) => {
  return (
    <>
      <Typography variant="h4" fontSize={16}>
        Confirmed:{' '}
      </Typography>
      <AntSwitch
        sx={{ m: 1 }}
        checked={checked}
        onChange={handleConfirm}
        inputProps={{ 'aria-label': 'controlled' }}
      />
    </>
  )
}

export default SwitchConfirmedBooking