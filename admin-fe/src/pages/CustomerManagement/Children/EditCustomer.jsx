import React, { useEffect, useMemo, useState } from 'react';
import { useFormik } from 'formik';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  MenuItem,
  Select,
  TextField,
  Typography,
  Paper,
  IconButton,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { Edit3 } from 'feather-icons-react';
import BadgeStatusRequest from '../../../components/Badge/BadgeStatusRequest';
import { customerService } from '../../../services/Customer.services';
import InputWithLabel from '../../../components/Input/InputWithLabel';
import PhoneNumberField from '../../../components/Input/PhoneNumberField';
import { createCustomerSchema } from '../../../validation/Customer/create-customer';
import { useLocation } from '../../../context/LocationContext';
import { useNotification } from '../../../context/NotificationContext';
import { mockBookings } from '../../../constants/initialValue';
import Container from '../../../components/Container/Container';
import formatCurrency from '../../../utils/formatCurrency';
import moment from 'moment';
import { Trash2 } from 'feather-icons-react';
import { ConsoleSqlOutlined } from '@ant-design/icons';
import BookingAdd from '../../../components/BookingAdd/BookingAdd';
import { useSelector, useDispatch } from 'react-redux';
import { getBookingIdSuccess } from '../../../store/reducers/booking.reducer';

