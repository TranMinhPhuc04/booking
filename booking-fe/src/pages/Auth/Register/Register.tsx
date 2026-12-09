import { useState, useRef } from 'react'
import { useNavigate, Link } from 'react-router'
import {
  Box,
  Button,
  TextField,
  Typography,
  IconButton,
  InputAdornment,
  Checkbox,
  FormControlLabel,
  useTheme
} from '@mui/material'
import { Notification } from '../../../components'
import { Visibility, VisibilityOff, Clear } from '@mui/icons-material'
import { useFormik } from 'formik'
import { validationSchemaRegister } from '../../../validation/auth'
import { intialValuesRegister } from '../../../constants/initialValue'
import { IRegister } from '../../../types/pages/auth'
import { httpClient } from '../../../utils/settings'
import { NotificationMethods } from '../../../types/Components/NotificationProps'
import { get } from 'lodash'

const Register = () => {
  //navigate
  const navigate = useNavigate()

  const theme = useTheme()

  //ref component
  const notificationRef = useRef<NotificationMethods | null>(null)

  const [showPassword, setShowPassword] = useState(false)

  const handleRegister = async (values: IRegister) => {
    try {
      const response = await httpClient.post('/api/auth/register', values)

      if (
        (get(response, 'data.status_code') === 200 || get(response, 'data.status_code') === 201) &&
        notificationRef.current
      ) {
        notificationRef.current?.showNotification('Register success', 'success')
        setTimeout(() => {
          navigate('/login')
        }, 500)
      }
    } catch (error: unknown) {
      const errorsArray: string[] = []
      const errorData = get(error, 'response.data.message', {}) as Record<string, string[]>

      Object.keys(errorData).forEach((key) => {
        errorsArray.push(...(errorData[key] || []))
      })

      if (notificationRef.current) {
        notificationRef.current?.showNotification(errorsArray.join('\n'), 'error')
      }
    }
  }
  const formik = useFormik<IRegister>({
    initialValues: intialValuesRegister,
    validationSchema: validationSchemaRegister,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: handleRegister
  })

  return (
    <Box
      sx={{
        mt: 3,
        width: '100%',
        maxWidth: 400,
        mx: 'auto'
      }}
    >
      <Typography variant='largeTitleSemiBold' sx={{ mb: 1 }}>
        Create an account
      </Typography>
      <Typography variant='body14Regular' sx={{ mb: 3, color: theme.palette.customColors.neutralMain }}>
        Enter your account details below or{' '}
        <Typography to='/login' component={Link} variant='body14SemiBold' sx={{ color: theme.palette.primary.main }}>
          log in
        </Typography>
      </Typography>

      <Box component='form' onSubmit={formik.handleSubmit}>
        <Typography variant='subheadline14SemiBold'>Username</Typography>
        <TextField
          fullWidth
          variant='outlined'
          sx={{
            mb: 2,
            '& .MuiOutlinedInput-root': { borderRadius: 2 }
          }}
          {...formik.getFieldProps('username')}
          error={formik.touched.username && Boolean(formik.errors.username)}
          helperText={formik.touched.username && formik.errors.username}
          InputProps={{
            endAdornment: formik.values.username && (
              <InputAdornment position='end'>
                <IconButton onClick={() => formik.setFieldValue('username', '')} edge='end'>
                  <Clear />
                </IconButton>
              </InputAdornment>
            )
          }}
        />

        <Typography variant='subheadline14SemiBold'>Email</Typography>
        <TextField
          fullWidth
          variant='outlined'
          sx={{
            mb: 2,
            '& .MuiOutlinedInput-root': { borderRadius: 2 }
          }}
          {...formik.getFieldProps('email')}
          error={formik.touched.email && Boolean(formik.errors.email)}
          helperText={formik.touched.email && formik.errors.email}
        />

        <Typography variant='subheadline14SemiBold'>Pincode</Typography>
        <TextField
          fullWidth
          variant='outlined'
          type={showPassword ? 'text' : 'password'}
          sx={{
            mb: 2,
            '& .MuiOutlinedInput-root': { borderRadius: 2 }
          }}
          {...formik.getFieldProps('password')}
          error={formik.touched.password && Boolean(formik.errors.password)}
          helperText={formik.touched.password && formik.errors.password}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position='end'>
                  <IconButton onClick={() => setShowPassword(!showPassword)} edge='end'>
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }
          }}
        />

        <FormControlLabel
          control={<Checkbox {...formik.getFieldProps('terms')} checked={formik.values.terms} />}
          label={
            <Typography variant='body14Regular' sx={{ color: theme.palette.customColors.neutralMain }}>
              I agree to the{' '}
              <Typography
                component={Link}
                to='/terms'
                variant='callout12Medium'
                sx={{ color: theme.palette.primary.main, textDecoration: 'none' }}
              >
                Terms & Conditions
              </Typography>
            </Typography>
          }
          sx={{ mb: 2 }}
        />

        <Button
          type='submit'
          variant='contained'
          fullWidth
          sx={{
            mt: 2,
            bgcolor: formik.isValid ? theme.palette.primary.dark : theme.palette.customColors.neutralMain,
            color: '#fff',
            height: 50,
            borderRadius: 2,
            textTransform: 'none'
          }}
          disabled={!formik.isValid}
        >
          <Typography variant='heading16Medium'>Sign Up</Typography>
        </Button>
      </Box>

      <Notification ref={notificationRef} open={false} onClose={() => {}} message={''} severity={'error'} />
    </Box>
  )
}

export default Register
