import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useTitle } from '../../../hooks';
import { useFormik } from 'formik';
import {
  Box,
  Stack,
  Typography,
  Button,
  IconButton,
  InputAdornment,
  TextField,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import { Notification } from '../..';
import * as Yup from 'yup';
import { AuthServices } from '../../../services';
import AuthLayoutV2 from '../../../layouts/AuthLayoutV2';

const ChangePassword = () => {
  useTitle('Change Password');
  const navigate = useNavigate();
  const location = useLocation();
  const notificationRef = useRef(null);

  // Get email, otp, token and user from location state
  const { email, otp, token, user } = location.state || {};

  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password validation rules
  const passwordValidationRules = [
    {
      id: 'length',
      text: 'At least 8 characters',
      test: (password) => password && password.length >= 8,
    },
    {
      id: 'number',
      text: 'Contains one number',
      test: (password) => password && /\d/.test(password),
    },
    {
      id: 'special',
      text: 'Contains one special character',
      test: (password) => password && /[!@#$%^&*(),.?":{}|<>]/.test(password),
    },
  ];

  // Validation schema
  const validationSchema = Yup.object({
    password: Yup.string()
      .min(8, 'Password must be at least 8 characters')
      .matches(/\d/, 'Password must contain at least one number')
      .matches(/[!@#$%^&*(),.?":{}|<>]/, 'Password must contain at least one special character')
      .required('Password is required'),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref('password'), null], 'Passwords must match')
      .required('Confirm password is required'),
  });

  // Initial values
  const initialValues = {
    password: '',
    confirmPassword: '',
  };

  // Handle change password
  const handleChangePassword = useCallback(
    async values => {
      try {

        // Call reset password API with token from verify-otp
        const response = await AuthServices.resetPassword({
          email: email,
          otp: otp,
          password: values.password,
          password_confirmation: values.confirmPassword
        }, token);


        // Check if response is successful (handle different response formats)
        if (response && (response.code === 200 || response.status === 200 || response.message)) {
          // Navigate to success screen
          navigate('/forgot-password/success');
        } else {
          console.error('Unexpected response format:', response);
          if (notificationRef.current) {
            notificationRef.current.showNotification(
              'Unexpected response from server',
              'error'
            );
          }
        }
      } catch (error) {
        console.error('Reset password error:', error);
        if (notificationRef.current) {
          notificationRef.current.showNotification(
            error.message || 'An error occurred, please try again!',
            'error'
          );
        }
      }
    },
    [navigate, email, otp, token]
  );

  const formik = useFormik({
    initialValues,
    validationSchema,
    onSubmit: handleChangePassword,
  });

  const { values, errors, handleChange, handleBlur, handleSubmit } = formik;

  // Sanitize input to remove diacritics (including đ/Đ)
  const handleInputChange = useCallback(
    (event) => {
      const { name, value } = event.target;
      if (name === 'password' || name === 'confirmPassword') {
        const sanitized = value
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/Đ/g, 'D');
        formik.setFieldValue(name, sanitized, true);
        return;
      }
      handleChange(event);
    },
    [formik, handleChange]
  );

  // Check if form is valid for button state
  const isFormValid = values.password && values.confirmPassword && !errors.password && !errors.confirmPassword;

  // Redirect if no email, otp or token
  useEffect(() => {
    if (!email || !otp || !token) {
      navigate('/forgot-password');
    }
  }, [email, otp, token, navigate]);

  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleToggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  return (
    <AuthLayoutV2 backTo="/forgot-password/confirm">
      {/* Main Form Container */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '48px',
          width: '360px',
        }}
      >
        {/* Header Section */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '32px',
            width: '100%',
          }}
        >
          {/* Title and Subtitle */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              width: '100%',
            }}
          >
            <Typography
              variant="h4"
              component="h1"
              sx={{
                fontWeight: 600,
                fontSize: '36px',
                lineHeight: '44px',
                color: '#181D27',
                textAlign: 'left',
              }}
            >
              Change password
            </Typography>

            <Typography
              variant="body1"
              sx={{
                fontSize: '16px',
                lineHeight: '24px',
                color: '#535862',
                textAlign: 'left',
                width: '360px',
              }}
            >
              Please enter a new password.
            </Typography>
          </Box>

          {/* Form */}
          <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
            <Stack spacing={2}>
              {/* New Password Field */}
              <Box sx={{ width: '100%' }}>
                <Stack spacing={1}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: '14px',
                      fontWeight: 500,
                      color: '#414651',
                    }}
                  >
                    Enter new password
                  </Typography>

                  <TextField
                    id="password-change"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="••••••••"
                    value={values.password}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    error={!!errors.password}
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '8px',
                        border: '1px solid #D5D7DA',
                        '& fieldset': {
                          border: 'none',
                        },
                        '&:hover fieldset': {
                          border: 'none',
                        },
                        '&.Mui-focused fieldset': {
                          border: '2px solid #F36F40',
                        },
                      },
                      '& .MuiInputBase-input': {
                        padding: '10px 14px',
                        fontSize: '16px',
                        lineHeight: '24px',
                        color: values.password ? '#181D27' : '#717680',
                      },
                    }}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label="toggle password visibility"
                            onClick={handleTogglePasswordVisibility}
                            edge="end"
                            sx={{ color: '#535862' }}
                          >
                            {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />

                  {/* Password Validation Rules */}
                  {values.password && !passwordValidationRules.every(rule => rule.test(values.password)) && (
                    <Stack spacing={1} sx={{ marginTop: '8px' }}>
                      {passwordValidationRules.map((rule) => {
                        const isValid = rule.test(values.password);
                        return (
                          <Box
                            key={rule.id}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            {isValid ? (
                              <CheckIcon sx={{ color: '#17B26A', fontSize: 20 }} />
                            ) : (
                              <CloseIcon sx={{ color: '#F04438', fontSize: 20 }} />
                            )}
                            <Typography
                              variant="body2"
                              sx={{
                                fontSize: '14px',
                                color: isValid ? '#17B26A' : '#F04438',
                              }}
                            >
                              {rule.text}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Stack>
                  )}
                </Stack>
              </Box>

              {/* Confirm Password Field */}
              <Box sx={{ width: '100%' }}>
                <Stack spacing={1}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: '14px',
                      fontWeight: 500,
                      color: '#414651',
                    }}
                  >
                    Confirm new password
                  </Typography>

                  <TextField
                    id="confirm-password-change"
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    placeholder="••••••••"
                    value={values.confirmPassword}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    error={!!errors.confirmPassword}
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '8px',
                        border: '1px solid #D5D7DA',
                        '& fieldset': {
                          border: 'none',
                        },
                        '&:hover fieldset': {
                          border: 'none',
                        },
                        '&.Mui-focused fieldset': {
                          border: '2px solid #F36F40',
                        },
                      },
                      '& .MuiInputBase-input': {
                        padding: '10px 14px',
                        fontSize: '16px',
                        lineHeight: '24px',
                        color: values.confirmPassword ? '#181D27' : '#717680',
                      },
                    }}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label="toggle confirm password visibility"
                            onClick={handleToggleConfirmPasswordVisibility}
                            edge="end"
                            sx={{ color: '#535862' }}
                          >
                            {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                  {errors.confirmPassword && (
                    <Typography
                      component="span"
                      color="error"
                      variant="body2"
                      sx={{
                        fontSize: '14px',
                        marginTop: '6px',
                        display: 'block',
                      }}
                    >
                      {errors.confirmPassword}
                    </Typography>
                  )}
                </Stack>
              </Box>
            </Stack>
          </Box>
        </Box>

        {/* Update Password Button */}
        <Box sx={{ width: '100%' }}>
          <Button
            fullWidth
            type="submit"
            disabled={!isFormValid}
            onClick={handleSubmit}
            sx={{
              height: '44px',
              backgroundColor: isFormValid ? '#F36F40' : '#F5F5F5',
              color: isFormValid ? '#FFFFFF' : '#A4A7AE',
              border: '1px solid #E9EAEB',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 500,
              textTransform: 'none',
              '&:hover': {
                backgroundColor: isFormValid ? '#E04A1F' : '#F5F5F5',
                color: isFormValid ? '#FFFFFF' : '#ffffff',
              },
              '&:disabled': {
                backgroundColor: '#F5F5F5',
                color: '#A4A7AE',
                border: '1px solid #E9EAEB',
              },
            }}
          >
            Update password
          </Button>
        </Box>
      </Box>

      {/* Notification */}
      <Notification
        ref={notificationRef}
        open={false}
        onClose={() => { }}
        message=""
        severity="info"
      />
    </AuthLayoutV2>
  );
};

export default ChangePassword;
