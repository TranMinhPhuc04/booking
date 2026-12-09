import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../../hooks';
import { useFormik } from 'formik';
import {
  Box,
  InputAdornment,
  InputLabel,
  OutlinedInput,
  Stack,
  Typography,
  IconButton,
  Button,
  TextField,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import EyeOutlined from '@ant-design/icons/EyeOutlined';
import EyeInvisibleOutlined from '@ant-design/icons/EyeInvisibleOutlined';
import EmailIcon from '@mui/icons-material/Email';
import LockIcon from '@mui/icons-material/Lock';
import { AnimateButton, Notification } from '../../../components';
import { get } from 'lodash';
import { AuthServices, LocationServices } from '../../../services';
import { initialValueLogin } from '../../../constants/initialValue';
import validationSchema from '../../../validation/Auth';
import { NOTIFICATION_LOGIN } from '../../../helpers';
import { useDispatch } from 'react-redux';
import { setCheckIsRoleTherapist } from '../../../store/reducers/tenant.reducer';
import { login } from '../../../store/reducers/user.reducer';
import { Link } from 'react-router-dom';
import { useNotification } from '../../../context/NotificationContext';

const Login = () => {
  useTitle('Login Komo');
  const { notification } = useNotification();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showPassword, setShowPassword] = useState(false);

  // Toggle password visibility
  const togglePasswordVisibility = useCallback(() => {
    setShowPassword(prev => !prev);
  }, []);

  const handleMouseDownPassword = useCallback(event => {
    event.preventDefault();
  }, []);

  // Handle login
  const handleLogin = useCallback(
    async values => {
      try {
        const response = await AuthServices.login(values);
        console.log(response)
        // Dispatch login action to update Redux store with user data
        dispatch(login(response.user));
        notification({
          message: response.message,
        });
        navigate('/');
      } catch (error) {
        notification({
          message: error.message,
          severity: 'error',
        });
      }
    },
    [navigate, dispatch]
  );

  const { values, errors, handleChange, handleBlur, handleSubmit } = useFormik({
    initialValues: initialValueLogin,
    validationSchema,
    onSubmit: handleLogin,
  });

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: '400px',
        display: 'flex',
        flexDirection: 'column',
        gap: '48px',
      }}
    >
      {/* Header and Form Section */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: '32px',
        }}
      >
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <Typography
            variant="h3"
            sx={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '36px',
              fontWeight: 600,
              lineHeight: '44px',
              letterSpacing: '-2%',
              color: '#181D27',
              margin: 0,
            }}
          >
            Login
          </Typography>
          <Typography
            variant="body1"
            sx={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '16px',
              fontWeight: 400,
              lineHeight: '24px',
              color: '#535862',
              maxWidth: '360px',
            }}
          >
            Log in to manage your services and customer bookings
          </Typography>
        </Box>

        {/* Form */}
        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={3}>
            {/* Email Field */}
            <Box>
              <Stack spacing={1}>
                <InputLabel
                  htmlFor="email-login"
                  sx={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '14px',
                    fontWeight: 500,
                    lineHeight: '20px',
                    color: '#414651',
                  }}
                >
                  Email
                </InputLabel>
                <OutlinedInput
                  id="email-login"
                  type="text"
                  name="identity"
                  placeholder="Enter your email"
                  value={values.identity}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={!!errors.identity}
                  fullWidth
                  sx={{
                    borderRadius: '8px',
                    '& .MuiOutlinedInput-root': {
                      padding: '10px 14px',
                      fontSize: '16px',
                      fontFamily: 'Inter, sans-serif',
                      '& fieldset': {
                        borderColor: '#D5D7DA',
                      },
                      '&:hover fieldset': {
                        borderColor: '#D5D7DA',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#F36F40',
                      },
                    },
                    '& .MuiInputBase-input::placeholder': {
                      color: '#717680',
                      fontSize: '16px',
                      fontFamily: 'Inter, sans-serif',
                    },
                  }}
                />
                {errors.identity && (
                  <Typography
                    component="span"
                    sx={{
                      color: '#F36F40',
                      fontSize: '14px',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  >
                    {errors.identity}
                  </Typography>
                )}
              </Stack>
            </Box>

            {/* Password Field */}
            <Box>
              <Stack spacing={1}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <InputLabel
                    htmlFor="password-login"
                    sx={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: '14px',
                      fontWeight: 500,
                      lineHeight: '20px',
                      color: '#414651',
                    }}
                  >
                    Password
                  </InputLabel>
                  <Typography
                    component="span"
                    sx={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: '14px',
                      fontWeight: 500,
                      lineHeight: '20px',
                      color: '#F36F40',
                      cursor: 'pointer',
                      '&:hover': {
                        textDecoration: 'underline',
                      },
                    }}
                    onClick={() => navigate('/forgot-password')}
                  >
                    Forgot password
                  </Typography>
                </Box>
                <OutlinedInput
                  id="password-login"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter your password"
                  value={values.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={!!errors.password}
                  fullWidth
                  endAdornment={
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={togglePasswordVisibility}
                        onMouseDown={handleMouseDownPassword}
                        edge="end"
                        sx={{
                          paddingRight: '20px',
                          '&:hover': {
                            backgroundColor: 'transparent',
                          },
                        }}
                      >
                        {showPassword ? (
                          <EyeOutlined style={{ fontSize: '20px', color: '#535862' }} />
                        ) : (
                          <EyeInvisibleOutlined style={{ fontSize: '20px', color: '#535862' }} />
                        )}
                      </IconButton>
                    </InputAdornment>
                  }
                  sx={{
                    borderRadius: '8px',
                    '& .MuiOutlinedInput-root': {
                      padding: '10px 12px',
                      fontSize: '16px',
                      fontFamily: 'Inter, sans-serif',
                      '& fieldset': {
                        borderColor: '#D5D7DA',
                      },
                      '&:hover fieldset': {
                        borderColor: '#D5D7DA',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#F36F40',
                      },
                    },
                    '& .MuiInputBase-input::placeholder': {
                      color: '#717680',
                      fontSize: '16px',
                      fontFamily: 'Inter, sans-serif',
                    },
                  }}
                />
                {errors.password && (
                  <Typography
                    component="span"
                    sx={{
                      color: '#F36F40',
                      fontSize: '14px',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  >
                    {errors.password}
                  </Typography>
                )}
              </Stack>
            </Box>

            {/* Submit Button */}
            <Box>
              <Button
                fullWidth
                type="submit"
                variant="contained"
                disabled={!values.identity || !values.password}
                sx={{
                  height: '48px',
                  borderRadius: '8px',
                  backgroundColor: values.identity && values.password ? '#F36F40' : '#F5F5F5',
                  color: values.identity && values.password ? '#FFFFFF' : '#A4A7AE',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '16px',
                  fontWeight: 500,
                  lineHeight: '24px',
                  textTransform: 'none',
                  '&:hover': {
                    backgroundColor: values.identity && values.password ? '#E55A2B' : '#F5F5F5',
                  },
                  '&:disabled': {
                    backgroundColor: '#F5F5F5',
                    color: '#A4A7AE',
                  },
                }}
              >
                Continue
              </Button>
            </Box>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
};

export default Login;
