import React, { useState, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTitle } from '../../../hooks';
import { useFormik } from 'formik';
import {
  Box,
  Stack,
  Typography,
  Button,
  TextField,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { AnimateButton, Notification } from '../../../components';
import * as Yup from 'yup';
import { AuthServices } from '../../../services';
import AuthLayout from '../../../layouts/AuthLayoutV2';
const ForgotPassword = () => {
  useTitle('Forgot Password');
  const navigate = useNavigate();
  const notificationRef = useRef(null);

  // Validation schema
  const validationSchema = Yup.object({
    email: Yup.string()
      .email('Email is not valid')
      .required('Email is required'),
  });

  // Initial values
  const initialValues = {
    email: '',
  };

  // Handle forgot password
  const handleForgotPassword = useCallback(
    async values => {
      try {

        // Call send OTP API
        const response = await AuthServices.sendOtp({ email: values.email });

        // Check if response is successful (handle different response formats)
        if (response && (response.code === 200 || response.status === 200 || response.data)) {
          if (notificationRef.current) {
            notificationRef.current.showNotification(
              response.message || response.data?.message || 'OTP code has been sent to your email!',
              'success'
            );
          }

          // Navigate to confirm OTP page with email in URL
          setTimeout(() => {
            const encodedEmail = encodeURIComponent(values.email);
            // Persist initial resend countdown expiry (120s) so confirm page starts counting immediately
            try {
              const key = `resendOtpExpiry:${values.email}`;
              const expiryAtMs = Date.now() + 120 * 1000;
              localStorage.setItem(key, String(expiryAtMs));
            } catch (_) { }
            navigate(`/forgot-password/confirm?email=${encodedEmail}`);
          }, 1500);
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
        console.error('Send OTP error:', error);
        if (notificationRef.current) {
          notificationRef.current.showNotification(
            error.message || 'An error occurred, please try again!',
            'error'
          );
        }
      }
    },
    [navigate]
  );

  const formik = useFormik({
    initialValues,
    validationSchema,
    onSubmit: handleForgotPassword,
  });

  const { values, errors, handleChange, handleBlur, handleSubmit } = formik;

  return (
    <AuthLayout backTo="/login">
      {/* Main Form Container */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          width: '360px',
        }}
      >
        {/* Title */}
        <Typography
          variant="h4"
          component="h1"
          sx={{
            fontWeight: 600,
            fontSize: '36px',
            lineHeight: '44px',
            color: '#181D27',
            textAlign: 'left',
            alignSelf: 'flex-start',
            marginBottom: '16px',
          }}
        >
          Forgot password
        </Typography>

        {/* Supporting Text */}
        <Typography
          variant="body1"
          sx={{
            fontSize: '16px',
            lineHeight: '24px',
            color: '#535862',
            textAlign: 'left',
            alignSelf: 'flex-start',
            marginBottom: '24px',
            width: '360px',
          }}
        >
          Please enter your email to reset it.
        </Typography>

        {/* Form */}
        <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
          <Stack spacing={3}>
            {/* Email Input Field */}
            <Box sx={{ width: '100%' }}>
              <TextField
                id="email-forgot"
                type="email"
                name="email"
                placeholder="Enter your email"
                value={values.email}
                onChange={handleChange}
                onBlur={handleBlur}
                error={!!errors.email}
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
                      border: 'none',
                    },
                  },
                  '& .MuiInputBase-input': {
                    padding: '10px 14px',
                    fontSize: '16px',
                    lineHeight: '24px',
                    color: values.email ? '#181D27' : '#717680',
                  },
                }}
              />
              {errors.email && (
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
                  {errors.email}
                </Typography>
              )}
            </Box>

            {/* Confirm Button */}
            <Button
              fullWidth
              type="submit"
              disabled={!values.email}
              sx={{
                height: '44px',
                backgroundColor: values.email ? '#f36f40' : '#F5F5F5',
                color: values.email ? '#FFFFFF' : '#ffffff',
                border: '1px solid #E9EAEB',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 500,
                textTransform: 'none',
                '&:hover': {
                  backgroundColor: values.email ? '#f36f40' : '#ffffff',
                  color: values.email ? '#ffffff' : '#ffffff',
                  border: '1px solid #f36f40',
                },
                '&:disabled': {
                  backgroundColor: '#F5F5F5',
                  color: '#A4A7AE',
                  border: '1px solid #E9EAEB',
                },
              }}
            >
              Confirm
            </Button>
          </Stack>
        </Box>

        {/* Back to Login Button */}
        <Box
          sx={{
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            marginTop: '24px',
          }}
        >
          <Button
            component={Link}
            to="/login"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              color: '#F05123',
              fontSize: '14px',
              fontWeight: 500,
              textTransform: 'none',
              padding: '10px 14px',
              borderRadius: '12px',
              '&:hover': {
                backgroundColor: '#F05123',
                color: '#ffffff',
              },
            }}
          >
            Back to Login
            <ArrowForwardIcon sx={{ fontSize: '20px' }} />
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
    </AuthLayout>
  );
};

export default ForgotPassword;
