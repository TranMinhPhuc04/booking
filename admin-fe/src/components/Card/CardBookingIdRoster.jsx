import {
  Box,
  Button,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider,
} from '@mui/material';
import React from 'react';
import { useDispatch } from 'react-redux';
import BadgeStatusRequest from '../Badge/BadgeStatusRequest';
import { Calendar, Clock } from 'feather-icons-react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import moment from 'moment';
import { getServiceBookingId } from '../../store/reducers/serviceBooking.reducer';
import formatCurrency from '../../utils/formatCurrency';
import { get, isNil, includes } from 'lodash';
import { styleBoldText } from '../BookingAdd/BookingAdd';
import { usePermissions } from '../../context/PermissionContext';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

const CardBookingIdRoster = ({
  getBookingIdSuccess,
  setTabIndex,
  service_bookings,
  serviceBookingDetail,
  booking_code,
  bookingData,
  bookingId,
}) => {
  const { t } = useTranslation('global');
  const { canView } = usePermissions();
  const canViewHistory = canView('booking', 'payment_history');
  const { userProfile } = useSelector(state => state.UserReducer);
  const dispatch = useDispatch();
  function caculateTotalMinutes(fromTime, toTime) {
    const from = moment(fromTime, 'YYYY-MM-DD HH:mm:ss');
    const to = moment(toTime, 'YYYY-MM-DD HH:mm:ss');
    const totalMinutes = to.diff(from, 'minutes');
    return totalMinutes;
  }

  // map service_booking và service_details lại thành một dựa trên id
  const newServiceBooking = service_bookings.map(item => {
    const serviceDetail = service_bookings.find(service => service.id === item.id);
    return {
      ...item,
      ...serviceDetail,
    };
  });

  const caculateDiscountAmount = bookingData?.booking.service_bookings?.reduce((acc, item) => {
    if (item.status_request !== 'Rejected') {
      acc += Number(item.discount_amount);
      return acc;
    }
    return acc;
  }, 0);

  const caculateSubtotalAmount = bookingData?.booking.service_bookings?.reduce((acc, item) => {
    if (item.status_request !== 'Rejected') {
      acc += Number(item.price);
      return acc;
    }
    return acc;
  }, 0);
  const caculatePaymentHistoryMoney = bookingData?.payment_history?.reduce((acc, item) => {
    acc += Number(item.amount);
    return acc;
  }, 0);

  const voucherAmount = bookingData?.booking?.voucher_price ?? 0;

  const couponTotalAmount = bookingData.coupons
    .filter(coupon => coupon?.is_available && !coupon?.is_used)
    .reduce((sum, coupon) => sum + Number(coupon?.amount || 0), 0);

  return (
    <Box mx={1} my={2}>
      <Accordion
        sx={{
          background: 'rgb(246, 139, 70,0.2)',
          borderRadius: '12px',
          border: '1px solid #D4D4D4',
          boxShadow: 'none',
          '&:before': {
            display: 'none',
          },
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMoreIcon />}
          sx={{
            padding: '8px 16px',
            '& .MuiAccordionSummary-content': {
              flexDirection: 'column',
              alignItems: 'flex-start',
            },
          }}
        >
          <Typography fontSize={14} fontWeight={600}>
            {t('booking.bookingAdd.bookingId')}:{' '}
            <Typography
              color="#F05123"
              fontWeight={600}
              display={'inline'}
              sx={{
                '&:hover': {
                  textDecoration: 'underline',
                  cursor: 'pointer',
                },
              }}
              onClick={e => {
                e.stopPropagation();
                dispatch(getBookingIdSuccess(bookingId));
                setTabIndex(3);
              }}
            >
              {booking_code}
            </Typography>
          </Typography>
          <Typography fontSize={12} fontWeight={400} fontStyle={'italic'}>
            {t('booking.bookingAdd.createdBy')}{' '}
            {isNil(bookingData?.created_by?.name)
              ? t('booking.serviceBookingDetail.customer')
              : bookingData?.created_by?.name}
          </Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ padding: '0 16px 16px 16px' }}>
          <Typography mb={2} variant="h4" fontSize={14} fontWeight={600}>
            {service_bookings?.length - 1}{' '}
            {t('booking.serviceBookingDetail.moreServicesInSameBooking')}
          </Typography>
          {newServiceBooking
            ?.filter(item => item.id !== serviceBookingDetail.id)
            .filter(item => true)
            .map((item, index) => {
              const isCancel = item.status_request === 'Rejected';
              return (
                <>
                  <Box
                    sx={{
                      backgroundColor: isCancel ? '#D1D1D6' : '#D9C3FF',
                      borderLeftWidth: '3px',
                      borderLeftStyle: 'solid',
                      borderLeftColor: !isCancel ? '#624C1B' : '#DA1E28',
                      padding: '8px 6px 12px 12px',
                      position: 'relative',
                      minHeight: '85px',
                    }}
                    mb={2}
                  >
                    <Box position={'absolute'} top={5} right={5}>
                      {<BadgeStatusRequest status={item.status_request} />}
                    </Box>
                    <Box position={'absolute'} bottom={5} right={5}>
                      {get(userProfile, 'id') === item.therapist_id && (
                        <Button
                          variant="contained"
                          sx={{
                            minWidth: '35px',
                            background: '#F36F40',
                            fontWeight: '600',
                            fontSize: '14px',
                            borderRadius: '10px',
                            color: 'white',
                          }}
                          onClick={() => {
                            dispatch(getServiceBookingId(item.id));
                          }}
                        >
                          {t('booking.serviceBookingDetail.view')}
                        </Button>
                      )}
                    </Box>

                    {item.status_request !== 'Undentified' && (
                      <Box display={'flex'} gap={1} alignItems={'center'}>
                        <Typography
                          color="#000000"
                          variant="body1"
                          fontWeight={'500'}
                          fontSize={12}
                          display={'flex'}
                          alignItems={'center'}
                          gap={0.5}
                        >
                          <Calendar size={11} /> {moment(item.from_time).format('hh:mma')} -{' '}
                          {moment(item.to_time).format('hh:mma')}
                        </Typography>
                        <Typography
                          color="#000000"
                          variant="body1"
                          fontWeight={'500'}
                          fontSize={12}
                          display={'flex'}
                          alignItems={'center'}
                          gap={0.5}
                        >
                          {/* lấy thời gian from_time và to_time từ selectedEvent trỏ vào service_bookings */}
                          <Clock size={11} />
                          {caculateTotalMinutes(item.from_time, item.to_time)}m
                          {/* {formatServiceTime(listFirstTherapist)} */}
                        </Typography>
                      </Box>
                    )}
                    <Typography variant="body1" fontSize={11}>
                      {item.service_name}
                    </Typography>
                    <Typography variant="body1" fontWeight={'bold'}>
                      {formatCurrency(Number(item.subtotal_after_discount))}
                    </Typography>
                  </Box>
                </>
              );
            })}
          <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
            <Typography fontSize={14} fontWeight={400}>
              {t('booking.bookingAdd.subtotal')}
            </Typography>
            <Typography fontSize={14} fontWeight={400}>
              {formatCurrency(Number(caculateSubtotalAmount))}
            </Typography>
          </Box>
          <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
            <Typography fontSize={14} fontWeight={400}>
              {t('booking.bookingAdd.discount')}
            </Typography>
            <Typography fontSize={14} fontWeight={400}>
              {formatCurrency(Number(caculateDiscountAmount))}
            </Typography>
          </Box>
          <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
            <Typography fontSize={14} fontWeight={400}>
              {t('booking.bookingAdd.voucher')}
            </Typography>
            <Typography fontSize={14} fontWeight={400}>
              {formatCurrency(Number(voucherAmount))}
            </Typography>
          </Box>
          <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
            <Typography fontSize={14} fontWeight={400}>
              {t('booking.bookingAdd.total')}
            </Typography>
            <Typography fontSize={14} fontWeight={400}>
              {formatCurrency(Number(bookingData?.booking?.total_bill))}
            </Typography>
          </Box>

          <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
            <Typography fontSize={14} fontWeight={600}>
              {t('booking.bookingAdd.remaining')}:
            </Typography>
            <Typography fontSize={14} fontWeight={600}>
              {formatCurrency(Number(bookingData?.booking?.balance))}
            </Typography>
          </Box>

          <Box display={'flex'} justifyContent={'space-between'} alignItems={'center'}>
            <Typography fontSize={14} fontWeight={600}>
              {t('booking.serviceBookingDetail.coupon')}
            </Typography>
            <Typography fontSize={14} fontWeight={600}>
              {formatCurrency(Number(couponTotalAmount))}
            </Typography>
          </Box>

          {canViewHistory && (
            <Box
              sx={{
                background: '#FDE8DA',
                borderRadius: '12px',
                p: 2,
                my: 2,
                boxShadow: 'none',
                border: '1px solid #000000',
              }}
            >
              <Typography sx={{ ...styleBoldText, mb: 1 }}>
                {t('booking.bookingAdd.paymentHistory')}
              </Typography>
              <Divider sx={{ mb: 2, bgcolor: '#000', height: 2, border: 'none' }} />
              {(() => {
                let sortedHistory = [];
                if (
                  Array.isArray(bookingData.payment_history) &&
                  bookingData.payment_history.length > 0
                ) {
                  sortedHistory = [...bookingData.payment_history].sort(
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
                          {bookingData?.booking?.payment_method === 'pay-at-salon'
                            ? t('booking.serviceBookingDetail.payAtSalon')
                            : bookingData?.booking?.payment_method &&
                              bookingData?.booking?.payment_method.charAt(0).toUpperCase() +
                                bookingData?.booking?.payment_method.slice(1)}
                        </Box>
                        <Box component="td" align="right" sx={{ p: 1, pr: 0, fontSize: 14 }}>
                          {formatCurrency(bookingData?.booking?.deposit_amount || 0)}
                        </Box>
                      </Box>
                      {includes(
                        ['stripePaymentLink', 'stripe', 'stripeAfterpayLink'],
                        bookingData?.booking?.payment_method
                      ) && (
                        <Box component="tr">
                          <Box component="td"></Box>
                          <Box component="td"></Box>
                          <Box component="td" align="right" sx={{ p: 1, pr: 0, fontSize: 12 }}>
                            Fee: {formatCurrency(Number(bookingData?.booking?.fee_amount))}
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
        </AccordionDetails>
      </Accordion>
    </Box>
  );
};

export default CardBookingIdRoster;
