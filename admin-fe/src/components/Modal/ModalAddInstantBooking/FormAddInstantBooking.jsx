import React, { useState, useCallback, useRef } from 'react';
import { Formik, Form, Field } from 'formik';
import {
  Box,
  FormControl,
  FormHelperText,
  IconButton,
  Typography,
  FormLabel,
  TextField,
  Switch,
  Divider,
} from '@mui/material';
import ServiceDropdown from './ServiceDropdown';
import formatCurrency from '../../../utils/formatCurrency';
import PaymentOptions from './PaymentOptions';
import PaymentMethods from './PaymentMethods';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { ContactIcon } from '../../../components/Icons';
import {
  ButtonContainer,
  fieldStyle,
  formLabelStyle,
  primaryTypographyStyle,
  secondTypographyStyle,
  thirdTypographyStyle,
} from './style';
import LoadingButton from '../../../components/@extended/LoadingButton';
import { ArrowLeft } from 'feather-icons-react';
import TimeSlots from './TimeSlots';
import { useSelector } from 'react-redux';
import moment from 'moment';
import { formatTimeSlot, calculateEndTime, getToday } from '../../../utils/timeUtils';
import { bookingValidationSchema } from '../../../validation/bookingValidation';
import { formatServiceName } from '../../../utils/formatUtils';
import { BookingServices } from '../../../services/Booking.services';
import { useDispatch } from 'react-redux';
import {
  closeModalBooking,
  setBookingState,
} from '../../../store/reducers/therapistBooking.reducer';
import { RosterServices } from '../../../services';
import { commonSettings } from '../../../utils/settings';
import PhoneNumberField from '../../Input/PhoneNumberField';
import { find } from 'lodash';
import { getBookingIdSuccess } from '../../../store/reducers/booking.reducer';
import { useNotification } from '../../../context/NotificationContext';
import ImageUploadField from '../../ImageUploadField/ImageUploadField';

const initialValues = {
  services: [],
  first_name: '',
  last_name: '',
  phone: '',
  email: '',
  timeSlot: '',
  notes: 'New customer.',
  paymentMethod: [],
  paymentAmounts: {
    cash: '',
    card: '',
    'bank-transfer': '',
    'pay-id': '',
    stripe: '',
    'after-pay': '',
  },
  isAmountValid: false,
};

