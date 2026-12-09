import { FC, JSX, useState, useRef } from 'react'
import { useNavigate, Link as LinkRouter } from 'react-router'
import { Box, Button, TextField, Typography, IconButton, InputAdornment, useTheme } from '@mui/material'
import { Notification } from '../../../components'
import { Visibility, VisibilityOff } from '@mui/icons-material'
import { useFormik } from 'formik'
import { validationSchemaLogin } from '../../../validation/auth'
import { initialValuesLogin } from '../../../constants/initialValue'
import { ACCESS_TOKEN, commonSettings, httpClient } from '../../../utils/settings'
import { ILogin } from '../../../types/pages/auth'
import { NotificationMethods } from '../../../types/Components/NotificationProps'
import { get } from 'lodash'

const Login: FC = (): JSX.Element => {
  //theme MUI
  const theme = useTheme()

  //navigate
  const navigate = useNavigate()

  //ref component
  const notificationRef = useRef<NotificationMethods | null>(null)

  const [showPassword, setShowPassword] = useState(false)

  const handleLogin = async (values: ILogin) => {
    try {
      const response = await httpClient.post('/api/auth/login', values)

      if ((get(response, 'status') === 200 || get(response, 'data.status_code') === 200) && notificationRef.current) {
        commonSettings.setStorage(ACCESS_TOKEN, get(response, 'data.token', ''))
        commonSettings.setStorage('userId', get(response, 'data.id', ''))

        notificationRef.current?.showNotification('Login success', 'success')

        setTimeout(() => {
          navigate('/')
        }, 500)
      }
    } catch (error: unknown) {
      if (notificationRef.current) {
        notificationRef.current?.showNotification(get(error, 'response.data.message', ''), 'error')
      }
    }
  }

  const formik = useFormik<ILogin>({
    initialValues: initialValuesLogin,
    validationSchema: validationSchemaLogin,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: handleLogin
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
        Welcome back!
      </Typography>
      <Typography variant='body14Regular' sx={{ mb: 3, color: theme.palette.customColors.neutralMain }}>
        Login below or{' '}
        <Typography
          variant='body14SemiBold'
          sx={{
            color: theme.palette.customColors.primaryDark,
            borderBottomColor: theme.palette.customColors.primaryDark
          }}
          component={LinkRouter}
          to={'/register'}
        >
          create an account
        </Typography>
      </Typography>

      <Box component='form' onSubmit={formik.handleSubmit}>
        <Typography variant='subheadline14SemiBold'>Username or Email</Typography>
        <TextField
          fullWidth
          variant='outlined'
          sx={{
            mb: 2,
            '& .MuiOutlinedInput-root': {
              borderRadius: 2
            }
          }}
          {...formik.getFieldProps('account')}
          error={formik.touched.account && Boolean(formik.errors.account)}
          helperText={formik.touched.account && formik.errors.account}
        />

        <Typography variant='subheadline14SemiBold'>Pincode</Typography>
        <TextField
          fullWidth
          variant='outlined'
          type={showPassword ? 'text' : 'password'}
          sx={{
            mb: 2,
            '& .MuiOutlinedInput-root': {
              borderRadius: 2
            }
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

        <Button
          type='submit'
          variant='contained'
          fullWidth
          sx={{
            mt: 2,
            bgcolor: formik.isValid ? theme.palette.customColors.primaryDark : theme.palette.customColors.neutralMain,
            color: '#fff',
            height: 50,
            fontSize: '16px',
            borderRadius: 2,
            textTransform: 'none',
            '&:hover': {
              bgcolor: '#D9431F'
            }
          }}
          disabled={!formik.isValid}
        >
          <Typography variant='heading16Medium'>Sign In</Typography>
        </Button>
      </Box>

      <Typography
        component={LinkRouter}
        variant='subheadline14Medium'
        to='/forgot-password'
        sx={{
          mt: 2,
          display: 'block',
          textAlign: 'center',
          color: theme.palette.customColors.primaryDark
        }}
      >
        Forgot Pincode
      </Typography>
      <Notification ref={notificationRef} open={false} onClose={() => {}} message={''} severity={'error'} />
    </Box>
  )
}

export default Login
