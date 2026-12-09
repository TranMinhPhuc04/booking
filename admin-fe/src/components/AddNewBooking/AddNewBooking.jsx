import {
  Box,
  FormControl,
  FormControlLabel,
  FormLabel,
  IconButton,
  Radio,
  RadioGroup,
  TextField,
  Typography,
  Divider,
  Avatar,
  Switch,
  Button,
  InputAdornment,
} from '@mui/material';
import React, { useEffect, useRef, useState } from 'react';
import { InputWithLabelV2 } from '../../components';
import { Calendar, Clock, MapPin, MinusCircle, X } from 'feather-icons-react';
import { BookingServices } from '../../services/Booking.services';
import { useDispatch, useSelector } from 'react-redux';
import AddServiceContent from '../Accordion/Sales/AddServiceContent';
import {
  getBookingIdSuccess,
  removeItemListServiceBooking,
  setTabIndexAddBookingSlot,
  handleUpdateDiscountAmountForServiceItem,
  removeSelectedTimeSlot,
  setDepositAmount,
  resetDepositAmountListService,
  clearServiceGroup,
  handleRemoveServiceGroup,
} from '../../store/reducers/booking.reducer';
import { useTenant } from '../../context/TenantContext';
import moment from 'moment';
import TextFieldNumber from '../Input/TextFieldNumber';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import BookingAdd from '../BookingAdd/BookingAdd';
import { commonSettings, USER } from '../../utils/settings';
import SelectDateBookingLaterContent from '../Modal/ModalAddNewBookingLater/SelectDateBookingLaterContent';
import { phoneValidationSchema } from '../../validation/bookingValidation';
import PhoneNumberField from '../Input/PhoneNumberField';
import { Trash2 } from 'feather-icons-react';
import { Paperclip } from 'feather-icons-react';
import { Camera } from 'feather-icons-react';
import _ from 'lodash';
import { RosterServices } from '../../services';
import formatCurrency from '../../utils/formatCurrency';
import { openImageModal, openCameraModal } from '../../store/reducers/media.reducer';
import cameraCallbackManager from '../../utils/cameraUtils';
import { useNotification } from '../../context/NotificationContext';
import { useLocation } from '../../context/LocationContext';
import VoucherService from '../../services/Voucher.services';
import LoadingButton from '../@extended/LoadingButton';
import { usePermissions } from '../../context/PermissionContext';
import { useTranslation } from 'react-i18next';

const styleSubHeading = {
  fontSize: '16px',
  fontWeight: 400,
  lineHeight: '24px',
  color: 'black',
};

const validationSchema = Yup.object().shape({
  first_name: Yup.string()
    .required('Name is required')
    .min(2, 'Name must be at least 2 characters'),
  phone: phoneValidationSchema('Phone number is required'),
  email: Yup.string(),
  booking_note: Yup.string().max(500, 'Booking note must not exceed 500 characters'),
});

