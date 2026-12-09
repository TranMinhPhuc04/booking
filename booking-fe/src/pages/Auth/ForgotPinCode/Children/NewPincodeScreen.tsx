import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Box,
  Button,
  TextField,
  Typography,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  IconButton
} from '@mui/material'
import { Visibility, VisibilityOff } from '@mui/icons-material'
import { useFormik } from 'formik'
import * as Yup from 'yup'

// ✅ Schema Validation
const validationSchema = Yup.object({
  username: Yup.string().required('Username is required'),
  newPincode: Yup.string().min(4, 'Must be at least 4 digits').required('New pincode is required'),
  confirmPincode: Yup.string()
    .oneOf([Yup.ref('newPincode')], 'Pincode must match')
    .required('Confirm pincode is required'),
  terms: Yup.boolean().oneOf([true], 'You must accept Terms & Conditions')
})

const NewPincodeScreen = () => {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)

  const formik = useFormik({
    initialValues: { username: '', newPincode: '', confirmPincode: '', terms: false },
    validationSchema,
    onSubmit: (values) => {
      console.log('New Pincode:', values)
      navigate('/new-pincode-success')
    }
  })

  return (
    <Box sx={{ width: '100%', maxWidth: 400, mx: 'auto', mt: 3 }}>
      <Typography variant='h5' fontWeight='bold' sx={{ mb: 1 }}>
        New Pincode
      </Typography>

      <Box component='form' onSubmit={formik.handleSubmit}>
        {/* Username Input */}
        <TextField
          fullWidth
          label='Username'
          variant='outlined'
          sx={{ mb: 2, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          {...formik.getFieldProps('username')}
          error={formik.touched.username && Boolean(formik.errors.username)}
          helperText={formik.touched.username && formik.errors.username}
        />

        {/* New Pincode Input */}
        <TextField
          fullWidth
          label='New Pincode'
          variant='outlined'
          type={showPassword ? 'text' : 'password'}
          sx={{ mb: 2 }}
          {...formik.getFieldProps('newPincode')}
          error={formik.touched.newPincode && Boolean(formik.errors.newPincode)}
          helperText={formik.touched.newPincode && formik.errors.newPincode}
          InputProps={{
            endAdornment: (
              <InputAdornment position='end'>
                <IconButton onClick={() => setShowPassword(!showPassword)} edge='end'>
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            )
          }}
        />

        {/* Confirm Pincode Input */}
        <TextField
          fullWidth
          label='Confirm new pincode'
          variant='outlined'
          sx={{ mb: 2 }}
          {...formik.getFieldProps('confirmPincode')}
          error={formik.touched.confirmPincode && Boolean(formik.errors.confirmPincode)}
          helperText={formik.touched.confirmPincode && formik.errors.confirmPincode}
        />

        {/* Terms Checkbox */}
        <FormControlLabel
          control={<Checkbox {...formik.getFieldProps('terms')} checked={formik.values.terms} />}
          label='I agree to the Terms & Conditions'
        />

        {/* Continue Button */}
        <Button type='submit' variant='contained' fullWidth disabled={!formik.isValid}>
          Continue
        </Button>
      </Box>
    </Box>
  )
}

export default NewPincodeScreen
