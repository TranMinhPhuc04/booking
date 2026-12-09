import React from 'react'
import { FormControl, FormGroup, FormControlLabel, Checkbox, Box, Typography } from '@mui/material'
import { IConsentForm } from '../../types/pages/consents-form'

interface Props {
  field: IConsentForm
  value: string[]
  onChange: (id: string, value: string[]) => void
  error?: string
}

export const CheckboxRenderer: React.FC<Props> = ({ field, value, onChange, error }) => {
  const { id, options = [], question, position } = field
  return (
    <Box sx={{ marginBottom: '34px' }}>
      <Typography
        variant='h6'
        gutterBottom
        sx={{ color: '#000', fontSize: '20px', fontWeight: '600', lineHeight: '24px', textTransform: 'capitalize' }}
      >
        {position}. {question}
      </Typography>
      <FormControl
        fullWidth
        margin='normal'
        sx={{
          marginTop: '0'
        }}
      >
        <FormGroup>
          {options.map((opt: string, index: number) => (
            <FormControlLabel
              key={`${id}-${index}-${opt}`}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginTop: '0',
                marginBottom: '12px',
                minHeight: '36px',
                color: '#000',
                borderRadius: '19px',
                padding: '12px',
                border: '1px solid #D1D1D6',
                fontSize: '14px',
                width: '100%',
                marginLeft: '0'
              }}
              control={
                <Checkbox
                  checked={Array.isArray(value) && value.includes(opt)}
                  sx={{
                    padding: '0',
                    border: 'none'
                  }}
                  onChange={(_, checked) => {
                    const prev = Array.isArray(value) ? [...value] : []
                    const next = checked ? [...prev, opt] : prev.filter((v) => v !== opt)
                    onChange(id, next)
                  }}
                />
              }
              label={opt}
            />
          ))}
        </FormGroup>
      </FormControl>
      {error && (
        <Typography color='error' variant='caption'>
          {error}
        </Typography>
      )}
    </Box>
  )
}