const FormAddInstantBooking = ({ title }) => {
  const dispatch = useDispatch();
  const therapist = useSelector(state => state.TherapistReducer.therapist);
  const { notification } = useNotification();
  const [selectedFiles, setSelectedFiles] = useState([]);
  const { locations, services, name, id } = therapist;
  const today = getToday();
  const calculateTotal = services => {
    return services.reduce((sum, service) => {
      const price = Number.parseFloat(service.price.replace(/[^\d.-]/g, ''));
      return sum + (isNaN(price) ? 0 : price);
    }, 0);
  };
  const location_id = commonSettings.getStorageJson('location_id');
  const handleServiceSelect = useCallback((services, setFieldValue) => {
    setFieldValue('services', services);
  }, []);

  // Save form data when closing modal
  const handleCloseModal = () => {
    dispatch(closeModalBooking('booking-status'));
  };

  const onSubmit = async (
    values,
    { resetForm, setSubmitting, setErrors, validateForm }
  ) => {
    const errors = await validateForm();
    if (Object.keys(errors).length > 0) {
      setErrors(errors);
      setSubmitting(false);
      return; // Có lỗi, không gửi API
    }

    // Calculate total amount from services
    const totalAmount = values.services.reduce((sum, service) => {
      const price = Number.parseFloat(service.price.replace(/[^\d.-]/g, ''));
      return sum + (isNaN(price) ? 0 : price);
    }, 0);

    // Get selected payment methods with amounts
    const selectedPayments = Object.entries(values.paymentAmounts)
      .filter(([method, amount]) => {
        const isSelected = values.paymentMethod.includes(method);
        const hasAmount = amount && Number.parseFloat(amount) > 0;
        return isSelected && hasAmount;
      })
      .map(([method, amount]) => ({
        method,
        amount: Number.parseFloat(amount),
      }));

    // Calculate total payment amount
    const totalPaymentAmount = selectedPayments.reduce((sum, payment) => sum + payment.amount, 0);

    // Check if total payment amount equals total amount
    if (totalPaymentAmount !== totalAmount) {
      console.error('Total payment amount does not match total amount');
      return;
    }
    const formattedTimeSlot = formatTimeSlot(values.timeSlot, today);

    const therapists = values.services.reduce((acc, service, index) => {
      const duration = Number.parseInt(service.duration, 10);

      // Đối với service đầu tiên, sử dụng formattedTimeSlot làm from_time
      const from_time = index === 0 ? formattedTimeSlot : acc[index - 1].to_time;

      // Tính to_time dựa trên to_time của service trước + duration của service hiện tại
      const to_time =
        index === 0
          ? calculateEndTime(from_time, duration) // Service đầu: from_time + duration
          : calculateEndTime(acc[index - 1].to_time, duration); // Các service khác: to_time trước + duration

      acc.push({
        therapist_id: id,
        service_id: service.id,
        price: Number.parseFloat(service.price),
        from_time,
        to_time,
        status_request:
          values.paymentMethod[0] === 'after-pay' || values.paymentMethod[0] === 'stripe'
            ? 'WaitingPayment'
            : 'Approved',
      });

      return acc;
    }, []);

    const tenant = commonSettings.getStorageJson('tenant');

    const domainAd = window.location.hostname.split('.').slice(-2).join('.');
    const employee = commonSettings.getStorageJson('user_id');
    const formattedValues = {
      first_name: values.first_name,
      last_name: values.last_name,
      email: values.email,
      phone: values.phone,
      deposit_amount: 0,
      appointment_time: formattedTimeSlot,
      therapists,
      success_url: `https://${tenant.domain}.${domainAd}/payment-booking-success`,
      cancel_url: `https://${tenant.domain}.${domainAd}/payment-booking-unsuccess`,
      location_id: location_id.value,
      amount: totalAmount,
      booking_note: values.notes,
      payment_method: values.paymentMethod[0],
      tenant_id: tenant.id,
      created_by_employee_id: employee ? employee.value : 1,
      payment_detail: selectedPayments,
    };

    if (values.paymentMethod[0] === 'after-pay') {
      // strip_aferpay_fee
      const res = await BookingServices.createBookingWithAfterPay(formattedValues);

      if (res.status === 201) {
        notification({
          message: 'Booking created successfully',
          severity: 'success',
        });
        dispatch(setBookingState('booking-status'));
        dispatch(getBookingIdSuccess(res.data.booking.id));
        resetForm();
        return;
      }
      return;
    }

    if (values.paymentMethod[0] === 'stripe') {
      const res = await BookingServices.createBooking(formattedValues);
      if (res.status === 201) {
        notification({
          message: 'Booking created successfully',
          severity: 'success',
        });
        dispatch(setBookingState('booking-status'));
        dispatch(getBookingIdSuccess(res.data.booking.id));
        resetForm();
        return;
      }
      return;
    }

    const res = await BookingServices.createInstantBooking({
      ...formattedValues,
      payment_method: values.paymentMethod[0],
      payment_status: 'Paid',
    });

    if (res.data.status_code === 200) {
      notification({
        message: 'Booking created successfully',
        severity: 'success',
      });
      // Chỉ upload những file mới (có file object)
      const newFiles = selectedFiles.filter(item => item.file);
      if (newFiles.length > 0) {
        const response = await RosterServices.confirmBookingImage(
          res.data.data.booking.id,
          newFiles
        );
      }
      dispatch(setBookingState('booking-status'));
      dispatch(getBookingIdSuccess(res.data.data.booking.id));
      resetForm();
    }
  };

  const handleGetLocationTherapistWorkToday = () => {
    const location = find(locations, { id: location_id.value });

    return (
      <Box>
        <Typography sx={secondTypographyStyle}>{location?.name || 'No location'}</Typography>
        <Typography sx={thirdTypographyStyle}>
          {location?.address?.street},{location?.address?.state}, {location?.address?.city},{' '}
          {location?.address?.country}
        </Typography>
      </Box>
    );
  };

  return (
    <Formik
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={bookingValidationSchema}
    >
      {({ values, errors, touched, setFieldValue, isValid, dirty, handleBlur, isSubmitting }) => {
        const totalAmount = calculateTotal(values.services);
        // Calculate total payment amount
        const selectedPayments = Object.entries(values.paymentAmounts)
          .filter(([method, amount]) => {
            const isSelected = values.paymentMethod?.includes(method);
            const hasAmount = amount && Number.parseInt(amount) > 0;
            return isSelected && hasAmount;
          })
          .map(([method, amount]) => ({
            method,
            amount: Number.parseInt(amount),
          }));

        const totalPaymentAmount = selectedPayments.reduce(
          (sum, payment) => sum + payment.amount,
          0
        );
        const isAmountValid = totalPaymentAmount === totalAmount;

        // Kiểm tra xem có file được chọn không
        const hasSelectedFile = selectedFiles.length > 0;

        const isFileRequired =
          values.paymentMethod?.[0] &&
          ['card', 'cash', 'bank-transfer', 'pay-id'].includes(values.paymentMethod[0]);

        // Logic disable button giống AddNewBookingLaterContent.jsx
        const isOfflinePayment = ['cash', 'card', 'bank-transfer', 'pay-id'].includes(
          values.paymentMethod?.[0]
        );
        const isOnlinePayment = ['stripe', 'after-pay'].includes(values.paymentMethod?.[0]);
        const isPaymentMethodSelected = isOfflinePayment || isOnlinePayment;
        const isReceiptRequired = isOfflinePayment && selectedFiles.length === 0;
        const isDisabled =
          !isValid || !isAmountValid || !isPaymentMethodSelected || isReceiptRequired;

        return (
          <Box sx={{ bgcolor: 'white', width: '100%' }}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                padding: '0 16px',
              }}
            >
              <Box
                onClick={() => handleCloseModal()}
                sx={{
                  height: '44px',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <ArrowLeft />
              </Box>

              <Typography sx={primaryTypographyStyle}>{title}</Typography>
            </Box>
            <>
              <Form>
                <Box
                  sx={{
                    padding: '24px 0 10px 0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      alignItems: 'flex-start',
                      padding: '0 24px',
                    }}
                  >
                    {handleGetLocationTherapistWorkToday()}

                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        alignItems: 'flex-start',
                      }}
                    >
                      <Typography sx={secondTypographyStyle}>
                        {moment(today).format('dddd, DD MMMM YYYY')}
                      </Typography>
                      <FormControl fullWidth error={touched?.timeSlot && Boolean(errors?.timeSlot)}>
                        <TimeSlots
                          selectedTime={values.timeSlot}
                          onTimeSelect={value => {
                            setFieldValue('timeSlot', value);
                          }}
                        />
                        {touched?.timeSlot && errors?.timeSlot && (
                          <FormHelperText sx={{ margin: 0 }}>{errors.timeSlot}</FormHelperText>
                        )}
                      </FormControl>
                    </Box>
                  </Box>

                  <Box>
                    <FormControl fullWidth error={touched.services && Boolean(errors.services)}>
                      <ServiceDropdown
                        onServiceSelect={services => handleServiceSelect(services, setFieldValue)}
                        selectedServices={values.services}
                        services={services}
                      />
                      {touched.services && errors.services && (
                        <FormHelperText sx={{ marginLeft: '24px' }} error>
                          {errors.services}
                        </FormHelperText>
                      )}
                    </FormControl>

                    {values.services.length > 0 && (
                      <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {values.services.map(item => (
                          <Box
                            key={item.id}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              alignContent: 'center',
                              gap: '8px',
                              flexWrap: 'wrap',
                              padding: '0 24px',
                            }}
                          >
                            <IconButton
                              size="small"
                              onClick={() => {
                                const updatedServices = values.services.filter(
                                  s => s.id !== item.id
                                );
                                setFieldValue('services', updatedServices);
                              }}
                              sx={{
                                color: 'text.secondary',
                                '&:hover': {
                                  color: 'error.main',
                                },
                              }}
                            >
                              <RemoveCircleOutlineIcon />
                            </IconButton>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <Box>
                                <Typography sx={secondTypographyStyle}>
                                  {formatServiceName(item.name)}
                                </Typography>
                                <Typography sx={thirdTypographyStyle}>{name}</Typography>
                              </Box>
                            </Box>
                            <Typography sx={{ ...secondTypographyStyle, marginLeft: 'auto' }}>
                              ${formatCurrency(Number(item.price))}
                            </Typography>
                          </Box>
                        ))}

                        {/* Total Amount Display */}
                      </Box>
                    )}
                  </Box>

                  {totalAmount > 0 && (
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '0 24px',
                      }}
                    >
                      <Typography sx={secondTypographyStyle}>Total</Typography>
                      <Typography sx={secondTypographyStyle}>
                        {formatCurrency(totalAmount)}
                      </Typography>
                    </Box>
                  )}

                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      padding: '0 24px',
                      width: '100%',
                    }}
                  >
                    <FormControl fullWidth error={touched.first_name && Boolean(errors.first_name)}>
                      <FormLabel sx={secondTypographyStyle}>First name*</FormLabel>
                      <Box sx={{ position: 'relative' }}>
                        <Field
                          as={TextField}
                          fullWidth
                          name="first_name"
                          placeholder="Enter First Name"
                          error={touched.first_name && Boolean(errors.first_name)}
                          sx={{
                            height: '48px !important',
                            ...fieldStyle,
                          }}
                        />
                      </Box>
                      {touched.first_name && errors.first_name && (
                        <FormHelperText sx={{ margin: 0 }} error>
                          {errors.first_name}
                        </FormHelperText>
                      )}
                    </FormControl>
                    <FormControl fullWidth error={touched.last_name && Boolean(errors.last_name)}>
                      <FormLabel sx={secondTypographyStyle}>Last name*</FormLabel>
                      <Box sx={{ position: 'relative' }}>
                        <Field
                          as={TextField}
                          fullWidth
                          name="last_name"
                          placeholder="Enter Last Name"
                          error={touched.last_name && Boolean(errors.last_name)}
                          sx={{
                            height: '48px !important',
                            ...fieldStyle,
                          }}
                        />
                        <IconButton
                          // onClick={toggleContactsModal}
                          sx={{
                            position: 'absolute',
                            right: 0,
                            top: '45%',
                            transform: 'translateY(-50%)',
                          }}
                        >
                          <ContactIcon />
                        </IconButton>
                      </Box>
                      {touched.last_name && errors.last_name && (
                        <FormHelperText sx={{ margin: 0 }} error>
                          {errors.last_name}
                        </FormHelperText>
                      )}
                    </FormControl>
                    <PhoneNumberField
                      name={'phone'}
                      values={values.phone}
                      setFieldValue={setFieldValue}
                      errors={errors.phone}
                      touched={touched.phone}
                      handleBlur={handleBlur}
                    />
                    <FormControl fullWidth>
                      <FormLabel sx={secondTypographyStyle}>Email Address</FormLabel>
                      <Field
                        as={TextField}
                        fullWidth
                        type="email"
                        name="email"
                        placeholder="Enter Email"
                        sx={{ height: '48px !important', ...fieldStyle }}
                      />
                    </FormControl>

                    <FormControl
                      sx={{
                        flexDirection: 'row !important',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Typography sx={secondTypographyStyle}>Save contact</Typography>
                      <Switch
                        checked={true}
                        color="warning"
                        onChange={e => {
                          setFieldValue('saveContact', e.target.checked);
                        }}
                      />
                    </FormControl>

                    <FormControl fullWidth error={touched.notes && Boolean(errors.notes)}>
                      <FormLabel sx={secondTypographyStyle}>Notes</FormLabel>
                      <Field
                        as={TextField}
                        fullWidth
                        multiline
                        rows={3}
                        name="notes"
                        error={touched.notes && Boolean(errors.notes)}
                        sx={fieldStyle}
                      />
                      {touched.notes && errors.notes && (
                        <FormHelperText>{errors.notes}</FormHelperText>
                      )}
                    </FormControl>
                  </Box>

                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '24px',
                      alignItems: 'center',
                    }}
                  >
                    <Box
                      sx={{
                        width: '100%',
                        paddingTop: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '16px',
                      }}
                    >
                      <FormLabel sx={formLabelStyle}>Payment options*</FormLabel>
                      <PaymentOptions
                        values={values}
                        totalAmount={totalAmount}
                        touched={touched}
                        errors={errors}
                        setFieldValue={setFieldValue}
                      />
                    </Box>
                    <Divider sx={{ width: '80%' }} />

                    {values.services.length ? (
                      <Box sx={{ width: '100%' }}>
                        <FormLabel
                          sx={{
                            ...secondTypographyStyle,
                            padding: '0 24px',
                          }}
                        >
                          Payment method*
                        </FormLabel>
                        <PaymentMethods
                          totalAmount={totalAmount}
                          values={values}
                          touched={touched}
                          errors={errors}
                          setFieldValue={setFieldValue}
                        />
                      </Box>
                    ) : (
                      <></>
                    )}
                  </Box>

                  {values.services.length > 0 && (
                    <Box
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      sx={{ mb: 2, mt: 2, p: '0 24px' }}
                    >
                      <Box display="flex" alignItems="center" gap="12px">
                        <ImageUploadField
                          label="Payment receipt"
                          files={selectedFiles}
                          onChange={setSelectedFiles}
                          cameraTitle="Chụp ảnh biên lai thanh toán"
                        />
                      </Box>
                    </Box>
                  )}

                  <ButtonContainer>
                    <LoadingButton
                      type="submit"
                      variant="action"
                      label={isReceiptRequired ? 'Please upload payment receipt' : 'Create Booking'}
                      loading={isSubmitting}
                      disabled={isDisabled || isSubmitting}
                      sx={{
                        width: '100%',
                      }}
                    />
                  </ButtonContainer>
                </Box>
              </Form>

              {/* <ContactsModal
                isOpen={isContactsModalOpen}
                onClose={toggleContactsModal}
                onContactSelect={(contact) => handleContactSelect(contact, setFieldValue)}
              /> */}
            </>
          </Box>
        );
      }}
    </Formik>
  );
};

export default FormAddInstantBooking;
