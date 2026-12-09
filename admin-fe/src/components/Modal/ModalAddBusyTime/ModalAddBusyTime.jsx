import {
  Box,
  Modal,
  Typography,
  IconButton,
  TextField,
  Checkbox,
  FormControlLabel,
  Menu,
  MenuItem,
} from '@mui/material';
import React, { useMemo, useState } from 'react';
import ButtonCustom from '../../Button/ButtonCustom';
import { useLocation } from '../../../context/LocationContext';
import { useSelector } from 'react-redux';
import moment from 'moment';
import SelectSingle from '../../Select/SelectSingle';
import { useFormik } from 'formik';
import { CalendarServies } from '../../../services/Calendar.services';
import { useNotification } from '../../../context/NotificationContext';

// Icons
const MarkerPinIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M10 10.8333C11.3807 10.8333 12.5 9.71404 12.5 8.33333C12.5 6.95262 11.3807 5.83333 10 5.83333C8.61929 5.83333 7.5 6.95262 7.5 8.33333C7.5 9.71404 8.61929 10.8333 10 10.8333Z"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10 18.3333C13.3333 14.1667 16.6667 10.8333 16.6667 8.33333C16.6667 4.65143 13.6819 1.66666 10 1.66666C6.3181 1.66666 3.33333 4.65143 3.33333 8.33333C3.33333 10.8333 6.66667 14.1667 10 18.3333Z"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CalendarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M6.66667 1.66666V4.16666M13.3333 1.66666V4.16666M2.5 8.33333H17.5M4.16667 3.33333H15.8333C16.7538 3.33333 17.5 4.07952 17.5 5V16.6667C17.5 17.5871 16.7538 18.3333 15.8333 18.3333H4.16667C3.24619 18.3333 2.5 17.5871 2.5 16.6667V5C2.5 4.07952 3.24619 3.33333 4.16667 3.33333Z"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const EditIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M11.6667 2.5L4.58333 9.58333C4.33333 9.83333 4.16667 10.1667 4.16667 10.5V13.3333C4.16667 13.7754 4.34226 14.1993 4.65482 14.5118C4.96738 14.8244 5.39131 15 5.83333 15H8.66667C9 15 9.33333 14.8333 9.58333 14.5833L16.6667 7.5C17.5871 6.57953 17.5871 5.08714 16.6667 4.16666C15.7462 3.24619 14.2538 3.24619 13.3333 4.16666L11.6667 2.5Z"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10.4167 3.75L12.0833 5.41666"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ClockIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M10 18.3333C14.6024 18.3333 18.3333 14.6024 18.3333 10C18.3333 5.39763 14.6024 1.66666 10 1.66666C5.39763 1.66666 1.66667 5.39763 1.66667 10C1.66667 14.6024 5.39763 18.3333 10 18.3333Z"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10 5V10L13.3333 11.6667"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M18 6L6 18M6 6L18 18"
      stroke="#A4A7AE"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ChevronDownIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M5 7.5L10 12.5L15 7.5"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const HelpIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M6.06 6C6.21673 5.55444 6.52609 5.17873 6.93284 4.93942C7.33959 4.70012 7.81796 4.61263 8.28823 4.69247C8.7585 4.77231 9.18395 5.01434 9.49512 5.37568C9.8063 5.73702 9.98053 6.19439 9.98 6.66666C9.98 8 7.98 8.66666 7.98 8.66666M8 11.3333H8.00667M14.6667 8C14.6667 11.6819 11.6819 14.6667 8 14.6667C4.31814 14.6667 1.33334 11.6819 1.33334 8C1.33334 4.31814 4.31814 1.33334 8 1.33334C11.6819 1.33334 14.6667 4.31814 14.6667 8Z"
      stroke="#717680"
      strokeWidth="1.33"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: { xs: '90%', sm: '500px' },
  maxWidth: '500px',
  bgcolor: '#FFFFFF',
  boxShadow:
    '0px 3px 3px -1.5px rgba(10, 13, 18, 0.04), 0px 8px 8px -4px rgba(10, 13, 18, 0.03), 0px 20px 24px -4px rgba(10, 13, 18, 0.08)',
  borderRadius: '16px',
  maxHeight: '90vh',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
};

