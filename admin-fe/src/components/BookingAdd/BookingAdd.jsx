import {
  Box,
  Button,
  FormControl,
  FormControlLabel,
  IconButton,
  Input,
  Radio,
  RadioGroup,
  TextField,
  Typography,
  Divider,
} from '@mui/material';
import { Calendar, Clock, Mail, Phone, FileText } from 'feather-icons-react';
import React, { useEffect, useState } from 'react';
import { RosterServices } from '../../services';
import { useSelector, useDispatch } from 'react-redux';
import moment from 'moment';
import { BookingServices } from '../../services/Booking.services';
import { ArrowLeft } from 'feather-icons-react';
import { get, includes } from 'lodash';
import BadgeStatusRequest from '../Badge/BadgeStatusRequest';
import { Edit } from 'feather-icons-react';
import formatCurrency from '../../utils/formatCurrency';
import CopyableInput from '../CopyableInput/CopyableInput';
import DropdownConsentForm from '../Dropdown/DropdownConsentForm/DropdownConsentForm';
// import { checkPastDateAndNotify } from '../../helpers';
import { useNotification } from '../../context/NotificationContext';
import { Edit2 } from 'feather-icons-react';
import ImageUploadField from '../ImageUploadField/ImageUploadField';
import { openImageModal } from '../../store/reducers/media.reducer';
import { useCallback } from 'react';
import { commonSettings } from '../../utils/settings';
import { usePermissions } from '../../context/PermissionContext';
import { PERMISSION_MODULES } from '../../constants/permission';
import { useTenant } from '../../context/TenantContext';
import { useTranslation } from 'react-i18next';

export const styleBoldText = {
  fontSize: '14px',
  fontWeight: '400',
  lineHeight: '21px',
};

const styleNormalText = {
  fontSize: '12px',
  lineHeight: '18px',
  fontWeight: '400',
};

// typePaymentOption sẽ được tạo trong component để có thể sử dụng t()

const MODULES = PERMISSION_MODULES.BOOKING;

