import React from 'react'
import { Box, TextField, Typography } from '@mui/material'
import { IConsentForm } from '../../types/pages/consents-form'

interface Props {
  field: IConsentForm
  value: string
  onChange: (id: string, value: string) => void
  error?: string
}

export const TextAreaRenderer: React.FC<Props> = ({ field, value, onChange, error }) => {
  const { id, question, position } = field

  return (
    <Box>
      <Typography
        variant='h6'
        gutterBottom
        sx={{ color: '#000', fontSize: '20px', fontWeight: '600', lineHeight: '24px', textTransform: 'capitalize' }}
      >
        {position}. {question}
      </Typography>
      <TextField
        placeholder='Type here'
        multiline
        rows={4}
        fullWidth
        margin='normal'
        value={value || ''}
        onChange={(e) => onChange(id, e.target.value)}
        sx={{
          marginTop: 0,
          minHeight: '136px',
          '& .MuiInputBase-root': {
            padding: '14px 12px'
          }
        }}
        error={!!error}
        helperText={error}
      />
    </Box>
  )
}
