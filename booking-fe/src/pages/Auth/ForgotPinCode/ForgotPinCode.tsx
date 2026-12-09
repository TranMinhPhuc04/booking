import { FC, JSX } from 'react'
import { useNavigate } from 'react-router'
import { Box, Button, TextField, Typography } from '@mui/material'
import { useFormik } from 'formik'
import * as Yup from 'yup'

const validationSchema = Yup.object({
  email: Yup.string().email('Invalid email format').required('Email is required')
})

const ForgotPinCode: FC = (): JSX.Element => {
  const navigate = useNavigate()
  const formik = useFormik({
    initialValues: { email: '' },
    validationSchema,
    onSubmit: (values) => {
      console.log('Reset Pincode:', values)
      navigate('/reset-pincode-success')
    }
  })
  return (
    <Box sx={{ width: '100%', maxWidth: 400, mx: 'auto', mt: 3 }}>
      <Typography variant='h5' fontWeight='bold' sx={{ mb: 1 }}>
        Reset Pincode
      </Typography>
      <Typography variant='body2' sx={{ mb: 3 }}>
        Enter email to reset pincode
      </Typography>

      <Box component='form' onSubmit={formik.handleSubmit}>
        {/* Email Input */}
        <TextField
          fullWidth
          label='Email'
          variant='outlined'
          sx={{ mb: 2, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          {...formik.getFieldProps('email')}
          error={formik.touched.email && Boolean(formik.errors.email)}
          helperText={formik.touched.email && formik.errors.email}
        />

        {/* Reset Button */}
        <Button
          type='submit'
          variant='contained'
          fullWidth
          sx={{
            bgcolor: formik.isValid ? '#F05123' : 'grey.500',
            color: '#fff',
            height: 50,
            fontSize: '16px',
            fontWeight: 'bold',
            borderRadius: 2
          }}
          disabled={!formik.isValid}
        >
          Continue
        </Button>
      </Box>
    </Box>
  )
}

export default ForgotPinCode