const backdropStyle = {
  backgroundColor: 'rgba(10, 13, 18, 0.7)',
  backdropFilter: 'blur(16px)',
};

const ModalAddBusyTime = ({ setOpenBusyTime, openBusyTime, listTherapist, getListRoster }) => {
  const { notification } = useNotification()
  const { location } = useLocation();
  const { chooseDay } = useSelector(state => state.BookingReducer);
  const [activeTab, setActiveTab] = useState('Details');

  const handleClose = () => {
    setOpenBusyTime({
      openModal: false,
      pickDay: null,
      fromTime: null,
    });
  };

  const timeOptions = ['12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM'];

  const { handleSubmit, setFieldValue, values, handleChange } = useFormik({
    initialValues: {
      therapist_id: '',
      from_time: '',
      to_time: '',
      description: '',
      prevent_online_booking: false,
    },
    onSubmit: values => {
      const dataPayload = {
        description: values.description,
        from_time: `${moment(chooseDay, 'YYYY-MM-DD').format('YYYY-MM-DD')} ${openBusyTime.fromTime}`,
        prevent_online_booking: values.prevent_online_booking,
        therapist_id: values.therapist_id,
        to_time: `${moment(chooseDay, 'YYYY-MM-DD').format('YYYY-MM-DD')} ${moment(values.to_time, 'HH:mm A').format("HH:mm:ss")}`,
      };
      CalendarServies.createBusyTimeForTherapist(dataPayload)
        .then(res => {
          console.log(res);
          if (res.status === "success") {
            getListRoster();
            setOpenBusyTime({
              openModal: false,
              pickDay: null,
              fromTime: null,
            })
            notification({
              message: 'Busy time added successfully',
              severity: 'success',
            })
          }
        })
        .catch(err => {
          console.log(err);
        });
    },
  });

  const timeSlotRelax = useMemo(() => {
    const timeSlots = [];
    const startTime = moment(openBusyTime.fromTime, 'HH:mm:ss');
    const endTime = moment('23:45', 'HH:mm');
    console.log(endTime);
    let currentTime = startTime.clone();

    while (currentTime.isSameOrBefore(endTime)) {
      timeSlots.push({
        value: currentTime.format('h:mm A'),
        label: currentTime.format('h:mm A'),
      }); // hoặc format khác
      currentTime.add(15, 'minutes');
    }

    return timeSlots;
  }, [openBusyTime.fromTime]);

  return (
    <Modal
      open={openBusyTime.openModal}
      onClose={handleClose}
      sx={{
        '& .MuiBackdrop-root': backdropStyle,
      }}
      aria-labelledby="modal-busy-time"
      aria-describedby="modal-busy-time-description"
    >
      <Box sx={style} component={'form'} onSubmit={handleSubmit}>
        {/* Background Pattern (decorative) */}
        <Box
          sx={{
            position: 'absolute',
            top: -120,
            left: -120,
            width: 336,
            height: 336,
            opacity: 0.03,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {/* Header */}
        <Box
          sx={{
            padding: '24px 24px 20px 24px',
            borderBottom: 'none',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            position: 'relative',
            zIndex: 1,
          }}
        >
          <Typography
            id="modal-busy-time"
            sx={{
              fontFamily: 'Inter',
              fontSize: '16px',
              fontWeight: 600,
              lineHeight: '24px',
              color: '#181D27',
            }}
          >
            Add busy time
          </Typography>
          <IconButton
            onClick={handleClose}
            sx={{
              width: '44px',
              height: '44px',
              padding: '8px',
              borderRadius: '8px',
              color: '#A4A7AE',
              '&:hover': {
                backgroundColor: '#F5F5F5',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </Box>

        {/* Content */}
        <Box
          sx={{
            padding: '0px 24px',
            flex: 1,
            overflowY: 'auto',
            '&::-webkit-scrollbar': {
              display: 'none',
            },
            '-ms-overflow-style': 'none',
            scrollbarWidth: 'none',
            position: 'relative',
            zIndex: 1,
          }}
        >
          {/* Tabs */}
          <Box sx={{ marginBottom: '24px' }}>
            <Box
              sx={{
                display: 'flex',
                gap: '12px',
                borderBottom: '1px solid #E9EAEB',
                paddingBottom: 0,
              }}
            >
              <Box
                onClick={() => setActiveTab('Details')}
                sx={{
                  padding: '0px 4px 12px',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'Details' ? '2px solid #EF6820' : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <Typography
                  sx={{
                    fontFamily: 'Inter',
                    fontSize: '14px',
                    fontWeight: 600,
                    lineHeight: '20px',
                    color: activeTab === 'Details' ? '#E04F16' : '#717680',
                  }}
                >
                  Details
                </Typography>
              </Box>
              <Box
                onClick={() => setActiveTab('Recurrence')}
                sx={{
                  padding: '0px 4px 12px',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'Recurrence' ? '2px solid #EF6820' : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <Typography
                  sx={{
                    fontFamily: 'Inter',
                    fontSize: '14px',
                    fontWeight: 600,
                    lineHeight: '20px',
                    color: activeTab === 'Recurrence' ? '#E04F16' : '#717680',
                  }}
                >
                  Recurrence
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Location and Date Info */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              marginBottom: '24px',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <MarkerPinIcon />
              <Typography
                sx={{
                  fontFamily: 'Inter',
                  fontSize: '14px',
                  fontWeight: 400,
                  lineHeight: '20px',
                  color: '#535862',
                }}
              >
                {location?.name}
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <CalendarIcon />
              <Typography
                sx={{
                  fontFamily: 'Inter',
                  fontSize: '14px',
                  fontWeight: 400,
                  lineHeight: '20px',
                  color: '#535862',
                }}
              >
                {moment(chooseDay, 'YYYY-MM-DD').format('dddd, MMM D, YYYY')}
              </Typography>
              {/* <IconButton
                sx={{
                  width: '20px',
                  height: '20px',
                  padding: 0,
                  marginLeft: '4px',
                  color: '#A4A7AE',
                }}
              >
                <EditIcon />
              </IconButton> */}
            </Box>
          </Box>

          {/* Form */}
          {activeTab === 'Details' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Time Duration Row */}
              <Box
                sx={{
                  backgroundColor: '#F5F5F5',
                  borderRadius: '8px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    gap: '16px',
                    alignItems: 'flex-start',
                  }}
                >
                  {/* From Select */}
                  <Box
                    sx={{
                      flex: '0 0 auto',
                      minWidth: '100px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px',
                      height: '40px',
                      boxSizing: 'border-box',
                    }}
                  >
                    <Typography
                      sx={{
                        fontFamily: 'Inter',
                        fontSize: '14px',
                        fontWeight: 400,
                        lineHeight: '24px',
                        color: '#181D27',
                      }}
                    >
                      From
                    </Typography>
                    {/* Time Select */}
                    <Box sx={{ flex: 1 }}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 12px',
                          border: '1px solid #D5D7DA',
                          borderRadius: '8px',
                          backgroundColor: '#FFFFFF',
                          height: '40px',
                          boxSizing: 'border-box',
                          '&:hover': {
                            borderColor: '#A4A7AE',
                          },
                        }}
                      >
                        <Typography
                          sx={{
                            fontFamily: 'Inter',
                            fontSize: '16px',
                            fontWeight: 400,
                            lineHeight: '24px',
                            color: '#181D27',
                            flex: 1,
                          }}
                        >
                          {moment(openBusyTime.fromTime, 'HH:mm:ss').format('h:mm A')}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography
                      sx={{
                        fontFamily: 'Inter',
                        fontSize: '14px',
                        fontWeight: 400,
                        lineHeight: '24px',
                        color: '#181D27',
                      }}
                    >
                      to
                    </Typography>
                    <Box sx={{ flex: '0 0 auto', minWidth: '80px' }}>
                      <SelectSingle
                        // create option là time mỗi phần tử cách nhau 15p
                        value={values.to_time}
                        onChange={value => {
                          setFieldValue('to_time', value.target.value);
                        }}
                        options={timeSlotRelax}
                      />
                    </Box>
                  </Box>
                </Box>
              </Box>

              {/* Therapist Field */}
              <Box
                className="layout-select-therapist"
                sx={{
                  '& .layout-select': {
                    borderRadius: '0px',
                  },
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    // border: '1px solid #D5D7DA',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    // boxShadow: '0px 1px 2px 0px rgba(10, 13, 18, 0.05)',
                  }}
                >
                  <Box
                    sx={{
                      padding: '8px 12px',
                    }}
                    className="flex items-center justify-center"
                  >
                    Therapist
                  </Box>
                  <SelectSingle
                    value={values.therapist_id || ''}
                    onChange={value => {
                      setFieldValue('therapist_id', value.target.value);
                    }}
                    options={listTherapist.map(item => ({
                      value: item.id,
                      label: item.title,
                    }))}
                  />
                </Box>
              </Box>

              {/* Description Textarea */}
              <Box>
                <Typography
                  sx={{
                    fontFamily: 'Inter',
                    fontSize: '14px',
                    fontWeight: 500,
                    lineHeight: '20px',
                    color: '#414651',
                    marginBottom: '6px',
                  }}
                >
                  Description
                </Typography>
                <TextField
                  placeholder="Enter a description..."
                  multiline
                  name="description"
                  rows={4}
                  value={values.description}
                  onChange={handleChange}
                  sx={{
                    width: '100%',
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '8px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #D5D7DA',
                      padding: '12px 14px',
                      boxShadow: '0px 1px 2px 0px rgba(10, 13, 18, 0.05)',
                      '& fieldset': {
                        border: 'none',
                      },
                      '& textarea': {
                        fontFamily: 'Inter',
                        fontSize: '16px',
                        fontWeight: 400,
                        lineHeight: '24px',
                        color: '#181D27',
                        '&::placeholder': {
                          color: '#717680',
                        },
                      },
                    },
                  }}
                />
              </Box>

              {/* Checkbox */}
              <Box sx={{ padding: '0px' }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={values.prevent_online_booking}
                      name="prevent_online_booking"
                      onChange={handleChange}
                      sx={{
                        color: '#D5D7DA',
                        '&.Mui-checked': {
                          color: '#EF6820',
                        },
                        '& .MuiSvgIcon-root': {
                          width: '20px',
                          height: '20px',
                        },
                      }}
                    />
                  }
                  label={
                    <Typography
                      sx={{
                        fontFamily: 'Inter',
                        fontSize: '14px',
                        fontWeight: 400,
                        lineHeight: '20px',
                        color: '#535862',
                      }}
                    >
                      Prevent online bookings during this time?
                    </Typography>
                  }
                />
              </Box>
            </Box>
          )}
          {/* Duration Input */}

          {/* Recurrence Tab Content (placeholder) */}
          {activeTab === 'Recurrence' && (
            <Box>
              <Typography
                sx={{
                  fontFamily: 'Inter',
                  fontSize: '14px',
                  fontWeight: 400,
                  lineHeight: '20px',
                  color: '#717680',
                }}
              >
                Recurrence options will be implemented here
              </Typography>
            </Box>
          )}
        </Box>

        {/* Footer Actions */}
        <Box
          sx={{
            padding: '24px 24px 24px 24px',
            borderTop: '1px solid #E9EAEB',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            position: 'relative',
            zIndex: 1,
          }}
        >
          <ButtonCustom variant="outline" size="lg" onClick={handleClose}>
            Cancel
          </ButtonCustom>
          <ButtonCustom variant="default" size="lg" type="submit">
            Save
          </ButtonCustom>
        </Box>
      </Box>
    </Modal>
  );
};

export default ModalAddBusyTime;
