// src/components/fields/RadioRenderer.tsx
import React from 'react'
import { FormControl, RadioGroup, FormControlLabel, Radio, Box, Typography } from '@mui/material'
import { IConsentForm } from '../../types/pages/consents-form'

interface Props {
  field: IConsentForm
  value: string
  onChange: (id: string, value: string) => void
  error?: string
}

export const RadioRenderer: React.FC<Props> = ({ field, value, onChange, error }) => {
  const { id, question, options, position } = field

  return (
    <Box>
      <Typography
        variant='h6'
        gutterBottom
        sx={{ color: '#000', fontSize: '20px', fontWeight: '600', lineHeight: '24px', textTransform: 'capitalize' }}
      >
        {position}. {question}
      </Typography>
      <FormControl fullWidth margin='normal'>
        <RadioGroup row value={value || ''} onChange={(e) => onChange(id, e.target.value)}>
          {options.map((opt) => (
            <FormControlLabel key={opt} value={opt} control={<Radio />} label={opt} />
          ))}
        </RadioGroup>
      </FormControl>
      {error && (
        <Typography color='error' variant='caption'>
          {error}
        </Typography>
      )}
    </Box>
  )
}
