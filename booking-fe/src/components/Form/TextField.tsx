import React from 'react'
import { Box, Typography, TextField } from '@mui/material'
import { IConsentForm } from '../../types/pages/consents-form'

interface Props {
  field: IConsentForm
  value: string
  onChange: (id: string, value: string) => void
  error?: string
}

export const TextFieldRenderer: React.FC<Props> = ({ field, value, onChange, error }) => {
  const { id, question, position } = field

  return (
    <Box sx={{ marginBottom: '34px' }}>
      <Typography
        variant='h6'
        gutterBottom
        sx={{ color: '#000', fontSize: '20px', fontWeight: '600', lineHeight: '24px', textTransform: 'capitalize' }}
      >
        {position}. {question}
      </Typography>
      <TextField
        placeholder='Type here'
        fullWidth
        margin='normal'
        value={value || ''}
        sx={{
          minHeight: '48px',
          marginTop: '0',
          '& .MuiInputBase-root': {
            minHeight: '48px',
            borderRadius: '10px'
          },
          '& .MuiInputBase-input': {
            padding: '12px'
          }
        }}
        onChange={(e) => {
          console.log('TextField onChange:', id, e.target.value)
          onChange(id, e.target.value)
        }}
        error={!!error}
        helperText={error}
      />
    </Box>
  )
}
