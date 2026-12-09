import { Box, Button, TextField, Typography } from '@mui/material'
import NavigateNextIcon from '@mui/icons-material/NavigateNext'

interface TextFieldInputProps {
  value: string
  label: string
  name: string
  handleOnChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  handleBlurInformation: (key: string) => void
  informationErrors: Record<string, string>
  informationTouched: Record<string, boolean>
}

interface ConsentInformationProps {
  informationErrors: Record<string, string>
  informationTouched: Record<string, boolean>
  handleBlurInformation: (key: string) => void
  informationData: {
    fullName: string
    address: string
    dateOfBirth: string
    email: string
    contactNumber: string
  }
  handleGetInformationData: (e: React.ChangeEvent<HTMLInputElement>) => void
  handleSubmitInformation: () => void
}

const TextFieldInput = ({
  value,
  label,
  name,
  handleOnChange,
  handleBlurInformation,
  informationErrors,
  informationTouched
}: TextFieldInputProps) => {
  return (
    <Box sx={{ marginBottom: '20px' }}>
      <Typography
        variant='h6'
        gutterBottom
        sx={{ color: '#000', fontSize: '20px', fontWeight: '600', lineHeight: '24px', textTransform: 'capitalize' }}
      >
        {label}
      </Typography>
      <TextField
        placeholder='Type here'
        fullWidth
        margin='normal'
        name={name}
        value={value}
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
        onBlur={() => handleBlurInformation(name)}
        onChange={handleOnChange}
      />
      {informationErrors[name] && informationTouched[name] && (
        <Typography variant='body2' color='error'>
          {informationErrors[name]}
        </Typography>
      )}
    </Box>
  )
}

const DateFieldInput = ({
  value,
  label,
  name,
  handleOnChange,
  handleBlurInformation,
  informationErrors,
  informationTouched
}: TextFieldInputProps) => {
  return (
    <Box sx={{ marginBottom: '34px' }}>
      <Typography
        variant='h6'
        gutterBottom
        sx={{ color: '#000', fontSize: '20px', fontWeight: '600', lineHeight: '24px', textTransform: 'capitalize' }}
      >
        {label}
      </Typography>
      <TextField
        name={name}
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
        onChange={handleOnChange}
        onBlur={() => handleBlurInformation(name)}
      />
      {informationErrors[name] && informationTouched[name] && (
        <Typography variant='body2' color='error'>
          {informationErrors[name]}
        </Typography>
      )}
    </Box>
  )
}

const ConsentInformation = ({
  informationData,
  handleGetInformationData,
  handleSubmitInformation,
  informationErrors,
  informationTouched,
  handleBlurInformation
}: ConsentInformationProps) => {
  return (
    <Box sx={{ py: 13, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Box
        sx={{
          width: '80%',
          margin: '0 auto',
          bgcolor: 'white',
          borderRadius: '12px',
          boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)',
          overflow: 'hidden',
          p: 4
        }}
      >
        <Typography variant='h4' gutterBottom style={{ fontWeight: '600', fontSize: '30px', color: '#F36F40' }}>
          Consent Information
        </Typography>
        <Box>
          <TextFieldInput
            handleBlurInformation={handleBlurInformation}
            informationErrors={informationErrors}
            informationTouched={informationTouched}
            value={informationData.fullName}
            label='Full name'
            name='fullName'
            handleOnChange={handleGetInformationData}
          />
          <TextFieldInput
            handleBlurInformation={handleBlurInformation}
            informationErrors={informationErrors}
            informationTouched={informationTouched}
            value={informationData.address}
            label='Address city, state'
            name='address'
            handleOnChange={handleGetInformationData}
          />
          <DateFieldInput
            handleBlurInformation={handleBlurInformation}
            informationErrors={informationErrors}
            informationTouched={informationTouched}
            value={informationData.dateOfBirth}
            label='Date of birth'
            name='dateOfBirth'
            handleOnChange={handleGetInformationData}
          />
          <TextFieldInput
            handleBlurInformation={handleBlurInformation}
            informationErrors={informationErrors}
            informationTouched={informationTouched}
            value={informationData.email}
            label='Email address'
            name='email'
            handleOnChange={handleGetInformationData}
          />
          <TextFieldInput
            handleBlurInformation={handleBlurInformation}
            informationErrors={informationErrors}
            informationTouched={informationTouched}
            value={informationData.contactNumber}
            label='Contact number'
            name='contactNumber'
            handleOnChange={handleGetInformationData}
          />
        </Box>
        <Box>
          <Button
            variant='contained'
            size='large'
            onClick={handleSubmitInformation}
            endIcon={<NavigateNextIcon />}
            sx={{
              bgcolor: '#F36F40',
              '&:hover': {
                bgcolor: '#F36F40'
              },
              height: '48px',
              px: 4,
              borderRadius: '24px',
              textTransform: 'none',
              fontSize: '16px'
            }}
          >
            Next Form
          </Button>
        </Box>
      </Box>
    </Box>
  )
}

export default ConsentInformation