const BookingAdd = ({ setTabIndex, handleClose, previousTab, onViewHistory }) => {
  const { t } = useTranslation('global');
  const { tenant } = useTenant();
  const isVND = tenant?.currency === 'VND';
  const { canManage, canView } = usePermissions();
  const canEdit = canManage(MODULES, 'edit-booking');
  const canViewHistory = canView(MODULES, 'payment_history');
  const canViewClientInformation = canView(MODULES, 'client-information');
  const canViewConsentForm = canView(MODULES, 'consent_form');
  const user = commonSettings.getStorageJson('user');
  const dispatch = useDispatch();
  const { bookingIdSuccess } = useSelector(state => state.BookingReducer);
  const [bookingDetail, setBookingDetail] = useState(null);
  const [paymentLink, setPaymentLink] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]); // [{file, url}]
  const [selectedPaymentOption, setSelectedPaymentOption] = useState('Deposit');
  const [depositCustomAmount, setDepositCustomAmount] = useState(0);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('stripe');
  const subDomain = localStorage.getItem('sub-do');
  const domainAd = window.location.hostname.split('.').slice(-2).join('.');

  const canShowSalesActions = useCallback(createdByUserId => {
    if (!user?.id || !createdByUserId) return false;

    // Check if user has SALES role
    const isSalesRole = false;

    // Check if user_id matches created_by_employee_id
    const isCreator = user?.id === createdByUserId;

    return isSalesRole && isCreator;
  }, []);
  // Tính toán deposit amount dựa trên số lượng service không bị reject, có price > 0 và không phải complementary
  const calculateDepositAmount = () => {
    if (bookingDetail?.booking?.service_bookings) {
      const listServiceNotRejected = bookingDetail.booking.service_bookings?.filter(
        item =>
          item.status_request !== 'Rejected' &&
          item?.price &&
          item.price > 0 &&
          item?.is_complementary !== true
      );
      return listServiceNotRejected.length * 100;
    }
    return 0;
  };
  const { notification } = useNotification();
  const handleGetBookingDetail = async () => {
    // if (bookingIdSuccess) {
    const res = await RosterServices.getDetailBooking(bookingIdSuccess);
    setBookingDetail(res);
    setPaymentLink(res?.checkout_url);
    // }
  };
  const success_url = `https://${subDomain}.${domainAd}/payment-booking-success`;
  const cancel_url = `https://${subDomain}.${domainAd}/payment-booking-unsuccess`;

  const caculateDiscountAmount = bookingDetail?.booking.service_bookings?.reduce((acc, item) => {
    if (item.status_request !== 'Rejected') {
      acc += Number(item.discount_amount);
      return acc;
    }
    return acc;
  }, 0);

  const caculateSubtotalAmount = bookingDetail?.booking.service_bookings?.reduce((acc, item) => {
    if (item.status_request !== 'Rejected') {
      acc += Number(item.price);
      return acc;
    }
    return acc;
  }, 0);

  const caculatePaymentHistoryMoney = bookingDetail?.payment_history?.reduce((acc, item) => {
    acc += Number(item.amount);
    return acc;
  }, 0);

  const voucherAmount = bookingDetail?.booking?.voucher_price ?? 0;

  // const isTherapist =
  //   hasRole([ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.SALES]) ||
  //   user_id === bookingDetail?.created_by?.id;
  const isTherapist = false;
  const handlePrintReceipt = async filesArr => {
    try {
      const response = await RosterServices.confirmBookingImage(
        bookingDetail?.booking?.id,
        filesArr
      );
      // Nếu response trả về là mảng url
      if (Array.isArray(response?.data?.photo_payment_receipt)) {
        // Cập nhật selectedFiles với url mới và giữ lại những file cũ không có file object
        setSelectedFiles(prev => {
          const oldFiles = prev.filter(item => !item.file); // Giữ lại những file cũ
          const newFiles = response.data.photo_payment_receipt.map(url => ({ file: null, url }));
          return [...oldFiles, ...newFiles];
        });
      }
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };
  const handleRenderBookingInformation = () => {
    if (bookingDetail) {
      const { booking_code, first_name, last_name, email, phone, service_bookings } =
        bookingDetail.booking;

      // parse address of location
      const address =
        bookingDetail?.location?.address && JSON.parse(bookingDetail?.location?.address);

      // map array service_details to object with key is id
      const serviceDetails = bookingDetail?.service_details?.reduce((acc, item) => {
        acc[item.id] = item;
        return acc;
      }, {});
      // caculate total amount
      const totalAmount = service_bookings.reduce((acc, item) => {
        acc += Number(item.price);
        return acc;
      }, 0);

      const listServiceNotRejected = service_bookings?.filter(
        item =>
          item.status_request !== 'Rejected' && item.price > 0 && item.is_complementary !== true
      );

      return (
        <>
          <Box
            sx={{
              background: 'rgb(246, 140, 70,0.2)',
              padding: '12px',
              borderRadius: '12px',
            }}
          >
            <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'} gap={1}>
              <Box display={'flex'} alignItems={'center'} gap={1}>
                <Typography style={styleBoldText}>{t('booking.bookingAdd.bookingId')}</Typography>
                <Typography style={styleBoldText} color="#F05123">
                  {booking_code}
                </Typography>
              </Box>
              <BadgeStatusRequest
                status={get(bookingDetail, 'booking.service_bookings[0].status_request', '')}
              />
            </Box>
            {isTherapist && (
              <Typography style={styleNormalText} fontStyle={'italic'}>
                {t('booking.bookingAdd.createdBy')} {bookingDetail?.created_by?.name}
              </Typography>
            )}
            <Box mt={1}>
              <Typography style={styleBoldText}>{bookingDetail.location?.name}</Typography>
              <Typography style={styleNormalText}>
                {address?.street},{address?.state}, {address?.city}, {address?.country}
              </Typography>
            </Box>

            <Box mt={1} mb={2}>
              <Typography>
                {t('booking.bookingAdd.customer')}{' '}
                <Typography variant="caption" className="text-lg font-medium">
                  {first_name} {last_name}
                </Typography>
              </Typography>
              {canViewClientInformation && (
                <>
                  {' '}
                  <Typography display={'flex'} alignItems={'center'} gap={1}>
                    <Phone size={11} />
                    {phone}
                  </Typography>
                  <Typography display={'flex'} alignItems={'center'} gap={1}>
                    <Mail size={11} />
                    {email}
                  </Typography>
                </>
              )}
            </Box>
            <Box>
              <Divider sx={{ marginY: 2, bgcolor: '#000', height: 1.5, border: 'none' }} />
              {service_bookings.map((item, index) => {
                // if (item.status_request === "Rejected") return null;
                // caculate duration by from_time and to_time
                const duration = moment(item.to_time).diff(moment(item.from_time), 'minutes');
                return (
                  <Box mb={2} key={index}>
                    <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                      <Box>
                        <Box display={'flex'} alignItems={'center'} gap={1}>
                          <Calendar size={11} />{' '}
                          {item.status_request !== 'Undentified' && item.from_time
                            ? moment(item.from_time).format('ddd DD MMM, hh:mm a')
                            : t('booking.bookingAdd.notScheduled')}{' '}
                          {item.status_request !== 'Undentified' && item.from_time && (
                            <>
                              <Clock size={11} /> {duration} {t('booking.bookingAdd.mins')}
                            </>
                          )}
                        </Box>
                        <Typography style={styleBoldText}>
                          {serviceDetails[item.id]?.service?.name}
                        </Typography>
                        <Typography>
                          {t('booking.addNewBooking.fields.with')}{' '}
                          {serviceDetails[item.id]?.therapist?.name}
                        </Typography>
                      </Box>
                      {canViewClientInformation && (
                        <Box display={'flex'} flexDirection={'row'} alignItems={'center'} gap={1}>
                          {item.discount_amount > 0 && item.status_request !== 'Rejected' && (
                            <Typography className="text-xs italic">-</Typography>
                          )}
                          <Box
                            display={'flex'}
                            flexDirection={'column'}
                            gap={1}
                            alignItems={'flex-end'}
                          >
                            {item.status_request === 'Rejected' ? (
                              <Typography className="text-xs italic">
                                {t('booking.bookingAdd.cancelled')}
                              </Typography>
                            ) : (
                              <Typography>{formatCurrency(item.price)}</Typography>
                            )}
                            {item.discount_amount > 0 && item.status_request !== 'Rejected' && (
                              <Typography className="text-xs italic">
                                {formatCurrency(item.discount_amount)}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      )}
                    </Box>
                  </Box>
                );
              })}
              <Divider sx={{ marginY: 2, bgcolor: '#000', height: 1.5, border: 'none' }} />
              <Box>
                <Box display="flex" justifyContent="space-between">
                  <Typography
                    sx={{
                      ...styleBoldText,
                      fontStyle: 'italic',
                    }}
                  >
                    {t('booking.bookingAdd.subtotal')}
                  </Typography>
                  <Typography
                    sx={{
                      ...styleBoldText,
                      fontStyle: 'italic',
                    }}
                  >
                    {formatCurrency(caculateSubtotalAmount)}
                  </Typography>
                </Box>
                {canViewClientInformation && (
                  <>
                    <Box display="flex" justifyContent="space-between">
                      <Typography
                        sx={{
                          ...styleBoldText,
                          fontStyle: 'italic',
                        }}
                      >
                        {t('booking.bookingAdd.discount')}
                      </Typography>
                      <Typography
                        sx={{
                          ...styleBoldText,
                          fontStyle: 'italic',
                        }}
                      >
                        {formatCurrency(caculateDiscountAmount || 0)}
                      </Typography>
                    </Box>
                    <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                      <Typography>{t('booking.bookingAdd.voucher')}</Typography>
                      <Typography>{formatCurrency(Number(voucherAmount))}</Typography>
                    </Box>
                  </>
                )}
                <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
                  <Typography
                    sx={{
                      ...styleBoldText,
                    }}
                  >
                    {t('booking.bookingAdd.total')}
                  </Typography>
                  <Typography
                    sx={{
                      ...styleBoldText,
                    }}
                  >
                    {formatCurrency(bookingDetail.booking.total_bill)}
                  </Typography>
                </Box>
                <Box display="flex" justifyContent="space-between">
                  <Typography
                    sx={{
                      ...styleBoldText,
                      fontWeight: '600',
                    }}
                  >
                    {t('booking.bookingAdd.remaining')}
                  </Typography>
                  <Typography
                    sx={{
                      ...styleBoldText,
                      fontWeight: '600',
                    }}
                  >
                    {formatCurrency(bookingDetail?.booking?.balance)}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
          {canViewHistory && (
            <Box
              sx={{
                background: '#FDE8DA',
                borderRadius: '12px',
                p: 2,
                my: 2,
                boxShadow: 'none',
                border: 'none',
              }}
            >
              <Typography sx={{ ...styleBoldText, mb: 1 }}>
                {t('booking.bookingAdd.paymentHistory')}
              </Typography>
              <Divider sx={{ mb: 2, bgcolor: '#000', height: 2, border: 'none' }} />
              {(() => {
                let sortedHistory = [];
                if (
                  Array.isArray(bookingDetail.payment_history) &&
                  bookingDetail.payment_history.length > 0
                ) {
                  sortedHistory = [...bookingDetail.payment_history].sort(
                    (a, b) => new Date(a.created_at) - new Date(b.created_at)
                  );
                }
                return (
                  <Box component="table" width="100%" sx={{ borderCollapse: 'collapse' }}>
                    <Box component="thead">
                      <Box component="tr">
                        <Box
                          component="th"
                          align="left"
                          sx={{ fontWeight: 600, fontSize: 14, p: 1, pl: 0 }}
                        >
                          {t('booking.bookingAdd.status')}
                        </Box>
                        <Box
                          component="th"
                          align="left"
                          sx={{ fontWeight: 600, fontSize: 14, p: 1 }}
                        >
                          {t('booking.bookingAdd.paymentMethod')}
                        </Box>
                        <Box
                          component="th"
                          align="right"
                          sx={{ fontWeight: 600, fontSize: 14, p: 1, pr: 0 }}
                        >
                          {t('booking.bookingAdd.amount')}
                        </Box>
                      </Box>
                    </Box>
                    <Box component="tbody">
                      <Box component="tr">
                        <Box component="td" sx={{ p: 1, pl: 0, fontSize: 14 }}>
                          {t('booking.bookingAdd.deposit')}
                        </Box>
                        <Box component="td" sx={{ p: 1, fontSize: 14 }}>
                          {bookingDetail.booking.payment_method === 'pay-at-salon'
                            ? t('booking.serviceBookingDetail.payAtSalon')
                            : bookingDetail.booking.payment_method &&
                              bookingDetail.booking.payment_method.charAt(0).toUpperCase() +
                                bookingDetail.booking.payment_method.slice(1)}
                        </Box>
                        <Box component="td" align="right" sx={{ p: 1, pr: 0, fontSize: 14 }}>
                          {formatCurrency(bookingDetail.booking.deposit_amount || 0)}
                        </Box>
                      </Box>
                      {includes(
                        ['stripePaymentLink', 'stripe', 'stripeAfterpayLink'],
                        bookingDetail.booking.payment_method
                      ) && (
                          <Box component="tr">
                            <Box
                              component="td"
                              align="right"
                              sx={{ p: 1, pr: 0, fontSize: 14 }}
                            ></Box>
                            <Box
                              component="td"
                              align="right"
                              sx={{ p: 1, pr: 0, fontSize: 14 }}
                            ></Box>
                            <Box component="td" sx={{ fontSize: 12, textAlign: 'right' }}>
                              Fee:{formatCurrency(bookingDetail.booking.fee_amount)}
                            </Box>
                          </Box>
                        )}
                      {sortedHistory.map((item, idx) => (
                        <Box component="tr" key={idx}>
                          <Box component="td" sx={{ p: 1, pl: 0, fontSize: 14 }}>
                            {t('booking.bookingAdd.payFull')}
                          </Box>
                          <Box component="td" sx={{ p: 1, fontSize: 14 }}>
                            {item.method === 'pay-at-salon'
                              ? t('booking.serviceBookingDetail.payAtSalon')
                              : item.method.charAt(0).toUpperCase() + item.method.slice(1)}
                          </Box>
                          <Box component="td" align="right" sx={{ p: 1, pr: 0, fontSize: 14 }}>
                            {formatCurrency(Number(item.amount))}
                          </Box>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                );
              })()}
            </Box>
          )}

          {get(bookingDetail, 'booking.service_bookings[0].status_request', '') ===
            'WaitingPayment' && (
              <Box>
                <Typography fontSize={18} fontWeight={600} my={2}>
                  {t('booking.bookingAdd.selectPaymentOption')}
                </Typography>
                <FormControl
                  sx={{
                    width: '100%',
                  }}
                >
                  <RadioGroup
                    aria-labelledby="demo-radio-buttons-group-label"
                    name="radio-buttons-group"
                    value={selectedPaymentOption}
                    onChange={e => {
                      setSelectedPaymentOption(e.target.value);
                    }}
                  >
                    {[
                      {
                        title: t('booking.bookingAdd.deposit'),
                        subTitle: t('booking.bookingAdd.depositMinPerService'),
                        value: 'Deposit',
                      },
                      {
                        title: t('booking.bookingAdd.payFull'),
                        subTitle: t('booking.bookingAdd.payOnce'),
                        value: 'Pay full',
                      },
                    ].map((item, index) => {
                      return (
                        <FormControlLabel
                          key={index}
                          sx={{
                            '& .MuiFormControlLabel-label': {
                              flex: 1,
                            },
                          }}
                          value={item.value}
                          control={<Radio />}
                          label={
                            item.value === 'Deposit' ? (
                              <Box
                                display={'flex'}
                                justifyContent={'space-between'}
                                alignItems={'center'}
                              >
                                <Typography>{t('booking.bookingAdd.deposit')}</Typography>
                                <Box>
                                  <TextField
                                    type="number"
                                    disabled={true}
                                    value={calculateDepositAmount()}
                                    onChange={e => {
                                      // TextField disabled nên không cần xử lý onChange
                                    }}
                                  />
                                </Box>
                              </Box>
                            ) : (
                              <Box
                                display={'flex'}
                                justifyContent={'space-between'}
                                alignItems={'center'}
                              >
                                <Box>
                                  <Typography fontSize={16} fontWeight={600}>
                                    {item.title}
                                  </Typography>
                                  <Typography fontFamily={11} fontWeight={400} fontStyle={'italic'}>
                                    {item.subTitle}
                                  </Typography>
                                </Box>
                                <Box>
                                  <Typography fontSize={16} fontWeight={600}>
                                    $
                                    {item.title === 'Deposit'
                                      ? listServiceNotRejected.length * 100
                                      : caculateSubtotalAmount - caculateDiscountAmount}
                                  </Typography>
                                </Box>
                              </Box>
                            )
                          }
                        />
                      );
                    })}
                  </RadioGroup>
                </FormControl>
                <FormControl sx={{ width: '100%' }}>
                  <Typography fontSize={18} fontWeight={600} my={2}>
                    {t('booking.bookingAdd.selectPaymentMethod')}
                  </Typography>
                  <RadioGroup
                    aria-labelledby="demo-radio-buttons-group-label"
                    name="radio-buttons-group"
                    value={selectedPaymentMethod}
                    onChange={e => {
                      setSelectedPaymentMethod(e.target.value);
                    }}
                  >
                    <FormControlLabel
                      sx={{
                        '& .MuiFormControlLabel-label': {
                          flex: 1,
                        },
                      }}
                      value={'stripe'}
                      control={<Radio />}
                      label={t('booking.bookingAdd.stripe')}
                    />
                    <FormControlLabel
                      sx={{
                        '& .MuiFormControlLabel-label': {
                          flex: 1,
                        },
                      }}
                      value={'afterPayment'}
                      control={<Radio />}
                      label={t('booking.bookingAdd.afterPayment')}
                    />
                  </RadioGroup>
                </FormControl>
                {/* <button
                onClick={async () => {
                  // lấy ra độ dài của service_bookings mà không có phần tử bị reject
                  const amountData =
                    selectedPaymentOption === 'Deposit'
                      ? listServiceNotRejected.length * 100
                      : bookingDetail.booking.total_bill;
                  const paymentMethod = get(bookingDetail, 'booking.payment_method', '');

                  if (eq(paymentMethod, 'stripePaymentLink')) {
                    const res = await BookingServices.resendPaymentLink(
                      bookingIdSuccess,
                      amountData
                    );
                    setPaymentLink(res);
                    handleGetBookingDetail();
                  } else {
                    // TODO: handle payment method not stripePaymentLink
                    const res = await BookingServices.resendPaymentLinkAfterPayment(
                      bookingIdSuccess,
                      amountData
                    );
                    if (res) {
                      setPaymentLink(res);
                      handleGetBookingDetail();
                    }
                  }
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  textDecoration: 'underline',
                  color: '#F05123',
                  margin: '10px 0 15px 0',
                  padding: '0px',
                }}
              >
                Resend a payment link
              </button> */}
                <Button
                  sx={{
                    flex: 1,
                    padding: '16px',
                    borderRadius: '10px',
                    height: '48px',
                    border: '2px solid #F05123',
                    color: '#F05123',
                    fontWeight: 600,
                    fontSize: '16px',
                    '&:hover': {
                      backgroundColor: '#F05123',
                      color: 'white',
                      border: '2px solid #F05123',
                    },
                    my: 2,
                  }}
                  variant="outlined"
                  onClick={async () => {
                    const amount =
                      selectedPaymentOption === 'Deposit'
                        ? depositCustomAmount * 1
                        : caculateSubtotalAmount - caculateDiscountAmount;
                    if (selectedPaymentMethod === 'stripe') {
                      const res = await BookingServices.resendPaymentLink(
                        bookingIdSuccess,
                        amount,
                        success_url,
                        cancel_url
                      );
                      setPaymentLink(res);
                    } else {
                      const res = await BookingServices.resendPaymentLinkAfterPayment(
                        bookingIdSuccess,
                        amount,
                        success_url,
                        cancel_url
                      );
                      setPaymentLink(res);
                    }
                  }}
                >
                  {t('booking.bookingAdd.getResentPaymentLink')}
                </Button>
                <Input
                  readOnly
                  value={paymentLink}
                  sx={{
                    width: '100%',
                    padding: '5px 12px',
                    borderRadius: '10px',
                    border: '1px solid #D1D1D6',
                    '&:before': {
                      borderBottom: 'none',
                    },
                  }}
                />
              </Box>
            )}
        </>
      );
    }
  };

  useEffect(() => {
    handleGetBookingDetail();
  }, [bookingIdSuccess]);

  // Cập nhật deposit amount khi booking detail thay đổi
  useEffect(() => {
    if (bookingDetail) {
      setDepositCustomAmount(calculateDepositAmount());
    }
  }, [bookingDetail]);

  useEffect(() => {
    if (selectedFiles.length) {
      // Chỉ upload những file mới (có file object)
      const newFiles = selectedFiles.filter(item => item.file);
      if (newFiles.length > 0) {
        handlePrintReceipt(newFiles);
      }
    }
  }, [selectedFiles]);

  useEffect(() => {
    if (bookingDetail?.booking?.photo_payment_receipt) {
      let receipt = bookingDetail.booking.photo_payment_receipt;
      // Nếu là string JSON, parse ra mảng
      if (typeof receipt === 'string') {
        try {
          const parsed = JSON.parse(receipt);
          if (Array.isArray(parsed)) {
            receipt = parsed;
          } else {
            receipt = [receipt];
          }
        } catch {
          // Nếu không parse được, coi như 1 url string
          receipt = [receipt];
        }
      }
      if (Array.isArray(receipt)) {
        setSelectedFiles(receipt.map(url => ({ file: null, url })));
      }
    }
  }, [bookingDetail]);

  const handleImageClick = idx => {
    dispatch(
      openImageModal({
        imageUrls: JSON.parse(bookingDetail?.booking?.photos_sale).map(f => f),
        currentIndex: idx,
        title: 'Images sale note',
      })
    );
  };

  return (
    <Box p={2}>
      <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
        <IconButton
          onClick={() => {
            if (handleClose) {
              handleClose();
            } else {
              setTabIndex(previousTab || 0);
            }
          }}
        >
          <ArrowLeft />
        </IconButton>
        {canEdit && (
          <IconButton
            onClick={() => {
              setTabIndex(7);
            }}
          >
            <Edit2 />
          </IconButton>
        )}
      </Box>
      <Box mb={1}>
        <Typography fontSize={22} fontWeight={600} textAlign={'center'}>
          {t('booking.bookingAdd.title')}
        </Typography>
      </Box>

      {/* booking information  */}
      {bookingDetail && handleRenderBookingInformation()}
      {canViewHistory && (
        <Button
          variant="outlined"
          size="small"
          onClick={onViewHistory}
          startIcon={<FileText size={16} />}
          sx={{
            color: '#F05123',
            textTransform: 'none',
            borderRadius: '10px',
            border: '1px solid #F05123',
            fontSize: '12px',
            fontWeight: 400,
            padding: '4px 12px',
            '&:hover': {
              backgroundColor: 'white',
              color: '#F05123',
              border: '1px solid #F05123',
            },
          }}
        >
          {t('booking.bookingAdd.viewLogs')}
        </Button>
      )}
      {/* notes  */}

      <Box my={2}>
        {!bookingDetail?.booking?.consentform_links && canViewConsentForm && !isVND && (
          <CopyableInput
            value={`https://${subDomain}.${domainAd}/consent-form/${bookingDetail?.booking.id}`}
            label={t('booking.bookingAdd.consentFormLink')}
          />
        )}
        {bookingDetail?.booking?.consentform_links?.length > 0 && canViewConsentForm && !isVND && (
          <DropdownConsentForm consentFormLinks={bookingDetail?.booking?.consentform_links} />
        )}
        <Typography fontSize={16} fontWeight={600} mb={1}>
          {t('booking.bookingAdd.notes')}
        </Typography>
        <Box sx={{ position: 'relative' }}>
          <TextField
            value={bookingDetail?.booking?.booking_note || ''}
            placeholder={t('booking.bookingAdd.notesPlaceholder')}
            sx={{
              borderRadius: '10px',
              width: '100%',
              minHeight: '76px',
              '& .MuiOutlinedInput-root': {
                borderRadius: '10px',
              },
              '& .MuiInputBase-input': {
                height: '76px',
              },
            }}
          />
          <IconButton
            // onClick={onDelete}
            sx={{
              position: 'absolute',
              top: 5,
              right: 5,
              borderRadius: '50%',
              color: 'black',
              width: 40,
              height: 40,
            }}
          >
            <Edit fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* link payment  */}

      {bookingDetail?.booking?.photos_sale && (
        <Box sx={{ padding: '0 12px', mb: 2 }}>
          <Box display="flex" alignItems="center" gap="12px" width="100%">
            <Typography fontSize={16} fontWeight={600}>
              {t('booking.bookingAdd.imagesSaleNote')}
            </Typography>
          </Box>
          {/* Preview ảnh */}
          <Box display="flex" alignItems="center" gap={1} ml={2}>
            {JSON.parse(bookingDetail?.booking?.photos_sale)
              .slice(0, 3)
              .map((img, idx) => {
                return (
                  <Box
                    sx={{
                      width: '100px',
                      height: '80px',
                    }}
                    key={`${img}`}
                    position="relative"
                    width={'max-content'}
                    onClick={() => {
                      handleImageClick(idx);
                    }}
                  >
                    <img
                      src={img}
                      alt={`upload-${idx}`}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        cursor: 'pointer',
                        borderRadius: '10px',
                      }}
                    />
                  </Box>
                );
              })}
            {JSON.parse(bookingDetail?.booking?.photos_sale) &&
              JSON.parse(bookingDetail?.booking?.photos_sale).length > 3 && (
                <Box
                  sx={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '10px',
                    border: '2px solid orange',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#f5f5f5',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: 20,
                    position: 'relative',
                  }}
                  onClick={() => handleImageClick(3)}
                  tabIndex={0}
                >
                  +{JSON.parse(bookingDetail?.booking?.photos_sale).length - 3}
                </Box>
              )}
          </Box>
        </Box>
      )}

      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        sx={{ padding: '0 12px', mb: 2 }}
      >
        <Box display="flex" alignItems="center" gap="12px" width="100%">
          <ImageUploadField
            label={t('booking.bookingAdd.paymentReceipt')}
            files={selectedFiles}
            onChange={setSelectedFiles}
            cameraTitle={t('booking.bookingAdd.takePhotoReceipt')}
          />
        </Box>
      </Box>
      {canShowSalesActions(bookingDetail?.created_by?.id) &&
        get(bookingDetail, 'booking.payment_method') !== 'card' ? (
        <Box mt={2} display={'flex'} gap={2}>
          <Button
            sx={{
              flex: 1,
              padding: '16px',
              borderRadius: '10px',
              height: '48px',
              border: '2px solid #F05123',
              color: '#F05123',
              fontWeight: 600,
              fontSize: '16px',
              '&:hover': {
                backgroundColor: '#F05123',
                color: 'white',
                border: '2px solid #F05123',
              },
            }}
            variant="outlined"
            onClick={() => {
              // if (checkPastDateAndNotify(bookingDetail.booking.appointment_time, notification)) {
              //   return;
              // }
            }}
          >
            {t('booking.bookingAdd.copyLink')}
          </Button>
          <Button
            sx={{
              flex: 1,
              padding: '16px',
              borderRadius: '10px',
              height: '48px',
              background: '#F05123',
              color: 'white',
              fontWeight: 600,
              fontSize: '16px',
              '&:hover': {
                backgroundColor: '#F05123',
                color: 'white',
                border: '2px solid #F05123',
              },
            }}
            variant="contained"
            onClick={() => {
              // if (checkPastDateAndNotify(bookingDetail.booking.appointment_time, notification)) {
              //   return;
              // }
            }}
          >
            {t('booking.bookingAdd.sendToEmail')}
          </Button>
        </Box>
      ) : (
        <Box mt={2} display={'flex'} gap={2}>
          <Button
            sx={{
              flex: 1,
              padding: '16px',
              borderRadius: '10px',
              height: '48px',
              border: '2px solid #F05123',
              color: '#F05123',
              fontWeight: 600,
              fontSize: '16px',
              '&:hover': {
                backgroundColor: '#F05123',
                color: 'white',
                border: '2px solid #F05123',
              },
            }}
            variant="outlined"
            onClick={() => {
              // if (checkPastDateAndNotify(bookingDetail.booking.appointment_time, notification)) {
              //   return;
              // }
            }}
          >
            {t('booking.bookingAdd.printReceipt')}
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default BookingAdd;
