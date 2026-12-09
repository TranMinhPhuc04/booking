import {
  Avatar,
  Box,
  Divider,
  FormHelperText,
  FormLabel,
  IconButton,
  TextField,
  Typography,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  CircularProgress,
} from '@mui/material';
import {
  ArrowLeft,
  PlusCircle,
  MinusCircle,
  Calendar,
  Clock,
  Paperclip,
  Camera,
  Trash2,
} from 'feather-icons-react';
import React, { useEffect, useRef, useState } from 'react';
import InputWithLabel from '../../Input/InputWithLabel';
import moment from 'moment';
import { useDispatch, useSelector } from 'react-redux';
import {
  closeModalBooking,
  setBookingDetail,
  setTabIndexLayoutBookingLater,
} from '../../../store/reducers/therapistBooking.reducer';
import { get } from 'lodash';
import {
  getBookingIdSuccess,
  removeItemListServiceBooking,
  setListServiceBooking,
  removeSelectedTimeSlot,
} from '../../../store/reducers/booking.reducer';
import { commonSettings } from '../../../utils/settings';
import { BookingServices } from '../../../services/Booking.services';
import { RosterServices } from '../../../services';
import { bookingAddLaterValidationSchema } from '../../../validation/bookingValidation';
import PhoneNumberField from '../../Input/PhoneNumberField';
import formatCurrency from '../../../utils/formatCurrency';
import { openImageModal, openCameraModal } from '../../../store/reducers/media.reducer';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import _ from 'lodash';
import { styled } from '@mui/material/styles';
import cameraCallbackManager from '../../../utils/cameraUtils';
import { useNotification } from '../../../context/NotificationContext';
import ImageUploadField from '../../ImageUploadField/ImageUploadField';

const styleSubHeading = {
  fontSize: '16px',
  fontWeight: 400,
  lineHeight: '24px',
  color: 'black',
};

const validationSchema = Yup.object().shape({
  first_name: Yup.string()
    .required('First name is required')
    .min(2, 'First name must be at least 2 characters'),
  phone: Yup.string()
    .required('Phone number is required')
    .test('phone', 'Invalid phone number', value => {
      if (!value) return false;
      // Add phone validation logic here if needed
      return true;
    }),
  email: Yup.string(),
  booking_note: Yup.string().max(500, 'Booking note must not exceed 500 characters'),
});