export default function EditCustomer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { locations } = useLocation();
  const { notification } = useNotification();
  const dispatch = useDispatch();
  const [bookings, setBookings] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [showBookingAdd, setShowBookingAdd] = useState(false);

  useEffect(() => {
  }, [locations]);

  const handleBookingRowClick = bookingId => {
    setSelectedBookingId(bookingId);
    dispatch(getBookingIdSuccess(bookingId));
    setShowBookingAdd(true);
  };

  const handleCloseBookingAdd = () => {
    setShowBookingAdd(false);
    setSelectedBookingId(null);
    dispatch(getBookingIdSuccess(''));
  };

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

        await customerService.updateCustomer(id, payload);
        notification({ message: 'Customer updated successfully', severity: 'success' });
        navigate('/tools/customer-management');
      } catch (err) {
        console.error('Update customer failed:', err);
        notification({
          message: err.response?.data?.message || 'Failed to update customer',
          severity: 'error',
        });
      }
    },
  });

  const bookingColumns = [
    {
      field: 'booking_code',
      headerName: 'Booking Code',
      flex: 1,
      minWidth: 150,
      renderCell: params => (
        <Box display={'flex'} alignItems={'center'} justifyContent={'center'}>
          <Box fontSize={'14px'} color="black">
            {params.value}
          </Box>
        </Box>
      ),
    },
    {
      field: 'status_request',
      headerName: 'Status Request',
      flex: 1,
      minWidth: 150,
      renderCell: params => <BadgeStatusRequest status={params.value} />,
    },
    {
      field: 'booking_note',
      headerName: 'Note',
      flex: 1,
      minWidth: 150,
      renderCell: params => params.value || 'N/A',
    },
    {
      field: 'total_bill',
      headerName: 'Total Bill',
      flex: 1,
      minWidth: 120,
      renderCell: params => formatCurrency(params.value),
    },
    {
      field: 'payment_status',
      headerName: 'Payment Status',
      flex: 1,
      minWidth: 120,
    },
    {
      field: 'payment_method',
      headerName: 'Payment Method',
      flex: 1,
      minWidth: 120,
    },
    {
      field: 'appointment_time',
      headerName: 'Appointment Time',
      flex: 1,
      minWidth: 180,
      renderCell: params => moment(params.value).format('DD/MM/YYYY HH:mm'),
    },
    {
      field: 'action',
      headerName: 'Action',
      flex: 0.5,
      minWidth: 100,
      renderCell: params => (
        <div>
          <IconButton
            size="small"
            color="primary"
            onClick={e => e.stopPropagation()}
            sx={{
              '&:hover': {
                bgcolor: 'rgba(243, 111, 64, 0.08)',
              },
            }}
          >
            <Edit3 size={18} color="#F36F40" />
          </IconButton>
          <IconButton
            size="small"
            color="primary"
            onClick={e => e.stopPropagation()}
            sx={{
              '&:hover': {
                bgcolor: 'rgba(243, 111, 64, 0.08)',
              },
            }}
          >
            <Trash2 size={18} color="#F36F40" />
          </IconButton>
        </div>
      ),
    },
  ];

  useEffect(() => {
    const fetchCustomer = async () => {
      try {
        const response = await customerService.getCustomerById(id);
        const customerData = response.customer;

        if (customerData) {
          setCustomer(customerData);

          let startYear = '';
          let startMonth = '';
          let startDay = '';

          if (customerData.start_date) {
            const date = new Date(customerData.start_date);
            startYear = date.getFullYear();
            startMonth = date.getMonth() + 1;
            startDay = date.getDate();
          }

          formik.setValues({
            first_name: customerData.first_name || '',
            last_name: customerData.last_name || '',
            email: customerData.email || '',
            phone_number: customerData.phone_number || '',
            other_contact: customerData.other_contact || '',
            location_id: customerData.location_id || '',
            service_source: customerData.service_source || '',
            classification: customerData.classification || '',
            preferred_services: customerData.preferred_services || '',
            medical_notes:
              typeof customerData.medical_notes === 'string'
                ? customerData.medical_notes.split('\n')
                : [],
            start_year: startYear,
            start_month: startMonth,
            start_day: startDay,
          });

          // Chỉ dùng mockBookings khi không có booking thật
          if (response.bookings && response.bookings.length > 0) {
            setBookings(response.bookings);
          } else {
            // Sử dụng dữ liệu mẫu khi không có booking
            setBookings(mockBookings);
          }
        }
      } catch (err) {
        console.error('Fetch customer failed:', err);
        notification({
          message: 'Failed to fetch customer details',
          severity: 'error',
        });
      }
    };

    if (id) {
      fetchCustomer();
    }
  }, [id]);

  // Date handling logic
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: currentYear - 1990 + 1 }, (_, i) => currentYear - i),
    [currentYear]
  );

  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);

  const getDaysInMonth = (year, month) => {
    return new Date(year, month, 0).getDate();
  };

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
    <>
      <Container maxWidth="800px !important">
        <Paper sx={{ p: 3, bgcolor: '#FFF6ED', mt: 3 }}>
          <Typography variant="h5" sx={{ mb: 3, color: '#F36F40' }}>
            Edit Customer
          </Typography>

          <Box
            component="form"
            onSubmit={formik.handleSubmit}
            sx={{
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
              <div className="flex flex-col gap-4">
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
              <div className="flex flex-col gap-4">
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
                  <InputWithLabel
                    name="phone_number"
                    labelContent="Phone Number"
                    placeholder="Enter phone number"
                    value={formik.values.phone_number}
                    handleChangeFormik={formik.handleChange}
                    disabled={false}
                    error={formik.touched.phone_number && Boolean(formik.errors.phone_number)}
                    formHelpText={formik.touched.phone_number && formik.errors.phone_number}
                  />
                </div>
                <div className="w-full">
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
              <div className="flex flex-col gap-4">
                <div className="w-full">
                  <Box>
                    <Typography mb={1} variant="labelInputStyle">
                      Location
                    </Typography>
                    <Select
                      fullWidth
                      name="location_id"
                      value={formik.values.location_id || ''}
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
              <div className="flex flex-col gap-4">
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
                    name="total_spent"
                    labelContent="Total Spent"
                    value={`$${customer?.total_spent || 0}`}
                    disabled={true}
                    sx={{
                      '& .MuiInputBase-input.Mui-disabled': {
                        WebkitTextFillColor: '#000',
                        color: '#000',
                      },
                    }}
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
                <div className="w-full">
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
                <div className="w-full">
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

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 2 }}>
              <Button
                onClick={() => navigate('/tools/customer-management')}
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
                type="submit"
                variant="contained"
                sx={{
                  bgcolor: '#F36F40',
                  px: 3,
                  '&:hover': {
                    bgcolor: '#d55d2f',
                  },
                }}
              >
                Save Changes
              </Button>
            </Box>
          </Box>
        </Paper>

        {/* Bookings DataGrid */}
      </Container>
      <Paper sx={{ p: 3, bgcolor: 'white', mx: 'auto', maxWidth: '1200px !important' }}>
        <Typography variant="h5" sx={{ mb: 3, color: '#F36F40' }}>
          Booking History
        </Typography>
        <Box sx={{ width: '100%' }}>
          {bookings.length > 0 ? (
            <DataGrid
              rows={bookings}
              columns={bookingColumns}
              pageSize={5}
              rowsPerPageOptions={[5]}
              disableSelectionOnClick
              onRowClick={params => handleBookingRowClick(params.row.id)}
              sx={{
                border: 0,
                '& .MuiDataGrid-cell': {
                  borderColor: '#E5E7EB',
                },
                '& .MuiDataGrid-columnHeader': {
                  backgroundColor: '#FFF6ED',
                  borderBottom: '1px solid #E5E7EB',
                },
                '& .MuiDataGrid-columnHeaders': {
                  backgroundColor: '#FFF6ED',
                  borderBottom: '1px solid #E5E7EB',
                },
                '& .MuiDataGrid-row': {
                  cursor: 'pointer',
                  '&:nth-of-type(odd)': {
                    backgroundColor: '#FFFFFF',
                  },
                  '&:nth-of-type(even)': {
                    backgroundColor: '#F9FAFB',
                  },
                  '&:hover': {
                    backgroundColor: '#FFF6ED',
                  },
                },
              }}
            />
          ) : (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '100%',
                bgcolor: 'white',
                borderRadius: 1,
                border: '1px solid #E5E7EB',
              }}
            >
              <Typography variant="body1" color="text.secondary">
                No bookings available
              </Typography>
            </Box>
          )}
        </Box>
      </Paper>

      {/* BookingAdd Modal */}
      {showBookingAdd && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 1300,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
          }}
        >
          <Box
            sx={{
              backgroundColor: 'white',
              borderRadius: 2,
              width: 'auto',
              height: '80vh',
              overflow: 'auto',
              position: 'relative',
              '&::-webkit-scrollbar': {
                display: 'none',
              },
              '&::-moz-scrollbar': {
                display: 'none',
              },
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            <IconButton
              onClick={handleCloseBookingAdd}
              sx={{
                position: 'absolute',
                top: 15,
                right: 15,
                width: 40,
                height: 40,
                zIndex: 1,
              }}
            >
              X
            </IconButton>
            <BookingAdd setTabIndex={() => { }} />
          </Box>
        </Box>
      )}
    </>
  );
}
