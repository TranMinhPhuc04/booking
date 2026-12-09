import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, IconButton, Divider, Avatar, TextField, Chip } from '@mui/material';
import { Check, X, Download, Trash2 } from 'feather-icons-react';
import {
  ButtonContainer,
  CustomButton,
  primaryTypographyStyle,
} from '../ModalAddInstantBooking/style';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { EditIcon } from '../../Icons';
import { Camera } from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import { closeModalBooking } from '../../../store/reducers/therapistBooking.reducer';
import { useSelector } from 'react-redux';
import { useDispatch } from 'react-redux';
import moment from 'moment';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import LocalPhoneOutlinedIcon from '@mui/icons-material/LocalPhoneOutlined';
import { RosterServices } from '../../../services';
import { STATUS_OPTIONS } from '../../../constants/statusBooking';
import { get } from 'lodash';
import { setBookingDetail } from '../../../store/reducers/booking.reducer';

const BookingSuccesfulContent = ({ type }) => {
  const { bookingDetail } = useSelector(state => state.TherapistBookingReducer);
  const { bookingIdSuccess } = useSelector(state => state.BookingReducer);
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [localBookingDetail, setLocalBookingDetail] = useState(null);

  const handleGetBookingDetail = async () => {
    if (bookingIdSuccess) {
      const res = await RosterServices.getDetailBooking(bookingIdSuccess);
      setLocalBookingDetail(res);
      dispatch(setBookingDetail(res));
    }
  };

  const handleImageUpload = event => {
    const file = event.target.files[0];
    if (file) {
      // Lưu file vào state
      setSelectedFile(file);

      // Tạo preview URL để hiển thị
      const previewUrl = URL.createObjectURL(file);
      setPreviewUrl(previewUrl);
    }
  };

  useEffect(() => {
    handleGetBookingDetail();
  }, [bookingIdSuccess]);

  useEffect(() => {
    if (localBookingDetail?.booking?.photo_payment_receipt) {
      // Kiểm tra xem URL có phải là URL đầy đủ không
      const photoUrl = localBookingDetail.booking.photo_payment_receipt;
      if (photoUrl.startsWith('http')) {
        setPreviewUrl(photoUrl);
      } else {
        // Nếu không phải URL đầy đủ, thêm domain vào
        setPreviewUrl(`${process.env.REACT_APP_API_URL}${photoUrl}`);
      }
    } else {
      // Reset previewUrl khi không có ảnh
      setPreviewUrl(null);
    }
  }, [localBookingDetail?.booking?.id, localBookingDetail?.booking?.photo_payment_receipt]);

  const handlePrintReceipt = async () => {
    if (selectedFile) {
      try {
        const formData = new FormData();
        formData.append('_method', 'PUT');
        formData.append('photo_payment_receipt', selectedFile);

        const response = await RosterServices.confirmBookingImage(
          localBookingDetail?.booking?.id,
          formData
        );

        if (response) {
          // Cập nhật previewUrl sau khi upload thành công
          const previewUrl = URL.createObjectURL(selectedFile);
          setPreviewUrl(previewUrl);
          handleModalClose();
        }
      } catch (error) {
        console.error('Upload failed:', error);
      }
    }
  };

  const formatPaymentDetails = paymentDetails => {
    if (!paymentDetails || !Array.isArray(paymentDetails)) return '';

    return paymentDetails
      .map(payment => {
        const method = payment.method.charAt(0).toUpperCase() + payment.method.slice(1);
        return `${method} $${payment.amount}`;
      })
      .join('; ');
  };

  const handleModalClose = () => {
    dispatch(closeModalBooking(type));
  };

  const booking = localBookingDetail?.booking;
  const location = localBookingDetail?.location;
  const service_details = localBookingDetail?.service_details;

  const address = location?.address ? JSON.parse(location?.address) : {};

  return (
    <>
      <Box
        key={`${localBookingDetail?.booking?.id}-${Date.now()}`}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          overflowY: 'auto',
          padding: 2,
        }}
      >
        {/* Close Button */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            width: '100%',
            alignItems: 'center',
          }}
        >
          <IconButton
            aria-label="Close"
            sx={{
              width: '30px',
              height: '30px',
              background: 'rgba(118, 118, 128, 0.12)',
              borderRadius: '50%',
            }}
            onClick={handleModalClose}
            size="small"
          >
            <X size={30} />
          </IconButton>
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            padding: '16px 0',
            gap: 2,
          }}
        >
          {/* Header */}
          <Box display="flex" alignItems="center" justifyContent="center">
            <Typography sx={primaryTypographyStyle}>
              {booking?.status === 'Confirmed' ? 'Booking Confirmed' : 'Booking Added'}
            </Typography>
          </Box>

          {/* Booking Info */}
          <Box
            sx={{
              display: 'flex',
              width: '100%',
              padding: '12px 12px',
              flexDirection: 'column',
              border: '1px solid #D4D4D4',
              gap: '24px',
              borderRadius: '12px',
              background: 'rgba(246, 139, 70, 0.2)',
            }}
          >
            <Box display={'flex'} gap={2} flexDirection="column">
              <Box display="flex" alignItems="flex-start" gap={1.5} justifyContent="space-between">
                <Box display={'flex'} gap="6px" flexDirection={'column'} alignItems={'flex-start'}>
                  <Typography fontSize={14} fontWeight={600}>
                    Booking ID <span style={{ color: '#F36F40' }}>#{booking?.booking_code}</span>
                  </Typography>
                  <Typography fontSize={12} fontStyle={'italic'} color="black">
                    created by {service_details?.[0].therapist?.first_name}&nbsp;
                    {service_details?.[0].therapist?.last_name}
                  </Typography>
                </Box>
                {/* <Box
                  sx={{
                    width: '20px',
                    height: '20px',
                    background: 'rgba(197, 254, 26, 1)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Check size={12} color="rgba(98, 76, 27, 1)" />
                </Box> */}
                <ChipStatus status={get(booking, 'status_request', '').toUpperCase()} />
              </Box>
              <Box display={'flex'} gap="6px" flexDirection={'column'}>
                <Typography fontSize={14} fontWeight={600}>
                  {location?.name}
                </Typography>
                <Typography fontSize={12} color="black">
                  {address.street},{address.state}, {address.city}, {address.country}
                </Typography>
              </Box>
              <Box display={'flex'} gap="6px" flexDirection={'column'}>
                <Box display={'flex'} gap="4px" alignItems={'center'}>
                  <Typography fontSize={12} fontStyle={'italic'}>
                    Customer:
                  </Typography>
                  <Typography fontWeight={600}>
                    {booking?.first_name} {booking?.last_name}
                  </Typography>
                  {/* <Chip
                    label="vip"
                    color="warning"
                    sx={{
                      width: '30px',
                      height: '10px',
                      fontSize: '10px',
                      '.MuiChip-label': { padding: '0px', textAlign: 'center' },
                    }}
                  /> */}
                </Box>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center', // căn giữa chiều dọc
                    gap: '12px',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <LocalPhoneOutlinedIcon fontSize="small" />
                    {booking?.phone}
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <MailOutlineIcon fontSize="small" />
                    {booking?.email}
                  </Box>
                </Box>
              </Box>
            </Box>

            <Box display={'flex'} flexDirection={'column'} gap={1.5}>
              <Typography fontSize={14} fontWeight={600}>
                Services
              </Typography>
              {service_details?.map(item => {
                const { service, therapist } = item;
                return (
                  <Box
                    key={service?.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      alignContent: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    {/* Date and Time */}
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: '8px',
                        justifyContent: 'center',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px 4px',
                        }}
                      >
                        <CalendarTodayIcon sx={{ fontSize: '12px' }} />
                        <Typography>
                          {moment(service?.from_time).format('DD/MM/YYYY HH:mm')}
                        </Typography>
                        <AccessTimeIcon sx={{ fontSize: '12px' }} />
                        <Typography>{service?.duration}m</Typography>
                      </Box>
                      <Typography fontSize={13}>{service?.name}</Typography>
                      <Typography fontSize={12} color="text.secondary">
                        with {therapist?.first_name} {therapist?.last_name}
                      </Typography>
                    </Box>
                    <Typography>${service?.price}</Typography>
                  </Box>
                );
              })}
            </Box>

            {/* Total/Remaining */}
            <Box display="flex" flexDirection="column" gap={1.5}>
              <Box display="flex" justifyContent="space-between">
                <Typography color="#6D6D6D">Total Amount</Typography>
                <Typography color="#6D6D6D" fontWeight={600}>
                  ${booking?.deposit_amount}
                </Typography>
              </Box>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography color="#6D6D6D">
                  Pay full
                  <br />
                  <Typography fontSize={12} color="#6D6D6D">
                    {/* (Cash $500; Card $300) */}
                    {formatPaymentDetails(booking?.payment_detail)}
                  </Typography>
                </Typography>
                <Typography color="#6D6D6D" fontWeight={600}>
                  ${booking?.deposit_amount}
                </Typography>
              </Box>
              <Box display="flex" justifyContent="space-between">
                <Typography fontWeight={600}>Remaining</Typography>
                <Typography fontWeight={600}>$0.00</Typography>
              </Box>
            </Box>
          </Box>

          {/* Notes */}
          <Typography fontSize={16} fontWeight={600}>
            Notes
          </Typography>
          <Box>
            <Box position="relative">
              <TextField
                value={booking?.booking_note}
                variant="outlined"
                fullWidth
                multiline
                rows={3}
                sx={{
                  '&.MuiTextField-root input': {
                    padding: '12px',
                    verticalAlign: 'top',
                  },
                }}
              />
              <EditIcon sx={{ position: 'absolute', right: 12, top: 12 }} />
            </Box>
          </Box>

          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            sx={{ padding: '0 12px' }}
          >
            <Typography fontSize={16} fontWeight={600}>
              Payment receipt
            </Typography>
            <Box display="flex" alignItems="center" gap="12px">
              <IconButton color="primary">
                <Download size={24} color="#F36F40" />
              </IconButton>
              <Box>
                <IconButton onClick={() => fileInputRef.current.click()} color="error">
                  <Camera size={24} color="#F36F40" />
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/*"
                    style={{ display: 'none' }}
                  />
                </IconButton>
              </Box>
            </Box>
          </Box>

          <Box sx={{ padding: '0 12px' }}>
            <Box sx={{ padding: '0 12px' }}>
              {previewUrl && (
                <Box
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
                    src={previewUrl}
                    sx={{ width: '100%', height: '100%' }}
                  />

                  <IconButton
                    // onClick={onDelete}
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
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
      <Divider />
      <ButtonContainer>
        <CustomButton
          variant="outlined"
          onClick={handlePrintReceipt}
          fullWidth
          sx={{
            backgroundColor: 'inherit',
            color: 'black',
            border: '2px solid #F05123',
            py: 1.5,
            borderRadius: 2,
            '&:hover': {
              backgroundColor: '#F05123',
              color: 'white',
              border: '2px solid #F05123',
            },
          }}
        >
          <Typography fontSize={16} fontWeight={600}>
            Print Receipt
          </Typography>
        </CustomButton>
      </ButtonContainer>
    </>
  );
};

const ChipStatus = ({ status }) => {
  const option = STATUS_OPTIONS[status];

  if (!option) return null;
  return (
    <Chip
      icon={option?.icon}
      label={option?.label}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1.5,
        backgroundColor: option?.color,
        color: '#fff',
        padding: '0px',
        fontWeight: 600,
      }}
      size="small"
    />
  );
};

export default BookingSuccesfulContent;
