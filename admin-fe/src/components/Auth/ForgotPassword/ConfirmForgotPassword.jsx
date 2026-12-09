import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, Link, useLocation, useSearchParams } from 'react-router-dom';
import { useTitle } from '../../../hooks';
import {
  Box,
  Typography,
  Button,
  TextField,
} from '@mui/material';
import { Notification } from '../..';
import { AuthServices } from '../../../services';
import AuthLayoutV2 from '../../../layouts/AuthLayoutV2';

const ConfirmForgotPassword = () => {
  useTitle('Confirm OTP');
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const notificationRef = useRef(null);

  // Get email from URL params
  const email = searchParams.get('email') || '';

  // OTP state
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isOtpComplete, setIsOtpComplete] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [canResend, setCanResend] = useState(false);

  // LocalStorage key for persisting resend timer per email
  const resendExpiryStorageKey = `resendOtpExpiry:${email}`;

  // Handle OTP input change
  const handleOtpChange = (index, value) => {
    // Only allow numbers
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Check if OTP is complete
    const isComplete = newOtp.every(digit => digit !== '');
    setIsOtpComplete(isComplete);

    // Auto focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  // Handle backspace
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  // Handle paste
  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newOtp = [...otp];

    for (let i = 0; i < pastedData.length && i < 6; i++) {
      newOtp[i] = pastedData[i];
    }

    setOtp(newOtp);
    setIsOtpComplete(newOtp.every(digit => digit !== ''));
  };

  // Handle verify OTP
  const handleVerifyOtp = useCallback(
    async () => {
      try {
        const otpString = otp.join('');

        // Call verify OTP API
        const response = await AuthServices.verifyOtp({
          email: email,
          otp: otpString
        });

        if (response.code === 200) {
          if (notificationRef.current) {
            notificationRef.current.showNotification(
              response.message || 'OTP verified successfully!',
              'success'
            );
          }

          // Navigate to change password page with token
          // Clear any persisted resend timer on success
          try { localStorage.removeItem(resendExpiryStorageKey); } catch (_) { }
          setTimeout(() => navigate('/forgot-password/change-password', {
            state: {
              email,
              otp: otpString,
              token: response.token,
              user: response.user
            }
          }), 1500);
        }
      } catch (error) {
        console.error(error);
        if (notificationRef.current) {
          notificationRef.current.showNotification(
            error.message || 'Invalid OTP, please try again!',
            'error'
          );
        }
      }
    },
    [otp, navigate, email]
  );

  // Handle resend OTP
  const handleResendOtp = useCallback(async () => {
    try {

      // Call resend OTP API
      const response = await AuthServices.resendOtp({ email: email });

      if (response.code === 200) {
        if (notificationRef.current) {
          notificationRef.current.showNotification(
            response.message || 'OTP has been resent!',
            'success'
          );
        }

        // Start and persist resend timer (120s)
        const expiryAtMs = Date.now() + 120 * 1000;
        try { localStorage.setItem(resendExpiryStorageKey, String(expiryAtMs)); } catch (_) { }
        setResendTimer(120);
        setCanResend(false);
      }
    } catch (error) {
      console.error(error);
      if (notificationRef.current) {
        notificationRef.current.showNotification(
          error.message || 'Failed to resend OTP, please try again!',
          'error'
        );
      }
    }
  }, [email]);

  // Resend timer effect
  useEffect(() => {
    let interval;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => {
          if (prev <= 1) {
            // Countdown finished → allow resend and clear persisted expiry
            setCanResend(true);
            try { localStorage.removeItem(resendExpiryStorageKey); } catch (_) { }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  // Initialize/restore resend timer from localStorage on mount or when email changes
  useEffect(() => {
    try {
      const stored = localStorage.getItem(resendExpiryStorageKey);
      if (stored) {
        const expiryAtMs = Number(stored);
        const nowMs = Date.now();
        const remainingSec = Math.ceil((expiryAtMs - nowMs) / 1000);
        if (Number.isFinite(remainingSec) && remainingSec > 0) {
          setResendTimer(remainingSec);
          setCanResend(false);
          return;
        }
        // Expired → clear key
        try { localStorage.removeItem(resendExpiryStorageKey); } catch (_) { }
      }
    } catch (_) { }
    // No active countdown found
    setResendTimer(0);
    setCanResend(true);
  }, [resendExpiryStorageKey]);

  // Redirect to forgot password if no email in URL
  useEffect(() => {
    if (!email) {
      navigate('/forgot-password');
    }
  }, [email, navigate]);

  return (
    <AuthLayoutV2 backTo="/forgot-password">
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
            textAlign: 'center',
            marginBottom: '16px',
          }}
        >
          Change password
        </Typography>

        {/* Supporting Text */}
        <Typography
          variant="body1"
          sx={{
            fontSize: '16px',
            lineHeight: '24px',
            color: '#535862',
            textAlign: 'center',
            marginBottom: '24px',
            width: '360px',
          }}
        >
          Enter the 6-digit code we sent to your email {email}
        </Typography>

        {/* OTP Input Section */}
        <Box sx={{ width: '100%', marginBottom: '24px' }}>
          {/* OTP Label */}
          <Typography
            variant="body2"
            sx={{
              fontSize: '14px',
              fontWeight: 500,
              color: '#414651',
              marginBottom: '6px',
            }}
          >
            OTP code
          </Typography>

          {/* OTP Input Fields */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              justifyContent: 'center',
              marginBottom: '12px',
            }}
          >
            {otp.map((digit, index) => (
              <React.Fragment key={index}>
                <TextField
                  id={`otp-${index}`}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  inputProps={{
                    maxLength: 1,
                    style: {
                      textAlign: 'center',
                      fontSize: '30px',
                      fontWeight: 500,
                      color: digit ? '#f36f40' : '#D5D7DA',
                      padding: '2px 8px',
                    },
                  }}
                  placeholder="0"
                  sx={{
                    width: '42px',
                    height: '42px',
                    '& .MuiOutlinedInput-root': {
                      height: '42px',
                      '& fieldset': {
                        borderColor: '#E9EAEB',
                        borderWidth: '0 0 1px 0',
                        borderRadius: 0,
                      },
                      '&:hover fieldset': {
                        borderColor: '#E9EAEB',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#E9EAEB',
                        borderWidth: '0 0 1px 0',
                      },
                    },
                  }}
                />
                {index === 2 && (
                  <Typography
                    variant="h6"
                    sx={{
                      fontSize: '36px',
                      fontWeight: 600,
                      color: otp.some(digit => digit !== '') ? '#f36f40' : '#D5D7DA',
                      margin: '0 4px',
                      lineHeight: '64px',
                    }}
                  >
                    -
                  </Typography>
                )}
              </React.Fragment>
            ))}
          </Box>

          {/* Resend Text */}
          <Typography
            variant="body2"
            sx={{
              fontSize: '14px',
              color: '#414651',
              textAlign: 'center',
              width: '227px',
              margin: '0 auto',
            }}
          >
            Didn't get a code?{' '}
            {canResend ? (
              <Typography
                component="span"
                onClick={handleResendOtp}
                sx={{
                  color: '#f36f40',
                  cursor: 'pointer',
                  fontWeight: 500,
                  '&:hover': {
                    textDecoration: 'underline',
                    color: '#f36f40',
                  },
                }}
              >
                Click to resend.
              </Typography>
            ) : (
              <Typography
                component="span"
                sx={{
                  color: '#414651',
                }}
              >
                Resend in {resendTimer}s
              </Typography>
            )}
          </Typography>
        </Box>

        {/* Verify Button */}
        <Button
          fullWidth
          onClick={handleVerifyOtp}
          disabled={!isOtpComplete}
          sx={{
            height: '44px',
            backgroundColor: isOtpComplete ? '#f36f40' : '#F5F5F5',
            color: isOtpComplete ? '#FFFFFF' : '#ffffff',
            border: '1px solid #E9EAEB',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 500,
            textTransform: 'none',
            '&:hover': {
              backgroundColor: isOtpComplete ? '#f36f40' : '#F5F5F5',
              color: isOtpComplete ? '#ffffff' : '#ffffff',
            },
            '&:disabled': {
              backgroundColor: '#F5F5F5',
              color: '#A4A7AE',
              border: '1px solid #E9EAEB',
            },
          }}
        >
          Verify
        </Button>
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

export default ConfirmForgotPassword;