const AddNewBooking = ({ getListRoster, handleClose }) => {
  const { t } = useTranslation('global');
  const { canManage } = usePermissions();
  const { userProfile } = useSelector(state => state.UserReducer);
  const canWalkIn = canManage('booking', 'walk-in');
  const canSaleNotImage = canManage('booking', 'sale-note-image');
  const canDiscountPrice = canManage('booking', 'discount-service-booking');
  const canDepositPrice = canManage('booking', 'deposit-service-booking');
  const dispatch = useDispatch();
  const { tenant } = useTenant();
  const { location } = useLocation();

  // Lấy currency từ tenant
  const currency = tenant?.currency || localStorage.getItem('currency') || 'USD';
  const isVND = tenant?.currency === 'VND';
  const currencySymbol = isVND ? '₫' : currency === 'AUD' ? 'A$' : '$';
  const {
    listServiceBooking,
    appointmentTime,
    tabIndexAddBookingSlot,
    chooseDay,
    therapistMapObject,
  } = useSelector(state => state.BookingReducer);
  const { notification } = useNotification();
  const fileInputRef = useRef(null);
  const imageSaleNoteInputRef = useRef(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [selectedFilesSaleNote, setSelectedFilesSaleNote] = useState([]);
  const [selectedPaymentOption, setSelectedPaymentOption] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const subDomain = localStorage.getItem('sub-do');
  const [walkIn, setWalkIn] = useState(false);
  const [customDepositAmount, setCustomDepositAmount] = useState(0);
  const [discount, setDiscount] = useState(0); // discountValue
  const [discountType, setDiscountType] = useState(''); // hoặc 'amount' nếu sau này có dùng $
  const isTherapist = false;
  const isToday = moment(chooseDay).isSame(moment(), 'day');
  const [listCoupon, setListCoupon] = useState([
    {
      id: 1,
      value: '',
    },
  ]);

  useEffect(() => {
    return () => {
      dispatch(clearServiceGroup());
    };
  }, []);

  // Lazy-load heic2any and conversion helpers to align with ImageUploadField
  let heic2anyModule = null;
  const loadHeic2any = async () => {
    if (heic2anyModule) return heic2anyModule;
    const mod = await import('heic2any');
    heic2anyModule = mod.default || mod;
    return heic2anyModule;
  };

  const isHeicHeif = file => {
    const type = (file.type || '').toLowerCase();
    const name = (file.name || '').toLowerCase();
    return (
      type === 'image/heic' ||
      type === 'image/heif' ||
      name.endsWith('.heic') ||
      name.endsWith('.heif')
    );
  };

  const blobToDataURL = blob =>
    new Promise(resolve => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });

  const loadImageFromBlob = blob =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(blob);
    });

  const maybeResize = async (
    blob,
    { maxDimension = 2000, mimeType = 'image/jpeg', quality = 0.82 } = {}
  ) => {
    try {
      const image = await loadImageFromBlob(blob);
      const { width, height } = image;
      const max = Math.max(width, height);
      if (max <= maxDimension) {
        return blob;
      }
      const scale = maxDimension / max;
      const targetWidth = Math.round(width * scale);
      const targetHeight = Math.round(height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, targetWidth, targetHeight);
      const resizedBlob = await new Promise(resolve =>
        canvas.toBlob(b => resolve(b), mimeType, quality)
      );
      return resizedBlob || blob;
    } catch {
      return blob;
    }
  };

  const convertHeicToJpegBase64 = async originalFile => {
    try {
      const heic2any = await loadHeic2any();
      const convertedBlob = await heic2any({
        blob: originalFile,
        toType: 'image/jpeg',
        quality: 0.82,
      });
      const resizedBlob = await maybeResize(convertedBlob, {
        maxDimension: 2000,
        mimeType: 'image/jpeg',
        quality: 0.82,
      });
      const dataUrl = await blobToDataURL(resizedBlob);
      const jpgFile = new File(
        [resizedBlob],
        (originalFile.name || 'image').replace(/\.(heic|heif)$/i, '.jpg'),
        { type: 'image/jpeg' }
      );
      return { file: jpgFile, url: dataUrl };
    } catch (error) {
      console.error('HEIC conversion failed:', error);
      return { file: originalFile, url: URL.createObjectURL(originalFile) };
    }
  };

  // Hàm helper để tính toán deposit amount dựa trên service có price khác 0 và không phải complementary
  const calculateDepositAmount = () => {
    if (!Array.isArray(listServiceBooking)) return 0;

    const validServices = listServiceBooking.filter(item => {
      // Chỉ tính deposit cho service có price > 0 VÀ không phải complementary
      return item?.price && item.price > 0 && item?.is_complementary !== true;
    });

    return validServices.length * 100;
  };

  // Tính tổng amount từ listServiceBooking với kiểm tra an toàn
  const totalAmount = Array.isArray(listServiceBooking)
    ? listServiceBooking.reduce((acc, item) => acc + (item?.price || 0), 0)
    : 0;

  // Tính toán số tiền giảm giá
  const computeDiscountAmount = (totalAmount, discountValue, discountType) => {
    if (discountType === 'percent') {
      // lấy percent trên tổng, làm tròn lên
      return Math.ceil((totalAmount * discountValue) / 100);
    } else {
      // discountType === 'amount'
      return discountValue;
    }
  };

  useEffect(() => {
    // Reset deposit amount khi thay đổi walk-in
    dispatch(resetDepositAmountListService());
  }, [walkIn]);

  // Có service khác ngày hôm nay trong danh sách hay không
  const hasNonTodayService = Array.isArray(listServiceBooking)
    ? listServiceBooking.some(
      item => item?.from_time && !moment(item.from_time).isSame(moment(), 'day')
    )
    : false;

  // Nếu đang bật Walk-in mà xuất hiện service khác ngày hôm nay thì tự động tắt Walk-in
  useEffect(() => {
    if (walkIn && hasNonTodayService) {
      setWalkIn(false);
    }
  }, [walkIn, hasNonTodayService]);

  // Tính toán số tiền sau khi giảm giá
  const discountAmountAllService = listServiceBooking.reduce((acc, item) => {
    return acc + (item.discountAmount ? item.discountAmount : 0);
  }, 0);
  const discountAmount = computeDiscountAmount(totalAmount, discount, discountType);
  // Tính tổng deposit dựa trên currency
  const totalDepositService = isVND
    ? customDepositAmount || 0 // VND: dùng customDepositAmount
    : listServiceBooking.reduce((acc, item) => {
      return acc + (item.depositAmount ? item.depositAmount : 0);
    }, 0); // AUD/USD: tính từ deposit của từng service item
  const totalVoucherMoney = listCoupon.reduce((acc, item) => {
    return acc + (item.valueMoney ? item.valueMoney : 0);
  }, 0);
  // Total: Subtotal - Discount - Promo code

  const finalTotalAmount = totalAmount - discountAmount - discountAmountAllService;
  const finalTotalDeposit =
    totalAmount - discountAmount - discountAmountAllService - totalVoucherMoney;
  const finalSubTotalAmount = totalAmount;

  // Chỉ set giá trị deposit ban đầu khi có service được chọn VÀ currency là VND
  useEffect(() => {
    if (listServiceBooking.length > 0 && isVND) {
      const deposit = calculateDepositAmount();
      setCustomDepositAmount(deposit);
    } else if (!isVND) {
      // Reset customDepositAmount khi không phải VND
      setCustomDepositAmount(0);
    }
  }, [listServiceBooking, isVND]); // Thêm isVND vào dependency

  const handleImageUpload = async event => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    const processed = await Promise.all(
      files.map(async file => {
        if (isHeicHeif(file)) {
          return await convertHeicToJpegBase64(file);
        }
        // Với ảnh thường: nén và chuyển sang JPEG base64 để hiển thị ổn định
        const resizedBlob = await maybeResize(file, {
          maxDimension: 1600,
          mimeType: 'image/jpeg',
          quality: 0.82,
        });
        const dataUrl = await blobToDataURL(resizedBlob);
        const jpgFile = new File(
          [resizedBlob],
          (file.name || 'image').replace(/\.(png|jpg|jpeg|webp)$/i, '.jpg'),
          { type: 'image/jpeg' }
        );
        return { file: jpgFile, url: dataUrl };
      })
    );
    setSelectedFiles(prev => [...prev, ...processed]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleImageSaleUpload = async event => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    const processed = await Promise.all(
      files.map(async file => {
        if (isHeicHeif(file)) {
          return await convertHeicToJpegBase64(file);
        }
        // Với ảnh thường: nén và chuyển sang JPEG base64 để hiển thị ổn định
        const resizedBlob = await maybeResize(file, {
          maxDimension: 1600,
          mimeType: 'image/jpeg',
          quality: 0.82,
        });
        const dataUrl = await blobToDataURL(resizedBlob);
        const jpgFile = new File(
          [resizedBlob],
          (file.name || 'image').replace(/\.(png|jpg|jpeg|webp)$/i, '.jpg'),
          { type: 'image/jpeg' }
        );
        return { file: jpgFile, url: dataUrl };
      })
    );
    setSelectedFilesSaleNote(prev => [...prev, ...processed]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteImageSaleNote = idx => {
    setSelectedFilesSaleNote(prev => {
      const copy = [...prev];
      const removed = copy[idx];
      if (removed?.url && removed.url.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(removed.url);
        } catch { }
      }
      return copy.filter((_, i) => i !== idx);
    });
  };

  const handleDeleteImage = idx => {
    setSelectedFiles(prev => {
      const copy = [...prev];
      const removed = copy[idx];
      if (removed?.url && removed.url.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(removed.url);
        } catch { }
      }
      return copy.filter((_, i) => i !== idx);
    });
  };

  // Cleanup chỉ cần khi unmount, tránh revoke URL khi danh sách thay đổi làm hỏng ảnh đang hiển thị
  useEffect(() => {
    return () => {
      // Không revoke ở đây vì ta đã chuyển ảnh thường sang base64,
      // và ảnh blob sẽ được revoke khi người dùng xóa ảnh.
    };
  }, []);

  const handleImageSaleClick = index => {
    dispatch(
      openImageModal({
        imageUrls: selectedFilesSaleNote.map(f => f.url),
        currentIndex: index,
        title: 'Sale Note',
      })
    );
  };

  const handleImageClick = index => {
    dispatch(
      openImageModal({
        imageUrls: selectedFiles.map(f => f.url),
        currentIndex: index,
        title: 'Payment Receipt',
      })
    );
  };

  const handleOpenCamera = (setStateFn, title) => {
    // Đăng ký callback với callback manager
    const callbackId = cameraCallbackManager.registerCallback(({ file, url }) => {
      setStateFn(prev => [...prev, { file, url }]);
    });

    dispatch(
      openCameraModal({
        callbackId,
        title,
      })
    );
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
      codeCountry: '',
      booking_note: '',
    },
    validationSchema,
    onSubmit: async values => {
      // Validate services
      if (listServiceBooking.length === 0) {
        return;
      }
      if (listCoupon.some(item => item.value) && !listCoupon.some(item => item.can_use)) {
        return;
      }
      try {
        // Nếu có custom_deposit hoặc deposit trong item thì không phải pay full
        const hasCustomDeposit = customDepositAmount > 0;
        let checkPayFull = true;

        // Check custom_deposit trước
        if (!walkIn && hasCustomDeposit) {
          checkPayFull = false;
        }

        // xử lí map lại listServiceBooking bỏ thuộc tính service_name
        const therapists = listServiceBooking.map((item, index) => {
          if (item.depositAmount) {
            checkPayFull = false;
          }

          // Tính deposit_amount cho từng therapist
          let depositAmount = null;
          if (!walkIn) {
            if (hasCustomDeposit) {
              // Dồn toàn bộ custom_deposit vào therapist đầu tiên
              if (index === 0) {
                depositAmount = customDepositAmount;
              } else {
                depositAmount = null;
              }
            } else {
              depositAmount = item.depositAmount;
            }
          }

          return {
            therapist_id: item.therapist_id,
            service_id: item.service_id,
            price: item.price ? item.price : 0,
            from_time: item.from_time,
            to_time: item.to_time,
            deposit_amount: depositAmount,
            discount_amount: item.discountAmount ? item.discountAmount : 0,
            status_request:
              isToday && isTherapist
                ? 'Approved'
                : selectedPaymentMethod === 'after-pay' ||
                  (selectedPaymentMethod === 'stripe' && item.status_request !== 'Undentified')
                  ? 'WaitingPayment'
                  : item.status_request === 'Undentified'
                    ? 'Undentified'
                    : 'Pending',
          };
        });
        // check selectedPaymentOption is deposit or payfull if deposit then deposit_amount is 100 * listServiceBooking.length else deposit_amount is 0
        const depositAmount =
          selectedPaymentOption === 'deposit' ? customDepositAmount : finalTotalAmount;
        // get data employee
        const dataUserLocal = commonSettings.getStorageJson(USER);
        const employee = dataUserLocal?.id;
        // get tenant from settings
        // lấy domain từ domain đang chạy vd brand-cp.komobook.com thì domain là komobook.com
        const domainAd = window.location.hostname.split('.').slice(-2).join('.');
        const data = {
          ...values,
          therapists,
          // discount: discountAmount > 0 ? discountAmount : 0,
          success_url: `https://${subDomain}.${domainAd}/payment-booking-success`,
          cancel_url: `https://${subDomain}.${domainAd}/payment-booking-unsuccess`,
          amount: walkIn ? null : depositAmount - totalVoucherMoney,
          appointment_time: appointmentTime,
          pay_full: walkIn ? false : checkPayFull,
          location_id: location?.id,
          booking_note: values.booking_note,
          tenant_id: tenant?.id,
          created_by_employee_id: userProfile?.id,
          custom_deposit: customDepositAmount > 0 ? customDepositAmount * 1 : null,
        };

        console.log('data', data);

        // if (selectedPaymentMethod === 'after-pay') {
        //   const res = await BookingServices.createBookingWithAfterPay({
        //     ...data,
        //     payment_method: walkIn ? 'Walk-in' : selectedPaymentMethod,
        //     payment_status: 'Paid',
        //   });
        //   if (res.status === 201) {
        //     notification({
        //       message: 'Booking created successfully',
        //       severity: 'success',
        //       duration: 2000,
        //     });
        //     dispatch(setTabIndexAddBookingSlot(3));
        //     dispatch(getBookingIdSuccess(res.data.booking.id));
        //     getListRoster();
        //     return;
        //   }
        //   return;
        // }

        // if (selectedPaymentMethod === 'stripe') {
        //   const res = await BookingServices.createBooking({
        //     ...data,
        //     payment_method: walkIn ? 'Walk-in' : selectedPaymentMethod,
        //     payment_status: 'Paid',
        //   });
        //   if (res.status === 201) {
        //     notification({
        //       message: 'Booking created successfully',
        //       severity: 'success',
        //       duration: 2000,
        //     });
        //     dispatch(setTabIndexAddBookingSlot(3));
        //     dispatch(getBookingIdSuccess(res.data.booking.id));
        //     getListRoster();
        //     return;
        //   }
        //   return;
        // }

        const res = await BookingServices.createInstantBooking({
          ...data,
          payment_method: walkIn ? 'Walk-in' : selectedPaymentMethod,
          payment_status: 'Paid',
        });
        if (listCoupon.some(item => item.value)) {
          const dataPayloadVoucher = {
            voucher_codes: listCoupon.map(item => item.value),
            customer_phone: values.phone,
            booking_id: res.data.data.booking.id,
          };
          await VoucherService.appyVoucherForBooking(dataPayloadVoucher);
        }

        if (res.data.status_code === 200) {
          notification({
            message: t('booking.addNewBooking.messages.bookingCreatedSuccessfully'),
            severity: 'success',
            duration: 2000,
          });
          const newFiles = selectedFiles.filter(item => item.file);
          if (newFiles.length > 0) {
            await RosterServices.confirmBookingImage(res.data.data.booking.id, newFiles);
          }
          if (selectedFilesSaleNote.length > 0) {
            await BookingServices.uploadBookingSalePhoto(
              res.data.data.booking.id,
              selectedFilesSaleNote
            ).then(() => {
              dispatch(setTabIndexAddBookingSlot(3));
              dispatch(getBookingIdSuccess(res.data.data.booking.id));
              getListRoster();
            });
          } else {
            dispatch(setTabIndexAddBookingSlot(3));
            dispatch(getBookingIdSuccess(res.data.data.booking.id));
            getListRoster();
          }
          return;
        }
      } catch (error) {
        console.error('Error creating booking:', error);
      }
    },
  });

  // Handler để tự động điền thông tin customer khi chọn từ auto complete
  const handleCustomerSelect = customer => {
    if (customer) {
      setFieldValue('phone', customer.phone_number);
      setFieldValue('first_name', customer.first_name || '');
      setFieldValue('last_name', customer.last_name || '');
      setFieldValue('email', customer.email || '');
    }
  };

  const isOfflinePayment = _.includes(
    ['cash', 'card', 'bank-transfer', 'pay-at-salon'],
    selectedPaymentMethod
  );
  const isOnlinePayment = _.includes(['stripe', 'after-pay'], selectedPaymentMethod);
  const isPaymentMethodSelected = isOfflinePayment || isOnlinePayment;
  const isReceiptRequired = selectedPaymentMethod === 'pay-at-salon' && selectedFiles.length === 0;
  const isDisabled =
    !walkIn &&
    (!isPaymentMethodSelected || isReceiptRequired) &&
    listCoupon.some(item => item.can_use || !listCoupon.some(item => item.value));

  const renderAddBookingLayout = () => {
    switch (tabIndexAddBookingSlot) {
      case 0:
        return (
          <form
            style={{ display: 'flex', flexDirection: 'column', padding: '16px' }}
            onSubmit={handleSubmit}
          >
            <Typography
              fontSize={34}
              lineHeight={'51px'}
              id="modal-modal-title"
              variant="h6"
              component="h2"
              fontWeight={600}
            >
              {t('booking.addNewBooking.title')}
            </Typography>
            <IconButton
              aria-label="close"
              onClick={handleClose}
              sx={theme => ({
                position: 'absolute',
                right: 16,
                top: 16,
                color: theme.palette.grey[500],
                backgroundColor: theme.palette.grey[200],
                borderRadius: 50,
              })}
            >
              <X />
            </IconButton>
            <Box sx={{ mb: 2 }}>
              <InputWithLabelV2
                disabled={true}
                label={t('booking.addNewBooking.fields.location')}
                value={location?.name || ''}
                name="location"
                fullWidth={true}
                sx={{
                  '& input[disabled]': {
                    '-webkit-text-fill-color': 'black',
                    color: 'black',
                  },
                }}
              />
            </Box>
            <InputWithLabelV2
              value={values.first_name || ''}
              label={t('booking.addNewBooking.fields.customerNameRequired')}
              placeholder={t('booking.addNewBooking.fields.enterName')}
              name={'first_name'}
              typeInput="text"
              onChange={handleChange}
              onBlur={handleBlur}
              errorMessage={errors.first_name || ''}
              touch={Boolean(touched.first_name)}
              fullWidth={true}
              sx={{ mb: 2 }}
            />
            {/* <InputWithLabel
              value={values.last_name}
              labelContent={'Customer last name'}
              placeholder={'Enter Last Name'}
              name={'last_name'}
              handleChangeFormik={handleChange}
              error={touched.last_name && errors.last_name}
              helperText={touched.last_name && errors.last_name}
            />
            <FormHelperText
              sx={{ marginBottom: '12px' }}
              error={touched.last_name && errors.last_name}
            >
              {touched.last_name && errors.last_name}
            </FormHelperText> */}
            <Box sx={{ mb: 2 }}>
              <Typography
                component="label"
                sx={{
                  fontSize: '14px',
                  fontWeight: 500,
                  lineHeight: '20px',
                  color: '#414651',
                  display: 'block',
                  mb: 0.5,
                }}
              >
                {t('booking.addNewBooking.fields.phoneNumberRequired')}
              </Typography>
              <PhoneNumberField
                name={'phone'}
                values={values.phone}
                setFieldValue={setFieldValue}
                errors={errors.phone}
                touched={touched.phone}
                handleBlur={handleBlur}
                enableAutocomplete={true}
                onCustomerSelect={handleCustomerSelect}
              />
            </Box>
            <InputWithLabelV2
              value={values.email || ''}
              label={t('booking.addNewBooking.fields.emailAddress')}
              placeholder={t('booking.addNewBooking.fields.enterEmail')}
              name={'email'}
              typeInput="email"
              onChange={handleChange}
              onBlur={handleBlur}
              errorMessage={errors.email || ''}
              touch={Boolean(touched.email)}
              fullWidth={true}
              sx={{ my: 2 }}
            />
            <Box>
              <Typography fontWeight={600} fontSize={15} mb={1}>
                {t('booking.addNewBooking.fields.services')}
              </Typography>
              <Box display={'flex'} alignItems={'center'} justifyContent={'space-between'}>
                <Button
                  variant="contained"
                  onClick={() => {
                    dispatch(setTabIndexAddBookingSlot(1));
                  }}
                >
                  {t('booking.addNewBooking.actions.selectService')}
                </Button>
                {/* Walk-in: CHỈ hiển thị khi KHÔNG phải VND */}
                {isToday && canWalkIn && !isVND && (
                  <FormControlLabel
                    sx={{
                      width: 'max-content',
                    }}
                    control={<Switch value={walkIn} checked={walkIn} />}
                    label={t('booking.addNewBooking.actions.walkIn')}
                    labelPlacement="start"
                    onChange={e => {
                      if (listServiceBooking.length > 0) {
                        // kiểm tra booking có phần tử nào fromtime khác ngày hôm nay không
                        if (hasNonTodayService) {
                          notification({
                            message: t('booking.addNewBooking.messages.anotherServiceToday'),
                            severity: 'error',
                            duration: 3000,
                          });
                        }
                        // Nếu có phần tử khác ngày thì hiện thông báo: Có 1 service khác ngày hôm nay vui lòng điều chỉnh lại
                        else {
                          setWalkIn(e.target.checked);
                        }
                      }
                    }}
                  />
                )}
              </Box>
            </Box>
            {/* <InputWithLabel
              disabled={true}
              labelContent={'Services'}
              placeholder={'Select service'}
              iconStartAdornment={<PlusCircle />}
              onClickLayout={() => dispatch(setTabIndexAddBookingSlot(1))}
            /> */}
            {listServiceBooking.length === 0 && (
              <Typography fontSize={12} color={'red'} fontWeight={400}>
                {t('booking.addNewBooking.messages.pleaseSelectService')}
              </Typography>
            )}
            {listServiceBooking.length > 0 &&
              listServiceBooking?.map(item => {
                //from_time "2025-05-16 10:30:00" to time "2025-05-16 12:00:00", tính duration từ from_time đến to_time
                const duration = moment(item.to_time).diff(moment(item.from_time), 'minutes');

                return (
                  <Box key={item.idServiceBooking}>
                    <Box
                      my={1.5}
                      display={'flex'}
                      justifyContent={'space-between'}
                      alignItems={'center'}
                    >
                      <Box display={'flex'} alignItems={'center'} gap={1}>
                        <IconButton>
                          <MinusCircle
                            onClick={() => {
                              dispatch(removeItemListServiceBooking(item.idServiceBooking));
                              dispatch(handleRemoveServiceGroup(item.service_group_id));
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
                          />
                        </IconButton>
                        <Box>
                          <Box display={'flex'} alignItems={'center'} gap={1}>
                            {item.from_time ? (
                              <Box display={'flex'} flexDirection={'row'} gap={1}>
                                <Box display={'flex'} alignItems={'center'} fontSize={12}>
                                  <Calendar
                                    size={12}
                                    style={{
                                      marginRight: '4px',
                                    }}
                                  />
                                  {moment(item?.from_time).format('ddd, DD MMM, hh:mm a')}
                                </Box>
                                <Box display={'flex'} alignItems={'center'} fontSize={12}>
                                  <Clock
                                    size={11}
                                    style={{
                                      marginRight: '4px',
                                    }}
                                  />
                                  {duration} mins
                                </Box>
                              </Box>
                            ) : (
                              <Typography fontSize={12} color="#F05123">
                                {t('booking.addNewBooking.messages.scheduleNotConfirmed')}
                              </Typography>
                            )}
                          </Box>
                          <Typography fontSize={14} fontWeight={500}>
                            {item.service_name}
                          </Typography>
                          <Typography fontSize={11} fontWeight={400}>
                            {t('booking.addNewBooking.fields.with')}{' '}
                            {therapistMapObject[item.therapist_id]?.first_name}{' '}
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
                    {item.price !== 0 && (
                      <>
                        {!isTherapist && canDiscountPrice && (
                          <Box
                            display={'flex'}
                            justifyContent={'space-between'}
                            alignItems={'center'}
                          >
                            <Typography>
                              {t('booking.addNewBooking.fields.discountPrice')}
                            </Typography>
                            <Box>
                              <TextFieldNumber
                                type="text"
                                value={item.discountAmount ?? ''}
                                onChange={e => {
                                  const value = e.target.value;

                                  // Chỉ cho phép nhập số và dấu chấm thập phân, không cho phép chữ cái và dấu trừ
                                  if (!/^\d*\.?\d*$/.test(value)) {
                                    return;
                                  }

                                  // Kiểm tra nếu nhập số âm hoặc số tiền lớn hơn dịch vụ thì không cho nhập
                                  if (Number(value) < 0 || Number(value) > Number(item.price)) {
                                    return;
                                  }

                                  dispatch(
                                    handleUpdateDiscountAmountForServiceItem({
                                      idServiceBooking: item.idServiceBooking,
                                      discountAmount: Number(value),
                                    })
                                  );
                                }}
                              />
                            </Box>
                          </Box>
                        )}
                        {/* Deposit RadioGroup: CHỈ hiển thị khi KHÔNG phải VND và KHÔNG phải pay-at-salon */}
                        {!walkIn && canDepositPrice && !isVND && selectedPaymentMethod !== 'pay-at-salon' && (
                          <Box
                            display={'flex'}
                            justifyContent={'space-between'}
                            alignItems={'center'}
                          >
                            <Typography>{t('booking.addNewBooking.fields.deposit')}</Typography>
                            <Box>
                              <FormControl>
                                <RadioGroup
                                  row
                                  aria-labelledby="demo-radio-buttons-group-label"
                                  name="radio-buttons-group"
                                  value={item.depositAmount ? String(item.depositAmount) : ''}
                                  onChange={e => {
                                    dispatch(
                                      setDepositAmount({
                                        idServiceBooking: item.idServiceBooking,
                                        depositAmount: Number(e.target.value),
                                      })
                                    );
                                  }}
                                >
                                  {/* <FormControlLabel sx={{
                                fontSize: 10
                              }} value="walk-in" control={<Radio />} label="walk-in" /> */}
                                  {!isTherapist && (
                                    <FormControlLabel
                                      sx={{
                                        fontSize: 10,
                                      }}
                                      value="25"
                                      control={
                                        <Radio
                                          onClick={e => {
                                            e.stopPropagation();
                                            const currentValue = item.depositAmount;
                                            if (currentValue === 25) {
                                              // Bỏ chọn nếu đã chọn
                                              dispatch(
                                                setDepositAmount({
                                                  idServiceBooking: item.idServiceBooking,
                                                  depositAmount: null,
                                                })
                                              );
                                            }
                                          }}
                                        />
                                      }
                                      label="25"
                                    />
                                  )}
                                  {!isTherapist && (
                                    <FormControlLabel
                                      sx={{
                                        fontSize: 10,
                                      }}
                                      value="50"
                                      control={
                                        <Radio
                                          onClick={e => {
                                            e.stopPropagation();
                                            const currentValue = item.depositAmount;
                                            if (currentValue === 50) {
                                              // Bỏ chọn nếu đã chọn
                                              dispatch(
                                                setDepositAmount({
                                                  idServiceBooking: item.idServiceBooking,
                                                  depositAmount: null,
                                                })
                                              );
                                            }
                                          }}
                                        />
                                      }
                                      label="50"
                                    />
                                  )}
                                  <FormControlLabel
                                    sx={{
                                      fontSize: 10,
                                    }}
                                    value="100"
                                    control={
                                      <Radio
                                        onClick={e => {
                                          e.stopPropagation();
                                          const currentValue = item.depositAmount;
                                          if (currentValue === 100) {
                                            // Bỏ chọn nếu đã chọn
                                            dispatch(
                                              setDepositAmount({
                                                idServiceBooking: item.idServiceBooking,
                                                depositAmount: null,
                                              })
                                            );
                                          }
                                        }}
                                      />
                                    }
                                    label="100"
                                  />
                                </RadioGroup>
                              </FormControl>
                            </Box>
                          </Box>
                        )}
                      </>
                    )}
                  </Box>
                );
              })}
            <Typography fontWeight={600} fontSize={15} mb={1}>
              {t('booking.addNewBooking.fields.bookingNotes')}
            </Typography>
            <TextField
              value={values.booking_note}
              name={'booking_note'}
              onChange={handleChange}
              fullWidth
              multiline
              minRows={2}
              placeholder={t('booking.addNewBooking.fields.enterBookingNotes')}
              variant="outlined"
              size="small"
              sx={{ mb: 2 }}
              error={touched.booking_note && errors.booking_note}
              helperText={touched.booking_note && errors.booking_note}
            />
            <Box>
              <Box display={'flex'} alignItems={'center'} justifyContent={'space-between'}>
                <Typography fontWeight={600} fontSize={15} mb={1}>
                  {t('booking.addNewBooking.fields.promoCode')}
                </Typography>
                <Button
                  onClick={() => {
                    setListCoupon(prev => [...prev, { id: prev.length + 1, value: '' }]);
                  }}
                >
                  {t('booking.addNewBooking.actions.addMoreCoupon')}
                </Button>
              </Box>
              {listCoupon.map(item => {
                return (
                  <Box key={item.id}>
                    <Box display={'flex'} mt={2}>
                      <TextField
                        value={item.value}
                        onChange={e =>
                          setListCoupon(prev =>
                            prev.map(i =>
                              i.id === item.id ? { ...i, value: e.target.value, reason: null } : i
                            )
                          )
                        }
                        sx={{
                          flex: 1,
                        }}
                        error={!item.can_use && !!item.reason}
                        helperText={item.reason || ''}
                        FormHelperTextProps={{
                          sx: {
                            color: item.can_use && item.reason ? 'success.main' : undefined,
                          },
                        }}
                      />
                      {item.id !== 1 && (
                        <IconButton
                          onClick={() => {
                            setListCoupon(prev => prev.filter(i => i.id !== item.id));
                          }}
                        >
                          <Trash2 />
                        </IconButton>
                      )}
                    </Box>
                  </Box>
                );
              })}
              <Box
                display={'flex'}
                alignItems={'center'}
                justifyContent={'space-between'}
                sx={{ mt: 2 }}
              >
                <Button
                  type="button"
                  onClick={async () => {
                    if (!values.phone) {
                      return notification({
                        message: t('booking.addNewBooking.messages.pleaseEnterPhoneNumber'),
                        severity: 'error',
                        duration: 2000,
                      });
                    }
                    // Bảo đảm có service_group_ids hợp lệ
                    const derivedGroupIds = Array.isArray(listServiceBooking)
                      ? Array.from(
                        new Set(listServiceBooking.map(i => i?.service_group_id).filter(Boolean))
                      )
                      : [];
                    const serviceGroupIds = (
                      Array.isArray(listServiceGroup) && listServiceGroup.length > 0
                        ? listServiceGroup
                        : derivedGroupIds
                    )
                      .filter(Boolean)
                      .map(id => String(id));

                    if (!serviceGroupIds.length) {
                      return notification({
                        message: t(
                          'booking.addNewBooking.messages.pleaseSelectServiceBeforeCheckingVoucher'
                        ),
                        severity: 'error',
                        duration: 2000,
                      });
                    }

                    const payloadData = {
                      voucher_codes: listCoupon.map(item => item.value),
                      service_group_ids: serviceGroupIds,
                      customer_phone: values.phone,
                    };
                    const res = await VoucherService.checkVoucherIsUsed(payloadData);
                    const responseData = res?.data?.data?.data;
                    // Map reason từ response vào listCoupon (so khớp không phân biệt hoa/thường)
                    const normalize = s => (typeof s === 'string' ? s.trim().toUpperCase() : '');
                    if (Array.isArray(responseData?.vouchers)) {
                      setListCoupon(prev =>
                        prev.map(coupon => {
                          const code = normalize(coupon.value);
                          const match = responseData.vouchers.find(
                            v => normalize(v?.voucher_code) === code
                          );
                          return {
                            ...coupon,
                            reason:
                              match?.reason ||
                              (coupon.value
                                ? t('booking.addNewBooking.messages.voucherNotFound')
                                : ''),
                            can_use: Boolean(match?.can_use),
                            valueMoney: match?.value ?? null,
                          };
                        })
                      );
                    }
                  }}
                  variant="contained"
                >
                  {t('booking.addNewBooking.actions.checkVoucher')}
                </Button>
                {listCoupon.some(item => item.can_use) ? (
                  <Typography color="success">
                    {t('booking.addNewBooking.messages.allVoucherCanUse')}
                  </Typography>
                ) : null}
              </Box>
            </Box>
            <Divider sx={{ my: 2 }} />
            {canSaleNotImage && !isVND && (
              <>
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  flex={1}
                  sx={{ mb: 2, mt: 2, p: '0px' }}
                >
                  <Typography sx={styleSubHeading}>
                    {t('booking.addNewBooking.fields.uploadImagesSaleNote')}
                  </Typography>
                  <Box display="flex" alignItems="center" gap="12px">
                    <IconButton
                      onClick={() => {
                        handleOpenCamera(
                          setSelectedFilesSaleNote,
                          t('booking.addNewBooking.camera.takePhotoSaleNote')
                        );
                      }}
                      color="error"
                      title="Chụp ảnh"
                    >
                      <Camera size={24} color="#F36F40" />
                    </IconButton>
                    <IconButton
                      onClick={() => imageSaleNoteInputRef.current.click()}
                      color="error"
                      title="Chọn ảnh từ thư viện"
                    >
                      <Paperclip size={24} color="#F36F40" />
                      <input
                        type="file"
                        ref={imageSaleNoteInputRef}
                        onChange={handleImageSaleUpload}
                        accept="image/*,image/heic,image/heif,.heic,.heif"
                        style={{ display: 'none' }}
                        multiple
                      />
                    </IconButton>
                  </Box>
                </Box>
                <Box sx={{ padding: '0px', mb: 3 }}>
                  <Box display="flex" gap={2}>
                    {selectedFilesSaleNote.slice(0, 3).map((img, idx) => (
                      <Box
                        key={img.url}
                        sx={{
                          position: 'relative',
                          width: '80px',
                          height: '80px',
                          borderRadius: 2,
                          border: '2px solid orange',
                          cursor: 'pointer',
                        }}
                      >
                        <Avatar
                          variant="rounded"
                          src={img.url}
                          onClick={() => handleImageSaleClick(idx)}
                          sx={{ width: '100%', height: '100%' }}
                        />
                        <IconButton
                          onClick={() => handleDeleteImageSaleNote(idx)}
                          sx={{
                            position: 'absolute',
                            top: -10,
                            right: -10,
                            backgroundColor: 'rgba(0,0,0,0.8)',
                            borderRadius: '50%',
                            color: 'white',
                            width: 30,
                            height: 30,
                            '&:hover': {
                              backgroundColor: 'rgba(0,0,0,0.6)',
                            },
                          }}
                        >
                          <Trash2 fontSize="small" />
                        </IconButton>
                      </Box>
                    ))}
                    {selectedFilesSaleNote.length > 3 && (
                      <Box
                        sx={{
                          width: 80,
                          height: 80,
                          borderRadius: 2,
                          border: '2px solid orange',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: '#f5f5f5',
                          cursor: 'pointer',
                        }}
                        onClick={() => handleImageSaleClick(3)}
                      >
                        <Typography fontWeight={600} fontSize={20}>
                          +{selectedFilesSaleNote.length - 3}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Box>
              </>
            )}
            {!walkIn && (
              <>
                <Box>
                  <FormControl
                    sx={{
                      width: '100%',
                      '& .MuiFormControl-root': {
                        width: '100%',
                      },
                    }}
                  >
                    <FormLabel sx={styleSubHeading}>
                      {t('booking.addNewBooking.fields.paymentMethods')}
                    </FormLabel>
                    <RadioGroup
                      aria-labelledby="demo-radio-buttons-group-label"
                      name="radio-buttons-group"
                      row
                      value={selectedPaymentMethod}
                      onChange={e => setSelectedPaymentMethod(e.target.value)}
                    >
                      <FormControlLabel
                        sx={{
                          mb: 1,
                        }}
                        value="pay-at-salon"
                        control={<Radio />}
                        label={
                          <Box
                            display={'flex'}
                            justifyContent={'space-between'}
                            alignItems={'center'}
                          >
                            <Typography>Pay at salon</Typography>
                          </Box>
                        }
                      />
                      <FormControlLabel
                        sx={{
                          mb: 1,
                        }}
                        value="cash"
                        control={<Radio />}
                        label={
                          <Box
                            display={'flex'}
                            justifyContent={'space-between'}
                            alignItems={'center'}
                          >
                            <Typography>
                              {t('booking.addNewBooking.paymentMethods.cash')}
                            </Typography>
                          </Box>
                        }
                      />
                      <FormControlLabel
                        sx={{
                          mb: 1,
                        }}
                        value="card"
                        control={<Radio />}
                        label={
                          <Box
                            display={'flex'}
                            justifyContent={'space-between'}
                            alignItems={'center'}
                          >
                            <Typography>
                              {t('booking.addNewBooking.paymentMethods.card')}
                            </Typography>
                          </Box>
                        }
                      />
                      <FormControlLabel
                        sx={{
                          mb: 1,
                        }}
                        value="bank-transfer"
                        control={<Radio />}
                        label={
                          <Box
                            display={'flex'}
                            justifyContent={'space-between'}
                            alignItems={'center'}
                          >
                            <Typography>
                              {t('booking.addNewBooking.paymentMethods.bankTransfer')}
                            </Typography>
                          </Box>
                        }
                      />
                    </RadioGroup>
                  </FormControl>
                  {selectedPaymentMethod === 'pay-at-salon' && (
                    <>
                      <Box
                        display="flex"
                        alignItems="center"
                        justifyContent="space-between"
                        flex={1}
                        sx={{ mb: 2, mt: 2, p: '0px' }}
                      >
                        <Typography fontSize={16} fontWeight={600}>
                          {t('booking.addNewBooking.fields.paymentReceipt')}
                        </Typography>
                        <Box display="flex" alignItems="center" gap="12px">
                          <IconButton
                            onClick={() => {
                              handleOpenCamera(
                                setSelectedFiles,
                                t('booking.addNewBooking.camera.takePhotoReceipt')
                              );
                            }}
                            color="error"
                            title="Chụp ảnh"
                          >
                            <Camera size={24} color="#F36F40" />
                          </IconButton>
                          <IconButton
                            onClick={() => fileInputRef.current.click()}
                            color="error"
                            title="Chọn ảnh từ thư viện"
                          >
                            <Paperclip size={24} color="#F36F40" />
                            <input
                              type="file"
                              ref={fileInputRef}
                              onChange={handleImageUpload}
                              accept="image/*,image/heic,image/heif,.heic,.heif"
                              style={{ display: 'none' }}
                              multiple
                            />
                          </IconButton>
                        </Box>
                      </Box>
                      <Box sx={{ padding: '0px', mb: 3 }}>
                        <Box display="flex" gap={2}>
                          {selectedFiles.slice(0, 3).map((img, idx) => (
                            <Box
                              key={img.url}
                              sx={{
                                position: 'relative',
                                width: '80px',
                                height: '80px',
                                borderRadius: 2,
                                border: '2px solid orange',
                                cursor: 'pointer',
                              }}
                            >
                              <Avatar
                                variant="rounded"
                                src={img.url}
                                onClick={() => handleImageClick(idx)}
                                sx={{ width: '100%', height: '100%' }}
                              />
                              <IconButton
                                onClick={() => handleDeleteImage(idx)}
                                sx={{
                                  position: 'absolute',
                                  top: -10,
                                  right: -10,
                                  backgroundColor: 'rgba(0,0,0,0.8)',
                                  borderRadius: '50%',
                                  color: 'white',
                                  width: 30,
                                  height: 30,
                                  '&:hover': {
                                    backgroundColor: 'rgba(0,0,0,0.6)',
                                  },
                                }}
                              >
                                <Trash2 fontSize="small" />
                              </IconButton>
                            </Box>
                          ))}
                          {selectedFiles.length > 3 && (
                            <Box
                              sx={{
                                width: 80,
                                height: 80,
                                borderRadius: 2,
                                border: '2px solid orange',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: '#f5f5f5',
                                cursor: 'pointer',
                              }}
                              onClick={() => handleImageClick(3)}
                            >
                              <Typography fontWeight={600} fontSize={20}>
                                +{selectedFiles.length - 3}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </Box>
                    </>
                  )}
                </Box>
              </>
            )}
            {listServiceBooking.length > 0 && (
              <>
                <Box mt={1} display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                  <Typography fontSize={14}>
                    {t('booking.addNewBooking.fields.subTotal')}
                  </Typography>
                  <Typography fontSize={14}>
                    {formatCurrency(Number(finalSubTotalAmount))}
                  </Typography>
                </Box>
                {discountAmountAllService > 0 && (
                  <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                    <Typography>{t('booking.addNewBooking.fields.discount')}</Typography>
                    <Typography>- {formatCurrency(Number(discountAmountAllService))}</Typography>
                  </Box>
                )}
                {totalVoucherMoney ? (
                  <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                    <Typography>{t('booking.addNewBooking.fields.promoCode')}</Typography>
                    <Typography>- {formatCurrency(Number(totalVoucherMoney))}</Typography>
                  </Box>
                ) : null}

                {/* Custom Deposit Input - CHỈ hiển thị khi VND và KHÔNG phải pay-at-salon */}
                {!walkIn && canDepositPrice && isVND && selectedPaymentMethod !== 'pay-at-salon' && (
                  <Box
                    display={'flex'}
                    justifyContent={'space-between'}
                    alignItems={'center'}
                    sx={{ mt: 1 }}
                  >
                    <Typography fontSize={14}>
                      {t('booking.addNewBooking.fields.deposit')}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 200 }}>
                      <TextFieldNumber
                        type="text"
                        placeholder="0"
                        value={customDepositAmount ?? ''}
                        onChange={e => {
                          const value = e.target.value;

                          // Chỉ cho phép nhập số và dấu chấm thập phân
                          if (!/^\d*\.?\d*$/.test(value)) {
                            return;
                          }

                          // Tính final total sau khi trừ discount và voucher
                          const finalTotal = finalTotalDeposit;

                          // Kiểm tra validation: không âm và không vượt quá tổng
                          const numValue = value === '' ? 0 : Number(value);
                          if (numValue < 0 || numValue > finalTotal) {
                            return;
                          }

                          setCustomDepositAmount(numValue);
                        }}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            paddingRight: '8px',
                          },
                        }}
                        slotProps={{
                          input: {
                            endAdornment: (
                              <InputAdornment position="end">
                                <Typography fontSize={12} color="text.secondary">
                                  {currencySymbol}
                                </Typography>
                              </InputAdornment>
                            ),
                          },
                        }}
                      />
                    </Box>
                  </Box>
                )}

                {/* Total nếu thanh toán không deposit*/}
                {totalDepositService === 0 && (
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography>{t('booking.addNewBooking.fields.total')}</Typography>
                    <Typography>{formatCurrency(Number(finalTotalDeposit))}</Typography>
                  </Box>
                )}
                {totalDepositService !== 0 && (
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography>{t('booking.addNewBooking.fields.total')}</Typography>
                    <Typography>{formatCurrency(Number(finalTotalDeposit))}</Typography>
                  </Box>
                )}
                {totalDepositService > 0 && selectedPaymentMethod !== 'pay-at-salon' && (
                  <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                    <Typography>{t('booking.addNewBooking.fields.deposit')}</Typography>
                    <Typography>- {formatCurrency(Number(totalDepositService))}</Typography>
                  </Box>
                )}

                {totalDepositService > 0 && selectedPaymentMethod !== 'pay-at-salon' && (
                  <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                    <Typography fontSize={16} fontWeight={600}>
                      {t('booking.addNewBooking.fields.remain')}
                    </Typography>
                    <Typography fontSize={16} fontWeight={600}>
                      {formatCurrency(
                        Number(finalTotalAmount - totalDepositService - totalVoucherMoney)
                      )}
                    </Typography>
                  </Box>
                )}
              </>
            )}

            <Box textAlign={'center'}>
              <LoadingButton
                loading={isSubmitting}
                disabled={isDisabled}
                variant="action"
                type="submit"
                label={
                  isDisabled && selectedPaymentMethod === 'pay-at-salon' && selectedFiles.length === 0
                    ? t('booking.addNewBooking.messages.pleaseUploadPaymentReceipt')
                    : t('booking.addNewBooking.actions.createBooking')
                }
                className="mb-1.5"
              />
            </Box>
          </form>
        );
      case 1:
        return (
          <AddServiceContent
            title={t('booking.addNewBooking.actions.addService')}
            isLater={false}
          />
        );
      case 2:
        return <SelectDateBookingLaterContent isLater={false} />;
      case 3:
        return <BookingAdd handleClose={handleClose} />;
    }
  };

  return <>{renderAddBookingLayout()}</>;
};

export default AddNewBooking;
