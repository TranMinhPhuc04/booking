import React from 'react'
import { Box, TextField, Typography } from '@mui/material'
import { IConsentForm } from '../../types/pages/consents-form'

interface Props {
  field: IConsentForm
  value: string
  onChange: (id: string, value: string) => void
  error?: string
}

export const DateFieldRenderer: React.FC<Props> = ({ field, value, onChange, error }) => {
  const { id, question, status, position } = field

  return (
    <Box sx={{ marginBottom: '34px' }}>
      <Typography
        variant='h6'
        gutterBottom
        sx={{ color: '#000', fontSize: '20px', fontWeight: '600', lineHeight: '24px', textTransform: 'capitalize' }}
      >
        {status === 'active' && (
          <Box component='span' color='error.main'>
            *
          </Box>
        )}{' '}
        {position}. {question}
      </Typography>
      <TextField
        type='date'
        placeholder='DD/MM/YYYY'
        InputLabelProps={{ shrink: true }}
        fullWidth
        sx={{
          marginTop: '0',
          '& .MuiInputBase-root': {
            height: '48px',
            textTransform: 'uppercase',
            '& .MuiInputBase-input': {
              height: '24px',
              padding: '12px'
            },
            '& .MuiOutlinedInput-notchedOutline': {
              minHeight: '48px',
              borderRadius: '10px'
            }
          }
        }}
        margin='normal'
        value={value || ''}
        onChange={(e) => onChange(id, e.target.value)}
        error={!!error}
        helperText={error}
      />
    </Box>
  )
}
