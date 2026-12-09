import React, { useMemo } from 'react';
import { useFormik } from 'formik';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Select,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { customerService } from '../../../services/Customer.services';
import InputWithLabel from '../../../components/Input/InputWithLabel';
import PhoneNumberField from '../../../components/Input/PhoneNumberField';
import { createCustomerSchema } from '../../../validation/Customer/create-customer';
import { useLocation } from '../../../context/LocationContext';
import { useNotification } from '../../../context/NotificationContext';

const ModalCreateCustomer = ({ open, onClose, onSuccess }) => {
  const { locations } = useLocation();
  const { notification } = useNotification();
  const isMobile = useMediaQuery('(max-width:768px)');

  const formik = useFormik({
    initialValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone_number: '',
      other_contact: '',
      location_id: '',
      service_source: '',
      classification: '',
      preferred_services: '',
      medical_notes: [],
      start_year: '',
      start_month: '',
      start_day: '',
    },
    validationSchema: createCustomerSchema,
    onSubmit: async values => {
      try {
        // Format start_date if all date fields are filled
        if (values.start_year && values.start_month && values.start_day) {
          values.start_date = `${values.start_year}-${String(values.start_month).padStart(2, '0')}-${String(values.start_day).padStart(2, '0')}`;
        }

        // Remove temporary date fields and clean up empty strings to null
        const payload = {
          ...values,
          other_contact: values.other_contact || null,
          service_source: values.service_source || null,
          classification: values.classification || null,
          preferred_services: values.preferred_services || null,
          medical_notes: values.medical_notes.filter(note => note.trim()),
        };

        delete payload.start_year;
        delete payload.start_month;
        delete payload.start_day;

        const res = await customerService.createCustomer(payload);

        if (res.error !== 'The phone number has already been taken.') {
          notification({ message: 'Customer created successfully', severity: 'success' });
          formik.resetForm();
          onSuccess();
          onClose();
          return;
        }
        notification({ message: 'The phone number has already been taken.', severity: 'error' });
      } catch (err) {
        console.error('Create customer failed:', err);
        notification({
          message: err.response?.data?.message || 'Failed to create customer',
          severity: 'error',
        });
      }
    },
  });

  // Tạo options cho năm, tháng, ngày
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: currentYear - 1990 + 1 }, (_, i) => currentYear - i),
    [currentYear]
  );

  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);

  // Tính số ngày trong tháng
  const getDaysInMonth = (year, month) => {
    return new Date(year, month, 0).getDate();
  };

  // Tạo mảng ngày dựa trên năm và tháng đã chọn
  const days = useMemo(() => {
    if (formik.values.start_year && formik.values.start_month) {
      return Array.from(
        { length: getDaysInMonth(formik.values.start_year, formik.values.start_month) },
        (_, i) => i + 1
      );
    }
    return Array.from({ length: 31 }, (_, i) => i + 1);
  }, [formik.values.start_year, formik.values.start_month]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: isMobile ? 0 : 2,
          m: isMobile ? 0 : 2,
        },
      }}
    >
      <DialogTitle
        sx={{
          bgcolor: '#F36F40',
          color: 'white',
          py: 2,
        }}
      >
        <Typography variant="h6" component="div">
          Add New Customer
        </Typography>
      </DialogTitle>

      <DialogContent
        sx={{
          p: 3,
          bgcolor: '#FFF6ED',
        }}
      >
        <Box
          component="form"
          onSubmit={formik.handleSubmit}
          sx={{
            mt: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
            '& .MuiInputBase-root': {
              bgcolor: 'white',
            },
          }}
        >
          {/* Personal Information */}
          <Box>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="w-full">
                <InputWithLabel
                  name="first_name"
                  labelContent="First Name"
                  placeholder="Enter customer's first name"
                  value={formik.values.first_name}
                  handleChangeFormik={formik.handleChange}
                  disabled={false}
                  error={formik.touched.first_name && Boolean(formik.errors.first_name)}
                  formHelpText={formik.touched.first_name && formik.errors.first_name}
                />
              </div>
              <div className="w-full">
                <InputWithLabel
                  name="last_name"
                  labelContent="Last Name"
                  placeholder="Enter customer's last name"
                  value={formik.values.last_name}
                  handleChangeFormik={formik.handleChange}
                  disabled={false}
                  error={formik.touched.last_name && Boolean(formik.errors.last_name)}
                  formHelpText={formik.touched.last_name && formik.errors.last_name}
                />
              </div>
            </div>
          </Box>

          {/* Contact Information */}
          <Box>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="w-full">
                <InputWithLabel
                  name="email"
                  labelContent="Email"
                  placeholder="example@email.com"
                  value={formik.values.email}
                  handleChangeFormik={formik.handleChange}
                  disabled={false}
                  error={formik.touched.email && Boolean(formik.errors.email)}
                  formHelpText={formik.touched.email && formik.errors.email}
                />
              </div>
              <div className="w-full">
                <Box>
                  <Typography mb={1} variant="labelInputStyle">
                    Phone Number
                  </Typography>
                  <PhoneNumberField
                    name="phone_number"
                    values={formik.values.phone_number}
                    setFieldValue={formik.setFieldValue}
                    errors={formik.errors.phone_number}
                    touched={formik.touched.phone_number}
                    handleBlur={formik.handleBlur}
                  />
                </Box>
              </div>
              <div className="w-full col-span-1 md:col-span-2">
                <InputWithLabel
                  name="other_contact"
                  labelContent="Other Contact"
                  placeholder="Alternative contact methods (e.g. WhatsApp, WeChat)"
                  value={formik.values.other_contact}
                  handleChangeFormik={formik.handleChange}
                  disabled={false}
                  error={formik.touched.other_contact && Boolean(formik.errors.other_contact)}
                  formHelpText={formik.touched.other_contact && formik.errors.other_contact}
                />
              </div>
            </div>
          </Box>

          {/* Location & Date */}
          <Box>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="w-full">
                <Box>
                  <Typography mb={1} variant="labelInputStyle">
                    Location
                  </Typography>
                  <Select
                    fullWidth
                    name="location_id"
                    value={formik.values.location_id}
                    onChange={formik.handleChange}
                    error={formik.touched.location_id && Boolean(formik.errors.location_id)}
                    displayEmpty
                    sx={{
                      bgcolor: 'white',
                      '& .MuiOutlinedInput-root': { borderRadius: 2 },
                    }}
                  >
                    <MenuItem value="">
                      <em>Select location</em>
                    </MenuItem>
                    {locations.map(loc => (
                      <MenuItem key={loc.id} value={loc.id}>
                        {loc.name}
                      </MenuItem>
                    ))}
                  </Select>
                  {formik.touched.location_id && formik.errors.location_id && (
                    <Typography color="error" variant="caption" sx={{ mt: 0.5 }}>
                      {formik.errors.location_id}
                    </Typography>
                  )}
                </Box>
              </div>
              <div className="w-full">
                <div className="grid grid-cols-3 gap-4">
                  <div className="w-full">
                    <Box>
                      <Typography mb={1} variant="labelInputStyle">
                        Year
                      </Typography>
                      <Select
                        fullWidth
                        name="start_year"
                        value={formik.values.start_year}
                        onChange={formik.handleChange}
                        error={formik.touched.start_year && Boolean(formik.errors.start_year)}
                        displayEmpty
                        sx={{
                          bgcolor: 'white',
                          '& .MuiOutlinedInput-root': { borderRadius: 2 },
                        }}
                      >
                        <MenuItem value="">
                          <em>Year</em>
                        </MenuItem>
                        {years.map(year => (
                          <MenuItem key={year} value={year}>
                            {year}
                          </MenuItem>
                        ))}
                      </Select>
                      {formik.touched.start_year && formik.errors.start_year && (
                        <Typography color="error" variant="caption" sx={{ mt: 0.5 }}>
                          {formik.errors.start_year}
                        </Typography>
                      )}
                    </Box>
                  </div>
                  <div className="w-full">
                    <Box>
                      <Typography mb={1} variant="labelInputStyle">
                        Month
                      </Typography>
                      <Select
                        fullWidth
                        name="start_month"
                        value={formik.values.start_month}
                        onChange={formik.handleChange}
                        error={formik.touched.start_month && Boolean(formik.errors.start_month)}
                        displayEmpty
                        disabled={!formik.values.start_year}
                        sx={{
                          bgcolor: 'white',
                          '& .MuiOutlinedInput-root': { borderRadius: 2 },
                        }}
                      >
                        <MenuItem value="">
                          <em>Month</em>
                        </MenuItem>
                        {months.map(month => (
                          <MenuItem key={month} value={month}>
                            {month}
                          </MenuItem>
                        ))}
                      </Select>
                      {formik.touched.start_month && formik.errors.start_month && (
                        <Typography color="error" variant="caption" sx={{ mt: 0.5 }}>
                          {formik.errors.start_month}
                        </Typography>
                      )}
                    </Box>
                  </div>
                  <div className="w-full">
                    <Box>
                      <Typography mb={1} variant="labelInputStyle">
                        Day
                      </Typography>
                      <Select
                        fullWidth
                        name="start_day"
                        value={formik.values.start_day}
                        onChange={formik.handleChange}
                        error={formik.touched.start_day && Boolean(formik.errors.start_day)}
                        displayEmpty
                        disabled={!(formik.values.start_year && formik.values.start_month)}
                        sx={{
                          bgcolor: 'white',
                          '& .MuiOutlinedInput-root': { borderRadius: 2 },
                        }}
                      >
                        <MenuItem value="">
                          <em>Day</em>
                        </MenuItem>
                        {days.map(day => (
                          <MenuItem key={day} value={day}>
                            {day}
                          </MenuItem>
                        ))}
                      </Select>
                      {formik.touched.start_day && formik.errors.start_day && (
                        <Typography color="error" variant="caption" sx={{ mt: 0.5 }}>
                          {formik.errors.start_day}
                        </Typography>
                      )}
                    </Box>
                  </div>
                </div>
              </div>
            </div>
          </Box>

          {/* Additional Information */}
          <Box>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="w-full">
                <InputWithLabel
                  name="service_source"
                  labelContent="Service Source"
                  placeholder="How did the customer find us?"
                  value={formik.values.service_source}
                  handleChangeFormik={formik.handleChange}
                  disabled={false}
                  error={formik.touched.service_source && Boolean(formik.errors.service_source)}
                  formHelpText={formik.touched.service_source && formik.errors.service_source}
                />
              </div>
              <div className="w-full">
                <InputWithLabel
                  name="classification"
                  labelContent="Classification"
                  placeholder="Customer classification/category"
                  value={formik.values.classification}
                  handleChangeFormik={formik.handleChange}
                  disabled={false}
                  error={formik.touched.classification && Boolean(formik.errors.classification)}
                  formHelpText={formik.touched.classification && formik.errors.classification}
                />
              </div>
              <div className="w-full col-span-1 md:col-span-2">
                <InputWithLabel
                  name="preferred_services"
                  labelContent="Preferred Services"
                  placeholder="List customer's preferred services"
                  value={formik.values.preferred_services}
                  handleChangeFormik={formik.handleChange}
                  disabled={false}
                  error={
                    formik.touched.preferred_services && Boolean(formik.errors.preferred_services)
                  }
                  formHelpText={
                    formik.touched.preferred_services && formik.errors.preferred_services
                  }
                />
              </div>
              <div className="w-full col-span-1 md:col-span-2">
                <Box>
                  <Typography mb={1} variant="labelInputStyle">
                    Medical Notes
                  </Typography>
                  <TextField
                    fullWidth
                    name="medical_notes"
                    placeholder="Enter medical notes, one per line"
                    value={formik.values.medical_notes.join('\n')}
                    onChange={e =>
                      formik.setFieldValue('medical_notes', e.target.value.split('\n'))
                    }
                    error={formik.touched.medical_notes && Boolean(formik.errors.medical_notes)}
                    multiline
                    rows={4}
                    sx={{
                      bgcolor: 'white',
                      '& .MuiOutlinedInput-root': { borderRadius: 2 },
                    }}
                  />
                  {formik.touched.medical_notes && formik.errors.medical_notes && (
                    <Typography color="error" variant="caption" sx={{ mt: 0.5 }}>
                      {formik.errors.medical_notes}
                    </Typography>
                  )}
                </Box>
              </div>
            </div>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions
        sx={{
          p: 3,
          bgcolor: '#FFF6ED',
          borderTop: '1px solid #F36F40',
        }}
      >
        <Button
          onClick={onClose}
          sx={{
            color: '#F36F40',
            px: 3,
            '&:hover': {
              bgcolor: 'rgba(243, 111, 64, 0.08)',
            },
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={formik.handleSubmit}
          variant="contained"
          sx={{
            bgcolor: '#F36F40',
            px: 3,
            '&:hover': {
              bgcolor: '#d55d2f',
            },
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ModalCreateCustomer;