const AddNewBookingLaterContent = ({ locationTherapist, title }) => {
  const dispatch = useDispatch();
  const { tenant } = commonSettings.getStorageJson('user_id')
    ? { tenant: commonSettings.getStorageJson('tenant') }
    : { tenant: {} };
  const { location, listServiceBooking, therapistMapObject } = useSelector(
    state => state.BookingReducer
  );
  const subDomain = localStorage.getItem('sub-do');

  const { notification } = useNotification();
  const fileInputRef = useRef(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [selectedPaymentOption, setSelectedPaymentOption] = useState('payfull');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [customDepositAmount, setCustomDepositAmount] = useState(0);
  const [showErrorDeposit, setShowErrorDeposit] = useState('');

  // Hàm helper để tính toán deposit amount dựa trên service có price khác 0 và không phải complementary
  const calculateDepositAmount = () => {
    if (!Array.isArray(listServiceBooking)) return 0;

    const validServices = listServiceBooking.filter(item => {
      // Chỉ tính deposit cho service có price > 0 VÀ không phải complementary
      return item?.price && item.price > 0 && item?.is_complementary !== true;
    });

    return validServices.length * 100;
  };

  // Tính tổng amount từ listServiceBooking
  const totalAmount = Array.isArray(listServiceBooking)
    ? listServiceBooking.reduce((acc, item) => acc + (item?.price || 0), 0)
    : 0;

  useEffect(() => {
    if (listServiceBooking.length > 0) {
      const deposit = calculateDepositAmount();
      setCustomDepositAmount(deposit);
    }
  }, [listServiceBooking]);

  const handleImageUpload = event => {
    const files = Array.from(event.target.files);
    if (!files.length) return;
    const imageObjs = files.map(file => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setSelectedFiles(prev => [...prev, ...imageObjs]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteImage = idx => {
    setSelectedFiles(prev => {
      const newFiles = [...prev];
      URL.revokeObjectURL(newFiles[idx].url);
      newFiles.splice(idx, 1);
      return newFiles;
    });
  };

  const calculateAmount = (baseAmount, fee) => {
    return baseAmount + (baseAmount * fee) / 100;
  };

  const getBaseAmount = (paymentOption, customAmount, total) => {
    switch (paymentOption) {
      case 'other-payment':
        return customAmount;
      case 'deposit':
        return customAmount;
      default:
        return total;
    }
  };

  const {
    values,
    handleChange,
    handleSubmit,
    errors,
    touched,
    setFieldValue,
    handleBlur,
    isSubmitting,
  } = useFormik({
    initialValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      booking_note: '',
    },
    validationSchema,
    onSubmit: async values => {
      try {
        // Validate services
        if (listServiceBooking.length === 0) {
          return;
        }

        const therapists = listServiceBooking.map(item => ({
          therapist_id: item.therapist_id,
          service_id: item.service_id,
          price: item.price,
          from_time: item.from_time,
          to_time: item.to_time,
          status_request:
            selectedPaymentMethod === 'after-pay' || selectedPaymentMethod === 'stripe'
              ? 'WaitingPayment'
              : 'Pending',
        }));

        const formData = new FormData();
        formData.append('_method', 'PUT');
        selectedFiles.forEach(item => {
          if (item.file) formData.append('photo_payment_receipt', item.file);
        });

        const depositAmount =
          selectedPaymentOption === 'deposit' ? customDepositAmount : totalAmount;
        const employee = commonSettings.getStorageJson('user_id');
        const tenantId = commonSettings.getStorageJson('X-Tenant-ID');
        const domainAd = window.location.hostname.split('.').slice(-2).join('.');

        const data = {
          ...values,
          therapists,
          deposit_amount: 0,
          success_url: `https://${subDomain}.${domainAd}/payment-booking-success`,
          cancel_url: `https://${subDomain}.${domainAd}/payment-booking-unsuccess`,
          amount: depositAmount,
          discount: 0,
          deposit_amount: depositAmount,
          appointment_time: moment(new Date()).format('YYYY-MM-DD HH:mm:ss'),
          location_id: location.value,
          tenant_id: tenantId,
          created_by_employee_id: employee ? employee.value : 1,
          custom_deposit:
            selectedPaymentOption === 'other-payment' ? customDepositAmount * 1 : null,
        };

        if (selectedPaymentMethod === 'after-pay') {
          const res = await BookingServices.createBookingWithAfterPay(data);
          if (res.status === 201) {
            notification({
              message: 'Booking created successfully',
              type: 'success',
            });
            const bookingDetailData = await RosterServices.getDetailBooking(res.data.booking.id);
            dispatch(setBookingDetail(bookingDetailData));
            dispatch(setTabIndexLayoutBookingLater('booking-later-success'));
            dispatch(getBookingIdSuccess(res.data.booking.id));
            return;
          }
          return;
        }

        if (selectedPaymentMethod === 'stripe') {
          const res = await BookingServices.createBooking(data);
          if (res.status === 201) {
            notification({
              message: 'Booking created successfully',
              type: 'success',
            });
            const bookingDetailData = await RosterServices.getDetailBooking(res.data.booking.id);
            dispatch(setBookingDetail(bookingDetailData));
            dispatch(setTabIndexLayoutBookingLater('booking-later-success'));
            dispatch(getBookingIdSuccess(res.data.booking.id));
            dispatch(setListServiceBooking([]));
            return;
          }
          return;
        }

        const res = await BookingServices.createInstantBooking({
          ...data,
          payment_method: selectedPaymentMethod,
          payment_status: 'Paid',
        });
        if (res.data.status_code === 200) {
          const newFiles = selectedFiles.filter(item => item.file);
          if (newFiles.length > 0) {
            await RosterServices.confirmBookingImage(res.data.data.booking.id, newFiles);
          }
          const bookingDetailData = await RosterServices.getDetailBooking(res.data.data.booking.id);
          notification({
            message: 'Booking created successfully',
            type: 'success',
          });
          dispatch(setListServiceBooking([]));
          dispatch(setBookingDetail(bookingDetailData));
          dispatch(getBookingIdSuccess(res.data.data.booking.id));
          dispatch(setTabIndexLayoutBookingLater('booking-later-success'));
        }
      } catch (error) {
        console.error('Error creating booking:', error);
      }
    },
  });

  const hasPayment = _.includes(['cash', 'card', 'bank-transfer'], selectedPaymentMethod);
  const isOfflinePayment = _.includes(['cash', 'card', 'bank-transfer'], selectedPaymentMethod);
  const isOnlinePayment = _.includes(['stripe', 'after-pay'], selectedPaymentMethod);
  const isPaymentMethodSelected = isOfflinePayment || isOnlinePayment;
  const isReceiptRequired = isOfflinePayment && selectedFiles.length === 0;
  const isDisabled =
    !isPaymentMethodSelected ||
    isReceiptRequired ||
    (selectedPaymentOption === 'other-payment' && showErrorDeposit);

  const getBaseStripe = getBaseAmount(selectedPaymentOption, customDepositAmount, totalAmount);
  const finalGetBaseStripe = calculateAmount(getBaseStripe, 4);

  const getAfterPay = getBaseAmount(selectedPaymentOption, customDepositAmount, totalAmount);
  const finalGetAfterPay = calculateAmount(getAfterPay, 9);

  // Validate deposit amount khi giá trị thay đổi
  const handleDepositChange = e => {
    const value = e.target.value;
    const numValue = Number.parseFloat(value);
    setCustomDepositAmount(value);

    if (numValue > totalAmount) {
      setShowErrorDeposit('Deposit amount cannot be greater than total amount');
    } else if (numValue < 0) {
      setShowErrorDeposit('Deposit amount cannot be negative');
    } else {
      setShowErrorDeposit('');
    }
  };

  return (
    <form
      style={{ display: 'flex', flexDirection: 'column', padding: '16px' }}
      onSubmit={handleSubmit}
    >
      <IconButton
        sx={{
          height: '44px',
          justifyContent: 'flex-start',
        }}
        onClick={() => dispatch(closeModalBooking('booking-later'))}
      >
        <ArrowLeft style={{ color: 'black' }} />
      </IconButton>

      <Typography
        fontSize={34}
        lineHeight={'51px'}
        id="modal-modal-title"
        variant="h6"
        component="h2"
        fontWeight={600}
      >
        {title}
      </Typography>

      <Box display={'flex'} flexDirection={'column'}>
        {/* Location Information */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
          }}
        >
          <Typography sx={styleSubHeading}>{locationTherapist?.location_name}</Typography>
          <Typography
            sx={{ fontSize: '12px', fontWeight: 400, lineHeight: '18px', color: '#6D6D6D' }}
          >
            {get(locationTherapist, 'address.street')}, {get(locationTherapist, 'address.city')},{' '}
            {get(locationTherapist, 'address.state')},{' '}
            {get(locationTherapist, 'address.postal_code')},{' '}
            {get(locationTherapist, 'address.country')}.
          </Typography>
        </Box>

        {/* Services */}
        <Box onClick={() => dispatch(setTabIndexLayoutBookingLater('select-date-service'))}>
          <InputWithLabel
            disabled={true}
            labelContent={'Services'}
            placeholder={'Select service'}
            iconStartAdornment={<PlusCircle />}
            onClickLayout={() => dispatch(setTabIndexLayoutBookingLater('select-date-service'))}
          />
          {listServiceBooking.length === 0 && (
            <Typography fontSize={12} color={'red'} fontWeight={400}>
              Please select service
            </Typography>
          )}
          {listServiceBooking.length > 0 &&
            listServiceBooking?.map((item, index) => {
              const duration = moment(item.to_time).diff(moment(item.from_time), 'minutes');

              return (
                <Box
                  mb={2}
                  key={index}
                  display={'flex'}
                  justifyContent={'space-between'}
                  alignItems={'center'}
                >
                  <Box display={'flex'} alignItems={'center'} gap={1}>
                    <IconButton
                      onClick={() => {
                        dispatch(removeItemListServiceBooking(item.idServiceBooking));

                        // Also remove from selectedTimeSlots to prevent it from remaining checked
                        if (item.from_time) {
                          const date = moment(item.from_time).format('YYYY-MM-DD');
                          dispatch(
                            removeSelectedTimeSlot({
                              therapistId: item.therapist_id,
                              date: date,
                              serviceId: item.service_id,
                            })
                          );
                        }
                      }}
                    >
                      <MinusCircle />
                    </IconButton>
                    <Box>
                      <Box display={'flex'} alignItems={'center'} gap={1}>
                        <Box display={'flex'} alignItems={'center'} fontSize={12}>
                          <Calendar size={12} style={{ marginRight: '4px' }} />
                          {moment(item?.from_time).format('ddd, DD MMM, hh:mm a')}
                        </Box>
                        <Box display={'flex'} alignItems={'center'} fontSize={12}>
                          <Clock size={11} style={{ marginRight: '4px' }} />
                          {duration} mins
                        </Box>
                      </Box>
                      <Typography fontSize={14} fontWeight={500}>
                        {item.service_name}
                      </Typography>
                      <Typography fontSize={11} fontWeight={400}>
                        With {therapistMapObject[item.therapist_id]?.first_name}{' '}
                        {therapistMapObject[item.therapist_id]?.last_name}
                      </Typography>
                    </Box>
                  </Box>
                  <Box>
                    <Typography fontSize={14} fontWeight={600}>
                      {formatCurrency(Number(item.price))}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          {listServiceBooking.length > 0 && (
            <Box mb={2} display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
              <Typography fontSize={14} fontWeight={600}>
                Total
              </Typography>
              <Typography fontSize={14} fontWeight={600}>
                {formatCurrency(Number(totalAmount))}
              </Typography>
            </Box>
          )}
        </Box>

        {/* Customer Information */}
        <InputWithLabel
          value={values.first_name}
          labelContent={'Customer first name'}
          placeholder={'Enter First Name'}
          name={'first_name'}
          handleChangeFormik={handleChange}
          error={touched.first_name && errors.first_name}
          helperText={touched.first_name && errors.first_name}
        />
        <FormHelperText
          sx={{ marginBottom: '12px' }}
          error={touched.first_name && errors.first_name}
        >
          {touched.first_name && errors.first_name}
        </FormHelperText>

        <InputWithLabel
          value={values.last_name}
          labelContent={'Customer last name'}
          placeholder={'Enter Last Name'}
          name={'last_name'}
          handleChangeFormik={handleChange}
          error={touched.last_name && errors.last_name}
          helperText={touched.last_name && errors.last_name}
        />
        <FormHelperText sx={{ marginBottom: '12px' }} error={touched.last_name && errors.last_name}>
          {touched.last_name && errors.last_name}
        </FormHelperText>

        <PhoneNumberField
          name={'phone'}
          values={values.phone}
          setFieldValue={setFieldValue}
          errors={errors.phone}
          touched={touched.phone}
          handleBlur={handleBlur}
        />

        <InputWithLabel
          value={values.email}
          labelContent={'Email address'}
          placeholder={'Enter Email'}
          name={'email'}
          handleChangeFormik={handleChange}
          error={touched.email && errors.email}
          helperText={touched.email && errors.email}
        />
        <FormHelperText sx={{ marginBottom: '12px' }} error={touched.email && errors.email}>
          {touched.email && errors.email}
        </FormHelperText>

        <Typography fontWeight={600} fontSize={15} mb={1}>
          Booking notes
        </Typography>
        <TextField
          value={values.booking_note}
          name={'booking_note'}
          onChange={handleChange}
          fullWidth
          multiline
          minRows={2}
          placeholder="Peanut allergy."
          variant="outlined"
          size="small"
          sx={{ mb: 2 }}
          error={touched.booking_note && errors.booking_note}
          helperText={touched.booking_note && errors.booking_note}
        />

        {/* Payment Options và Payment Methods */}
        {/* Payment Options */}
        <Box mb={2}>
          <FormControl
            sx={{
              width: '100%',
              '& .MuiFormControl-root': {
                width: '100%',
              },
            }}
          >
            <FormLabel sx={styleSubHeading}>Payment options</FormLabel>
            <RadioGroup
              aria-labelledby="demo-radio-buttons-group-label"
              name="radio-buttons-group"
              value={selectedPaymentOption}
              onChange={e => setSelectedPaymentOption(e.target.value)}
              sx={{
                '& .MuiFormControlLabel-root': {
                  width: '100%',
                },
                '& .MuiFormControlLabel-label': {
                  flex: '1',
                },
              }}
            >
              <FormControlLabel
                value="payfull"
                control={<Radio />}
                label={
                  <Box display={'flex'} justifyContent={'space-between'}>
                    <Typography>Pay full</Typography>
                    <Typography>{formatCurrency(totalAmount)}</Typography>
                  </Box>
                }
              />
              <FormControlLabel
                value="other-payment"
                control={<Radio />}
                label={
                  <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                    <Typography>Deposit</Typography>
                    <Box>
                      <TextField
                        type="number"
                        placeholder="Enter deposit amount"
                        value={calculateDepositAmount()}
                        onChange={handleDepositChange}
                        onBlur={() => {
                          const numValue = Number.parseFloat(customDepositAmount);
                          if (isNaN(numValue) || customDepositAmount === '') {
                            setCustomDepositAmount(0);
                            setShowErrorDeposit('');
                          } else if (numValue > totalAmount) {
                            setCustomDepositAmount(totalAmount);
                            setShowErrorDeposit('');
                          } else if (numValue < 0) {
                            setCustomDepositAmount(0);
                            setShowErrorDeposit('');
                          }
                        }}
                        inputProps={{
                          min: 0,
                          max: totalAmount,
                          step: '0.01',
                        }}
                        disabled={true}
                      />
                    </Box>
                  </Box>
                }
              />
              {showErrorDeposit && (
                <Typography color={'red'} fontSize={12}>
                  {showErrorDeposit}
                </Typography>
              )}
            </RadioGroup>
          </FormControl>
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* Payment Methods */}
        {!_.isEmpty(selectedPaymentOption) && (
          <Box mb={3}>
            <FormControl
              sx={{
                width: '100%',
                '& .MuiFormControl-root': {
                  width: '100%',
                },
              }}
            >
              <FormLabel sx={styleSubHeading}>Payment methods</FormLabel>
              <RadioGroup
                aria-labelledby="demo-radio-buttons-group-label"
                name="radio-buttons-group"
                value={selectedPaymentMethod}
                onChange={e => setSelectedPaymentMethod(e.target.value)}
                sx={{
                  '& .MuiFormControlLabel-root': {
                    width: '100%',
                  },
                  '& .MuiFormControlLabel-label': {
                    flex: '1',
                  },
                }}
              >
                <FormControlLabel
                  sx={{ mb: 1 }}
                  value="cash"
                  control={<Radio />}
                  label={
                    <Box
                      display={'flex'}
                      justifyContent={'space-between'}
                      alignItems={'center'}
                      sx={{ flexWrap: { xs: 'wrap', sm: 'nowrap' } }}
                    >
                      <Typography>Cash</Typography>
                      <Box sx={{ width: { xs: '50%', sm: 'auto' }, minWidth: 80 }}>
                        <TextField
                          placeholder="200"
                          value={
                            selectedPaymentOption === 'other-payment'
                              ? calculateDepositAmount()
                              : selectedPaymentOption === 'deposit'
                                ? calculateDepositAmount()
                                : totalAmount
                          }
                          fullWidth
                          disabled={true}
                        />
                      </Box>
                    </Box>
                  }
                />
                <FormControlLabel
                  sx={{ mb: 1 }}
                  value="card"
                  control={<Radio />}
                  label={
                    <Box
                      display={'flex'}
                      justifyContent={'space-between'}
                      alignItems={'center'}
                      sx={{ flexWrap: { xs: 'wrap', sm: 'nowrap' } }}
                    >
                      <Typography>Card</Typography>
                      <Box sx={{ width: { xs: '50%', sm: 'auto' }, minWidth: 80 }}>
                        <TextField
                          placeholder="200"
                          value={
                            selectedPaymentOption === 'other-payment'
                              ? calculateDepositAmount()
                              : selectedPaymentOption === 'deposit'
                                ? calculateDepositAmount()
                                : totalAmount
                          }
                          fullWidth
                          disabled={true}
                        />
                      </Box>
                    </Box>
                  }
                />
                <FormControlLabel
                  sx={{ mb: 1 }}
                  value="bank-transfer"
                  control={<Radio />}
                  label={
                    <Box
                      display={'flex'}
                      justifyContent={'space-between'}
                      alignItems={'center'}
                      sx={{ flexWrap: { xs: 'wrap', sm: 'nowrap' } }}
                    >
                      <Typography>Bank transfer</Typography>
                      <Box sx={{ width: { xs: '50%', sm: 'auto' }, minWidth: 80 }}>
                        <TextField
                          placeholder="200"
                          value={
                            selectedPaymentOption === 'other-payment'
                              ? calculateDepositAmount()
                              : selectedPaymentOption === 'deposit'
                                ? calculateDepositAmount()
                                : totalAmount
                          }
                          fullWidth
                          disabled={true}
                        />
                      </Box>
                    </Box>
                  }
                />
                <ImageUploadField
                  label="Payment receipt"
                  files={selectedFiles}
                  onChange={setSelectedFiles}
                  cameraTitle="Chụp ảnh biên lai thanh toán"
                />
                {/* <FormLabel sx={{ ...styleSubHeading, mb: 1 }}>Payment method send link</FormLabel>
                <FormControlLabel
                  sx={{ mb: 1, width: '100%' }}
                  value="stripe"
                  control={<Radio />}
                  label={
                    <Box
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      width="100%"
                    >
                      <Box>
                        <Typography>Stripe</Typography>
                        {tenant?.stripe_card_fee && (
                          <Typography fontSize={12}>{tenant?.stripe_card_fee}%</Typography>
                        )}
                      </Box>
                      <Box sx={{ width: { xs: '50%', sm: 'auto' }, minWidth: 80, flexShrink: 0 }}>
                        <TextField
                          placeholder="200"
                          value={finalGetBaseStripe}
                          fullWidth
                          disabled={true}
                        />
                      </Box>
                    </Box>
                  }
                />
                <FormControlLabel
                  sx={{ mb: 1, width: '100%' }}
                  value="after-pay"
                  control={<Radio />}
                  label={
                    <Box
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      width="100%"
                    >
                      <Box>
                        <Typography>AfterPay</Typography>
                        {tenant?.stripe_aferpay_fee && (
                          <>
                            <Typography fontSize={12}>pay in 4 & Monthly Instalments</Typography>
                            <Typography fontSize={12}>{tenant?.stripe_aferpay_fee}%</Typography>
                          </>
                        )}
                      </Box>
                      <Box sx={{ width: { xs: '50%', sm: 'auto' }, minWidth: 80, flexShrink: 0 }}>
                        <TextField
                          placeholder="200"
                          value={finalGetAfterPay}
                          fullWidth
                          disabled={true}
                        />
                      </Box>
                    </Box>
                  }
                /> */}
              </RadioGroup>
            </FormControl>
          </Box>
        )}
      </Box>

      <Box textAlign={'center'}>
        <StyledOrangeButton
          disabled={isDisabled || isSubmitting}
          sx={{
            backgroundColor: isDisabled || isSubmitting ? '#888' : '#E86F2C',
            cursor: isDisabled || isSubmitting ? 'not-allowed' : 'pointer',
            opacity: isSubmitting ? 0.7 : 1,
            position: 'relative',
            '& .loading-spinner': {
              position: 'absolute',
              left: '50%',
              transform: 'translateX(-50%)',
            },
          }}
          type="submit"
        >
          {isSubmitting && (
            <CircularProgress size={20} color="inherit" className="loading-spinner" />
          )}
          <span style={{ visibility: isSubmitting ? 'hidden' : 'visible' }}>
            {isDisabled && isOfflinePayment && selectedFiles.length === 0
              ? 'Please upload payment receipt'
              : 'Create a booking'}
          </span>
        </StyledOrangeButton>
      </Box>
    </form>
  );
};

export default AddNewBookingLaterContent;

const StyledOrangeButton = styled('button')(() => ({
  background: '#E86F2C',
  color: '#fff',
  fontWeight: 700,
  fontSize: 16,
  border: 'none',
  borderRadius: 12,
  padding: '12px 18px',
  marginBottom: 6,
  cursor: 'pointer',
  fontFamily: 'inherit',
  boxShadow: 'none',
}));
