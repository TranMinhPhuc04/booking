import { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Box,
  InputAdornment,
  OutlinedInput,
  Stack,
  Typography,
  IconButton,
  Button,
  Dialog,
  DialogContent,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import EyeOutlined from '@ant-design/icons/EyeOutlined';
import EyeInvisibleOutlined from '@ant-design/icons/EyeInvisibleOutlined';
import { useNotification } from '../../../context/NotificationContext';
import CloseIcon from '@mui/icons-material/Close';
import AuthServices from '../../../services/Auth.services';

const validationSchema = Yup.object().shape({
  password: Yup.string()
    .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
    .required('Vui lòng nhập mật khẩu'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password'), null], 'Mật khẩu không khớp')
    .required('Vui lòng xác nhận mật khẩu'),
});

export default function ModalRestPassword({ open, onClose, email }) {
  const { notification } = useNotification();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleFinish = async values => {
    try {
      const response = await AuthServices.resetPassword({
        email: email,
        password: values.password,
        password_confirmation: values.confirmPassword,
      });
      formik.resetForm();
      notification({
        message: response.data.message,
        severity: 'success',
      });
      onClose();
    } catch (error) {
      notification({
        message: error.message || 'Something went wrong',
        severity: 'error',
        duration: 3000,
      });
    }
  };

  const handleClose = () => {
    formik.resetForm();
    onClose();
  };

  const formik = useFormik({
    initialValues: {
      password: '',
      confirmPassword: '',
    },
    validationSchema,
    onSubmit: handleFinish,
  });

  const { values, errors, touched, handleChange, handleBlur, handleSubmit } = formik;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogContent>
        <Box sx={{ width: '100%' }}>
          <Grid container spacing={3}>
            <Grid size={12} sx={{ width: '100%' }}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={1}
                sx={{ mb: 3 }}
              >
                <Typography variant="h4" sx={{ fontWeight: 500 }}>
                  Reset Password
                </Typography>
                <IconButton size="small" onClick={handleClose}>
                  <CloseIcon />
                </IconButton>
              </Stack>
            </Grid>

            <Grid size={12}>
              <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
                <Grid container spacing={3}>
                  <Grid size={12}>
                    <Stack spacing={3} sx={{ width: '100%' }}>
                      <Stack spacing={1} sx={{ width: '100%' }}>
                        <OutlinedInput
                          type="email"
                          value={email}
                          disabled
                          fullWidth
                          sx={{ bgcolor: 'grey.100', width: '100%' }}
                        />
                      </Stack>

                      <Stack spacing={1} sx={{ width: '100%' }}>
                        <OutlinedInput
                          id="password-reset"
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          placeholder="Enter new password"
                          value={values.password}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          error={touched.password && !!errors.password}
                          fullWidth
                          sx={{ bgcolor: 'grey.100', width: '100%' }}
                          endAdornment={
                            <InputAdornment position="end">
                              <IconButton
                                onClick={() => setShowPassword(!showPassword)}
                                edge="end"
                                size="small"
                              >
                                {showPassword ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                              </IconButton>
                            </InputAdornment>
                          }
                        />
                        {touched.password && errors.password && (
                          <Typography variant="caption" color="error">
                            {errors.password}
                          </Typography>
                        )}
                      </Stack>

                      <Stack spacing={1} sx={{ width: '100%' }}>
                        <OutlinedInput
                          id="confirm-password-reset"
                          type={showConfirmPassword ? 'text' : 'password'}
                          name="confirmPassword"
                          placeholder="Confirm new password"
                          value={values.confirmPassword}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          error={touched.confirmPassword && !!errors.confirmPassword}
                          fullWidth
                          sx={{ bgcolor: 'grey.100', width: '100%' }}
                          endAdornment={
                            <InputAdornment position="end">
                              <IconButton
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                edge="end"
                                size="small"
                              >
                                {showConfirmPassword ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                              </IconButton>
                            </InputAdornment>
                          }
                        />
                        {touched.confirmPassword && errors.confirmPassword && (
                          <Typography variant="caption" color="error">
                            {errors.confirmPassword}
                          </Typography>
                        )}
                      </Stack>
                    </Stack>
                  </Grid>

                  <Grid size={12} sx={{ mt: 2 }}>
                    <Button
                      fullWidth
                      size="large"
                      type="submit"
                      variant="contained"
                      sx={{
                        py: 1.5,
                        fontSize: '1rem',
                        width: '100%',
                      }}
                    >
                      Reset Password
                    </Button>
                  </Grid>
                </Grid>
              </Box>
            </Grid>
          </Grid>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
